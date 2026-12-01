import {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { motion, radiusDp } from '@/theme/tokens';
import { spring } from './springs';

type Options = {
  scale: 'compact' | 'wide' | 'none';
  morph: boolean;
  disabled?: boolean;
  // Resting corner radius. Half the height (24 for 48 dp), not 9999, so the morph interpolates smoothly.
  restRadius?: number;
};

export function usePress({ scale, morph, disabled, restRadius = radiusDp.full / 2 }: Options) {
  const reduced = useReducedMotion();
  const still = reduced || disabled;
  const pressed = scale === 'compact' ? motion.pressScale : motion.pressScaleWide;
  const s = useSharedValue(1);
  const r = useSharedValue(restRadius);

  const go = (down: boolean) => {
    if (still) return;
    if (scale !== 'none') s.value = withSpring(down ? pressed : 1, spring('spatialFast'));
    if (morph) r.value = withSpring(down ? radiusDp.xs : restRadius, spring('effectsDefault'));
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: s.value }],
    ...(morph && { borderRadius: r.value }),
  }));

  return { onPressIn: () => go(true), onPressOut: () => go(false), animatedStyle };
}
