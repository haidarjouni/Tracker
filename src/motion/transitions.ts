import { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { motion } from '@/theme/tokens';

// Builders mutate on `.delay()`, so each call makes a fresh one.
const sd = motion.springSpatialDefault;
const ed = motion.springEffectsDefault;
const ef = motion.springEffectsFast;

export const fadeIn = (delay = 0) =>
  FadeIn.springify().mass(ed.mass).stiffness(ed.stiffness).damping(ed.damping).delay(delay);
export const fadeOut = (delay = 0) =>
  FadeOut.springify().mass(ef.mass).stiffness(ef.stiffness).damping(ef.damping).delay(delay);
export const heightChange = (delay = 0) =>
  LinearTransition.springify().mass(sd.mass).stiffness(sd.stiffness).damping(sd.damping).delay(delay);
