import {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { motion, radiusDp } from '@/theme/tokens';
import { spring } from './springs';

export const buttonHeight = 48;
// Half the height, not radiusDp.full (9999), so the morph interpolates from a radius that is actually drawn.
export const pillRadius = buttonHeight / 2;

type Options = {
  scale: 'compact' | 'wide' | 'none';
  morph: boolean;
  disabled?: boolean;
  restRadius?: number;
};

export function usePress({ scale, morph, disabled, restRadius = pillRadius }: Options) {
  const reduced = useReducedMotion();
  const still = reduced || disabled;
  const pressed = scale === 'compact' ? motion.pressScale : motion.pressScaleWide;
  const s = useSharedValue(1);
  const r = useSharedValue(restRadius);

  const go = (down: boolean) => {
    if (down && still) return; // release always springs back, even if disabled flipped mid-press
    if (scale !== 'none') s.value = withSpring(down ? pressed : 1, spring('spatialFast'));
    if (morph) r.value = withSpring(down ? radiusDp.xs : restRadius, spring('effectsDefault'));
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: s.value }],
    ...(morph && { borderRadius: r.value }),
  }));

  return { onPressIn: () => go(true), onPressOut: () => go(false), animatedStyle };
}
