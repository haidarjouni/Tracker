import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import {
  BackHandler,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type HostInstance,
  type LayoutChangeEvent,
} from 'react-native';
import { useScheme } from '@/hooks/useScheme';
import { GestureDetector, ScrollView, usePanGesture } from 'react-native-gesture-handler';
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import Animated, {
  Easing,
  LinearTransition,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { IconButton } from '@/components/IconButton';
import { dragOffset, releaseAction } from '@/lib/sheetGesture';
import { quickFade, spring } from '@/motion/springs';
import { colors, motion } from '@/theme/tokens';
import { focusElement } from '@/ui/a11y';
import { useDialogOpen } from '@/ui/dialogOpen';
import * as PredictiveBack from '../../modules/predictive-back';

type Props = {
  open: boolean;
  onDismiss: () => void;
  onClosed?: () => void;
  title: string;
  footer: ReactNode;
  children: ReactNode;
  titleRef?: RefObject<HostInstance | null>;
  // A write is in flight: scrim, Close, Back and drag all do nothing until it ends.
  locked?: boolean;
};

const { stiffness, damping, mass } = motion.springSpatialDefault;
// Height changes: the top edge moves, the bottom stays on the keyboard (DESIGN.md §4.1).
// Predictive back progress easing (DESIGN.md §5.11).
const backEase = Easing.bezierFn(0.1, 0.1, 0, 1);
const heightChange = LinearTransition.springify().mass(mass).stiffness(stiffness).damping(damping);

export function Sheet({ open, onDismiss, onClosed, title, footer, children, titleRef, locked }: Props) {
  const scheme = useScheme();
  const c = colors[scheme];
  const reduced = useReducedMotion();
  const insets = useSafeAreaInsets();
  const { height: windowHeight, width: windowWidth } = useWindowDimensions();
  const keyboard = useReanimatedKeyboardAnimation();
  const ownTitleRef = useRef<HostInstance>(null);
  const titleTarget = titleRef ?? ownTitleRef;

  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);

  const height = useSharedValue(windowHeight); // sheet height, measured
  const y = useSharedValue(windowHeight); // translateY: 0 = open, height = off screen
  const fade = useSharedValue(reduced ? 0 : 1); // reduced motion opens and closes with opacity
  const closing = useSharedValue(false);
  const dragging = useSharedValue(false);
  const dragStart = useSharedValue(0);
  const scrollY = useSharedValue(0);
  const width = useSharedValue(windowWidth);
  const back = useSharedValue(0); // eased predictive back progress, 0..1
  const measured = useRef(false);

  const dialogOpen = useDialogOpen();
  const [kbVisible, setKbVisible] = useState(Keyboard.isVisible());
  useEffect(() => {
    const subs = [
      Keyboard.addListener('keyboardDidShow', () => setKbVisible(true)),
      Keyboard.addListener('keyboardDidHide', () => setKbVisible(false)),
    ];
    return () => subs.forEach((s) => s.remove());
  }, []);

  // Back during the close animation (open already false) and any dismissal during a write do nothing.
  const dismiss = () => {
    if (open && !locked) onDismiss();
  };

  const finish = () => {
    measured.current = false;
    setMounted(false);
    onClosed?.();
  };

  const show = () => {
    closing.set(false);
    back.set(0);
    if (reduced) {
      y.set(0);
      fade.set(withTiming(1, quickFade));
    } else {
      fade.set(1);
      y.set(withSpring(0, spring('spatialSlow', { clamp: true })));
    }
  };

  const hide = (velocity: number) => {
    'worklet';
    closing.set(true);
    const done = (finished?: boolean) => {
      'worklet';
      if (finished) scheduleOnRN(finish);
    };
    if (reduced) fade.set(withTiming(0, quickFade, done));
    else y.set(withSpring(height.get(), spring('spatialDefault', { velocity, clamp: true }), done));
  };

  useEffect(() => {
    if (!measured.current) return; // first layout starts the motion
    if (open) {
      show();
    } else {
      Keyboard.dismiss();
      if (!closing.get()) hide(0); // a drag release already started the close with its velocity
    }
    // show/hide are recreated each render; only `open` should trigger
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (open) focusElement(titleTarget);
  }, [open, titleTarget]);

  useEffect(() => {
    if (!mounted) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      // With predictive back on, Back reaches JS even while the IME is up: hide it first.
      if (Keyboard.isVisible()) Keyboard.dismiss();
      else dismiss();
      return true;
    });
    return () => sub.remove();
    // dismiss is recreated each render and reads the latest open/locked
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, open, locked, onDismiss]);

  // Back on device arrives through the predictive back module (an OnBackPressedCallback); the
  // BackHandler listener above stays as the fallback where the module is missing. The IME takes the
  // first Back itself while it is up (no hold then). With a dialog on top, the dialog takes Back and
  // nothing scales. The hold lasts through the close animation so Back cannot exit the app.
  useEffect(() => {
    if (!mounted || kbVisible || !PredictiveBack.isAvailable) return;
    const release = PredictiveBack.hold();
    const subs = [
      PredictiveBack.addListener('onBackProgress', ({ progress }) => {
        if (!reduced && !dialogOpen && !Keyboard.isVisible()) back.set(backEase(progress));
      }),
      PredictiveBack.addListener('onBackCancelled', () => back.set(withSpring(0, spring('spatialDefault')))),
      // Commit closes as usual, keeping the current scale.
      PredictiveBack.addListener('onBackCommitted', () => {
        if (dialogOpen) return;
        if (Keyboard.isVisible()) Keyboard.dismiss();
        else dismiss();
      }),
    ];
    return () => {
      subs.forEach((s) => s?.remove());
      release();
    };
    // dismiss is recreated each render and reads the latest open/locked
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, kbVisible, open, locked, dialogOpen, reduced, onDismiss, back]);

  const onLayout = (e: LayoutChangeEvent) => {
    height.set(e.nativeEvent.layout.height);
    width.set(e.nativeEvent.layout.width);
    if (measured.current) return;
    measured.current = true;
    y.set(height.get());
    if (open) show();
    else finish();
  };

  const pan = usePanGesture({
    activeOffsetY: [-8, 8],
    onActivate: () => {
      'worklet';
      // Drags that start inside a body scrolled away from its top belong to the body.
      dragging.set(!locked && scrollY.get() <= 0 && !closing.get());
      dragStart.set(y.get());
    },
    onUpdate: (e) => {
      'worklet';
      if (dragging.get()) y.set(dragOffset(dragStart.get() + e.translationY));
    },
    onDeactivate: (e) => {
      'worklet';
      if (!dragging.get()) return;
      dragging.set(false);
      const dy = dragStart.get() + e.translationY;
      if (releaseAction(dy, e.velocityY, height.get()) === 'close') {
        hide(e.velocityY);
        scheduleOnRN(onDismiss);
      } else {
        y.set(withSpring(0, spring('spatialDefault', { velocity: e.velocityY, clamp: true })));
      }
    },
  });

  // The sheet's surface reaches the window bottom; with the keyboard up it rises only once the
  // IME passes the bottom inset, so the content's inset padding hides behind the keyboard.
  const kbHeight = keyboard.height;
  const bottomInset = insets.bottom;

  const scrimStyle = useAnimatedStyle(() => ({
    opacity: fade.get() * Math.min(1, Math.max(0, 1 - y.get() / height.get())),
  }));
  // The wrapper spans the window and scales around its bottom centre, so the sheet loses 48 dp of
  // width and 24 dp of height at full predictive back progress.
  const sheetStyle = useAnimatedStyle(() => ({
    opacity: fade.get(),
    transformOrigin: 'bottom',
    transform: [
      { translateY: y.get() + Math.min(0, kbHeight.get() + bottomInset) },
      { scaleX: 1 - (48 / width.get()) * back.get() },
      { scaleY: 1 - (24 / height.get()) * back.get() },
    ],
  }));
  const surfaceStyle = useAnimatedStyle(() => ({
    maxHeight: windowHeight - insets.top - 48 + Math.min(0, kbHeight.get() + bottomInset),
  }));

  if (!mounted) return null;

  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim }, scrimStyle]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={dismiss}
          accessible={false}
          importantForAccessibility="no"
        />
      </Animated.View>
      <Animated.View
        style={[StyleSheet.absoluteFill, sheetStyle]}
        className="items-center justify-end"
        pointerEvents="box-none"
      >
        <GestureDetector gesture={pan}>
          <Animated.View
            layout={heightChange}
            onLayout={onLayout}
            style={[{ paddingBottom: 24 + insets.bottom, elevation: scheme === 'light' ? 6 : 0 }, surfaceStyle]}
            className="w-full max-w-[640px] rounded-t-sheet bg-surface-raised px-6"
            importantForAccessibility={dialogOpen ? 'no-hide-descendants' : 'auto'}
          >
            <View className="h-12 items-center" importantForAccessibility="no-hide-descendants">
              <View className="mt-4 h-1 w-8 rounded-full bg-outline" />
            </View>
            <View className="h-12 flex-row items-center justify-between">
              <Text
                ref={titleTarget}
                role="heading"
                className="shrink font-sans text-title-lg font-semibold text-text"
              >
                {title}
              </Text>
              <IconButton icon="x" label="Close" onPress={dismiss} />
            </View>
            <ScrollView
              simultaneousWith={pan}
              onScroll={(e) => {
                scrollY.set(e.nativeEvent.contentOffset.y);
              }}
              scrollEventThrottle={16}
              keyboardShouldPersistTaps="handled"
              style={{ flexGrow: 0 }}
            >
              {children}
            </ScrollView>
            {footer}
          </Animated.View>
        </GestureDetector>
      </Animated.View>
    </View>
  );
}
