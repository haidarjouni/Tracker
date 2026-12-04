import {
  Easing,
  ReduceMotion,
  type WithSpringConfig,
  type WithTimingConfig,
} from 'react-native-reanimated';
import { motion } from '@/theme/tokens';

export type SpringToken =
  | 'spatialFast'
  | 'spatialDefault'
  | 'spatialSlow'
  | 'reveal'
  | 'effectsFast'
  | 'effectsDefault'
  | 'effectsSlow';

const springs = {
  spatialFast: motion.springSpatialFast,
  spatialDefault: motion.springSpatialDefault,
  spatialSlow: motion.springSpatialSlow,
  reveal: motion.springReveal,
  effectsFast: motion.springEffectsFast,
  effectsDefault: motion.springEffectsDefault,
  effectsSlow: motion.springEffectsSlow,
};

// Callable from UI-thread worklets. Never combine with duration or dampingRatio.
export function spring(
  token: SpringToken,
  extra: { velocity?: number; clamp?: boolean } = {},
): WithSpringConfig {
  'worklet';
  return {
    ...springs[token],
    reduceMotion: ReduceMotion.System,
    ...(extra.velocity !== undefined && { velocity: extra.velocity }),
    ...(extra.clamp && { overshootClamping: true }),
  };
}

// Reduced-motion fallback fade. Explicit timing, so the system flag must not skip it.
export const quickFade: WithTimingConfig = {
  duration: motion.durQuick,
  easing: Easing.bezier(0.2, 0, 0, 1),
  reduceMotion: ReduceMotion.Never,
};
