import { useEffect, useState, type ReactNode } from 'react';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';
import { spring } from '@/motion/springs';
import { fadeOut, heightChange } from '@/motion/transitions';
import { motion } from '@/theme/tokens';
import { onSplashHidden } from '@/ui/splash';

type Props = {
  play: boolean; // read once, at mount
  delay: number;
  exitDelay: number | null; // null: removed without motion
  layoutDelay?: number | null; // set: a move caused by a card above (the waist prompt) springs
  children: ReactNode;
};

// Card entrance (dashboard P7.1): opacity 0 -> 1 + rise 8 -> 0, started when the splash hides.
export function Rise({ play, delay, exitDelay, layoutDelay = null, children }: Props) {
  const reduced = useReducedMotion();
  const [playing] = useState(play && !reduced);
  const opacity = useSharedValue(playing ? 0 : 1);
  const ty = useSharedValue(playing ? motion.entranceRise : 0);
  useEffect(() => {
    if (!playing) return;
    // Fires at once if the splash is already gone (a card that appears after a save).
    return onSplashHidden(() => {
      opacity.set(withDelay(delay, withSpring(1, spring('effectsDefault'))));
      ty.set(withDelay(delay, withSpring(0, spring('spatialDefault'))));
    });
  }, [playing, delay, opacity, ty]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.get(), transform: [{ translateY: ty.get() }] }));
  return (
    <Animated.View
      style={style}
      exiting={exitDelay === null ? undefined : fadeOut(exitDelay)}
      layout={layoutDelay === null ? undefined : heightChange(layoutDelay)}
    >
      {children}
    </Animated.View>
  );
}
