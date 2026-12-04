import { useLayoutEffect } from 'react';
import {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';
import { pendingHold } from '@/lib/pending';
import { quickFade, spring } from '@/motion/springs';
import { motion } from '@/theme/tokens';

type Shared = {
  active: SharedValue<boolean>;
  dim: SharedValue<number>;
  line: SharedValue<number>;
  sweep: SharedValue<number>;
  pressedAt: SharedValue<number>;
};

// UI thread: end the pending treatment. Never shown yet: cancel the scheduled show. Shown: hold the minimum, fade out.
function lift({ active, dim, line, sweep, pressedAt }: Shared, reduced: boolean) {
  'worklet';
  if (!active.get()) return;
  active.set(false);
  let wait = pendingHold(performance.now() - pressedAt.get(), motion.pendingShowAfter, motion.pendingMinVisible);
  if (wait === null) {
    if (dim.get() === 0) {
      dim.set(0);
      line.set(0);
      sweep.set(0);
      return;
    }
    wait = 0;
  }
  const done = (finished?: boolean) => {
    'worklet';
    if (finished && !active.get()) sweep.set(0);
  };
  dim.set(withDelay(wait, reduced ? withTiming(0, quickFade) : withSpring(0, spring('effectsDefault'))));
  line.set(withDelay(wait, reduced ? withTiming(0, quickFade, done) : withSpring(0, spring('effectsFast'), done)));
}

// History filter pending state, option C (history.md "Filter pending state"): the content steps back and a
// working line sweeps while the new list builds. Everything runs on the UI thread: the JS thread is blocked then.
// `start()` is the chip press, `release` the first commit with the new filter.
export function usePending(filter: string) {
  const reduced = useReducedMotion();
  const dim = useSharedValue(0); // 0 rest, 1 content dimmed
  const line = useSharedValue(0); // working line opacity
  const sweep = useSharedValue(0);
  const trackWidth = useSharedValue(0);
  const active = useSharedValue(false);
  const pressedAt = useSharedValue(0);

  const start = () => {
    scheduleOnUI(() => {
      'worklet';
      if (active.get()) return; // a second press while pending keeps the treatment as it is
      active.set(true);
      const [dimIn, lineIn] = reduced
        ? [withTiming(1, quickFade), withTiming(1, quickFade)]
        : [withSpring(1, spring('effectsDefault')), withSpring(1, spring('effectsDefault'))];
      if (dim.get() > 0) {
        // Still on screen from the last cycle: stay shown.
        pressedAt.set(performance.now());
        dim.set(dimIn);
        line.set(lineIn);
        return;
      }
      pressedAt.set(performance.now());
      dim.set(withDelay(motion.pendingShowAfter, dimIn));
      line.set(withDelay(motion.pendingShowAfter, lineIn));
      if (!reduced) {
        const [x1, y1, x2, y2] = motion.easeSweep;
        sweep.set(
          withDelay(
            motion.pendingShowAfter,
            withRepeat(withTiming(1, { duration: motion.pendingSweep, easing: Easing.bezier(x1, y1, x2, y2) }), -1),
          ),
        );
      }
    });
  };

  // The new filter's list has committed. `cancel` is the same lift for a press that ends up changing nothing
  // (the chip was pressed, then the current one pressed again before the frame): without it the dim stays.
  const release = () => scheduleOnUI(lift, { active, dim, line, sweep, pressedAt }, reduced);
  useLayoutEffect(() => {
    scheduleOnUI(lift, { active, dim, line, sweep, pressedAt }, reduced);
  }, [filter, reduced, active, dim, line, sweep, pressedAt]);

  // Touches on the stale list are ignored while it is dimmed (the row under the finger may change).
  const contentStyle = useAnimatedStyle(() => ({
    opacity: 1 - dim.get() * (1 - motion.pendingDim),
    pointerEvents: dim.get() > 0.01 ? 'none' : 'auto',
  }));
  const lineStyle = useAnimatedStyle(() => ({ opacity: line.get() }));
  const segmentStyle = useAnimatedStyle(() => {
    const w = trackWidth.get();
    if (reduced) return { width: w, transform: [{ translateX: 0 }] };
    return { width: w * 0.4, transform: [{ translateX: interpolate(sweep.get(), [0, 1], [-w * 0.4, w]) }] };
  });

  return { start, cancel: release, contentStyle, lineStyle, segmentStyle, trackWidth };
}
