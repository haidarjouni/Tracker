import { useLayoutEffect, useRef, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { RipplePressable } from '@/components/RipplePressable';
import { schemeValue } from '@/hooks/useScheme';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { spring } from '@/motion/springs';
import { swipeRelease, swipeStep } from '@/lib/swipe';
import { usePress } from '@/motion/usePress';
import { colors, motion, radiusDp } from '@/theme/tokens';

type Props = {
  children: ReactNode;
  accessibilityLabel: string;
  accessibilityHint?: string;
  onPress: () => void;
  // Swipe released past the delete point (or flung), or the "Delete entry" action. The row has already left.
  onDelete: (via: 'swipe' | 'action') => void;
  // A recycled list cell now shows another entry: it starts at rest for it (offset, armed slot, focus ring).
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
  resetKey,
  ref,
}: Props) {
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

  // A recycled cell for another entry starts at rest, before paint.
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
  const slotStyle = useAnimatedStyle(() => {
    const c = colors[schemeValue.get()];
    return {
      opacity: x.get() < 0 ? 1 : 0,
      backgroundColor: interpolateColor(slot.get(), [0, 1], [c['surface-sunken'], c.danger]),
    };
  });
  const quietIcon = useAnimatedStyle(() => ({ opacity: 1 - slot.get() }));
  const armedIcon = useAnimatedStyle(() => ({ opacity: slot.get() }));
  const rowStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));

  return (
      <View
        testID="swipe-box"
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
              <Icon name="trash-2" size={24} color="text-secondary" />
            </Animated.View>
            <Animated.View style={[StyleSheet.absoluteFill, armedIcon]}>
              <Icon name="trash-2" size={24} color="on-danger" />
            </Animated.View>
          </View>
        </Animated.View>
        <GestureDetector gesture={pan}>
          <Animated.View testID="swipe-row" style={[{ borderRadius: radiusDp.sm, overflow: 'hidden' }, rowStyle]} className="bg-bg">
            <Animated.View style={[{ borderRadius: radiusDp.sm, overflow: 'hidden' }, pressStyle]}>
              <RipplePressable
                ref={ref}
                role="button"
                accessibilityLabel={accessibilityLabel}
                accessibilityHint={accessibilityHint}
                accessibilityActions={[{ name: 'delete', label: 'Delete entry' }]}
                onAccessibilityAction={(e) => {
                  if (e.nativeEvent.actionName === 'delete') onDelete('action');
                }}
                onPress={onPress}
                onPressIn={onPressIn}
                onPressOut={onPressOut}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                className="px-2"
              >
                {children}
              </RipplePressable>
              {focused && (
                <View
                  testID="focus-ring"
                  pointerEvents="none"
                  className="border-2 border-focus"
                  style={[StyleSheet.absoluteFill, { borderRadius: radiusDp.sm }]}
                />
              )}
            </Animated.View>
          </Animated.View>
        </GestureDetector>
      </View>
  );
}
