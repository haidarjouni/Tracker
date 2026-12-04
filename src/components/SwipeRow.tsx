import { Feather } from '@expo/vector-icons';
import { useEffect, useLayoutEffect, useRef, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useScheme } from '@/hooks/useScheme';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { quickFade, spring } from '@/motion/springs';
import { swipeRelease, swipeStep } from '@/lib/swipe';
import { usePress } from '@/motion/usePress';
import { colors, motion, radiusDp } from '@/theme/tokens';

// Collapses its content to height 0 while `leaving` and reopens it when `leaving` turns false
// (DESIGN.md §5.22). `entering`: mounts collapsed and opens (a row restored by Undo).
// `resetKey`: a recycled list cell now shows another entry; when it changes the cell starts at rest for it.
export function Collapsible({
  leaving,
  entering = false,
  resetKey,
  children,
}: {
  leaving: boolean;
  entering?: boolean;
  resetKey?: string | number;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const open = useSharedValue(entering ? 0 : 1);
  const fade = useSharedValue(entering ? 0 : 1);
  const height = useSharedValue(0);

  // Before paint: a cell freed by a delete must not show (or be measured) collapsed for another entry.
  const keyed = useRef(resetKey);
  useLayoutEffect(() => {
    if (keyed.current === resetKey) return;
    keyed.current = resetKey;
    open.set(entering ? 0 : 1);
    fade.set(entering ? 0 : 1);
  }, [resetKey, entering, open, fade]);
  useEffect(() => {
    if (leaving) {
      if (reduced) {
        // Fade out, then the gap closes on the frame the fade ends.
        fade.set(
          withTiming(0, quickFade, (finished) => {
            'worklet';
            if (finished) open.set(0);
          }),
        );
      } else {
        open.set(withDelay(motion.delayFollow, withSpring(0, spring('spatialDefault'))));
        fade.set(withDelay(motion.delayFollow, withSpring(0, spring('effectsFast'))));
      }
    } else {
      // Always retarget: a delete that fails within delay-follow must cancel the pending collapse.
      // Springs pass ReduceMotion.System, so under reduced motion this is instant.
      open.set(withSpring(1, spring('spatialDefault')));
      fade.set(withSpring(1, spring('effectsDefault')));
    }
  }, [leaving, entering, resetKey, reduced, open, fade]);

  // Natural height until measured; afterwards the measured height scaled by `open`.
  const style = useAnimatedStyle(() =>
    open.get() >= 1 && height.get() === 0
      ? { opacity: fade.get() }
      : { height: open.get() * height.get(), opacity: fade.get() },
  );

  return (
    <Animated.View testID="collapsible" style={[{ overflow: 'hidden' }, style]}>
      <View onLayout={(e) => height.set(e.nativeEvent.layout.height)}>{children}</View>
    </Animated.View>
  );
}

type Props = {
  children: ReactNode;
  accessibilityLabel: string;
  accessibilityHint?: string;
  onPress: () => void;
  // Swipe released past the delete point (or flung), or the "Delete entry" action. The row has already left.
  onDelete: (via: 'swipe' | 'action') => void;
  // The row is being deleted: it collapses and ignores touches. Turning false again reopens it.
  leaving: boolean;
  entering?: boolean;
  // See `Collapsible`: a recycled cell shows another entry and returns to rest.
  resetKey?: string | number;
  ref?: Ref<ComponentRef<typeof Pressable>>;
};

const BIG = 1e6;

// Swipe-to-delete row (DESIGN.md §5.22): inset list row (§5.14) over a slot that turns danger at the
// delete point. Leftward only; the custom action "Delete entry" is the non-drag path (WCAG 2.5.7).
export function SwipeRow({
  children,
  accessibilityLabel,
  accessibilityHint,
  onPress,
  onDelete,
  leaving,
  entering,
  resetKey,
  ref,
}: Props) {
  const c = colors[useScheme()];
  const reduced = useReducedMotion();
  const { onPressIn, onPressOut, animatedStyle: pressStyle } = usePress({ scale: 'wide', morph: false });
  const x = useSharedValue(0);
  const width = useSharedValue(0);
  const armed = useSharedValue(false);
  const slot = useSharedValue(0);
  // Keyboard / Switch Access focus (TalkBack draws its own focus box).
  const [focused, setFocused] = useState(false);
  const [seenKey, setSeenKey] = useState(resetKey);
  if (seenKey !== resetKey) {
    setSeenKey(resetKey);
    setFocused(false);
  }

  // A failed delete reopens the row at rest (no slide back).
  useEffect(() => {
    if (leaving) return;
    x.set(0);
    armed.set(false);
    slot.set(0);
  }, [leaving, x, armed, slot]);
  // A recycled cell for another entry starts at rest, before paint (even while the old entry was leaving).
  const keyed = useRef(resetKey);
  useLayoutEffect(() => {
    if (keyed.current === resetKey) return;
    keyed.current = resetKey;
    x.set(0);
    armed.set(false);
    slot.set(0);
  }, [resetKey, x, armed, slot]);

  const arm = (on: boolean) => {
    'worklet';
    armed.set(on);
    slot.set(withSpring(on ? 1 : 0, spring('effectsDefault')));
  };

  const pan = usePanGesture({
    testID: 'swipe-pan',
    enabled: !leaving,
    maxPointers: 1,
    // Starts after 16 dp leftward; rightward or 10 dp vertical first fails it, so the list scrolls.
    activeOffsetX: [-motion.swipeActivate, BIG],
    failOffsetX: [-BIG, motion.swipeActivate],
    failOffsetY: [-motion.swipeFailY, motion.swipeFailY],
    onUpdate: (e) => {
      'worklet';
      const step = swipeStep(e.translationX, width.get(), armed.get());
      x.set(step.x);
      if (step.armed !== armed.get()) arm(step.armed);
    },
    onDeactivate: (e) => {
      'worklet';
      const w = width.get();
      if (swipeRelease(x.get(), e.velocityX, w, armed.get()) === 'delete') {
        // Reduced motion: no slide; the row and slot fade out together where they are.
        if (!reduced) x.set(withSpring(-w, spring('spatialDefault', { velocity: e.velocityX, clamp: true })));
        if (!armed.get()) arm(true);
        scheduleOnRN(onDelete, 'swipe');
      } else {
        x.set(withSpring(0, spring('spatialDefault', { velocity: e.velocityX, clamp: true })));
        arm(false);
      }
    },
  });

  // Nothing is drawn behind a row at rest.
  const slotStyle = useAnimatedStyle(() => ({
    opacity: x.get() < 0 ? 1 : 0,
    backgroundColor: interpolateColor(slot.get(), [0, 1], [c['surface-sunken'], c.danger]),
  }));
  const quietIcon = useAnimatedStyle(() => ({ opacity: 1 - slot.get() }));
  const armedIcon = useAnimatedStyle(() => ({ opacity: slot.get() }));
  const rowStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));

  return (
    <Collapsible leaving={leaving} entering={entering} resetKey={resetKey}>
      <View
        testID="swipe-box"
        pointerEvents={leaving ? 'none' : 'auto'}
        onLayout={(e) => width.set(e.nativeEvent.layout.width)}
        style={{ borderRadius: radiusDp.sm, overflow: 'hidden' }}
      >
        <Animated.View
          testID="swipe-slot"
          importantForAccessibility="no-hide-descendants"
          style={[StyleSheet.absoluteFill, { borderRadius: radiusDp.sm }, slotStyle]}
          className="justify-center"
        >
          <View className="absolute right-6 h-6 w-6">
            <Animated.View style={[StyleSheet.absoluteFill, quietIcon]}>
              <Feather name="trash-2" size={24} color={c['text-secondary']} />
            </Animated.View>
            <Animated.View style={[StyleSheet.absoluteFill, armedIcon]}>
              <Feather name="trash-2" size={24} color={c['on-danger']} />
            </Animated.View>
          </View>
        </Animated.View>
        <GestureDetector gesture={pan}>
          <Animated.View testID="swipe-row" style={[{ borderRadius: radiusDp.sm, overflow: 'hidden' }, rowStyle]} className="bg-bg">
            <Animated.View style={[{ borderRadius: radiusDp.sm, overflow: 'hidden' }, pressStyle]}>
              <Pressable
                ref={ref}
                role="button"
                accessibilityLabel={accessibilityLabel}
                accessibilityHint={accessibilityHint}
                accessibilityActions={[{ name: 'delete', label: 'Delete entry' }]}
                onAccessibilityAction={(e) => {
                  if (!leaving && e.nativeEvent.actionName === 'delete') onDelete('action');
                }}
                onPress={() => !leaving && onPress()}
                onPressIn={onPressIn}
                onPressOut={onPressOut}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                android_ripple={{ color: `${c.text}1F` }}
                className="px-2"
              >
                {children}
              </Pressable>
              {focused && (
                <View
                  testID="focus-ring"
                  pointerEvents="none"
                  style={[StyleSheet.absoluteFill, { borderRadius: radiusDp.sm, borderWidth: 2, borderColor: c.focus }]}
                />
              )}
            </Animated.View>
          </Animated.View>
        </GestureDetector>
      </View>
    </Collapsible>
  );
}
