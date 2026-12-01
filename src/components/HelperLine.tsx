import { Feather } from '@expo/vector-icons';
import { useColorScheme } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { colors, motion } from '@/theme/tokens';

const sd = motion.springSpatialDefault;
const ed = motion.springEffectsDefault;
const ef = motion.springEffectsFast;
const height = LinearTransition.springify().mass(sd.mass).stiffness(sd.stiffness).damping(sd.damping);
const fadeIn = FadeIn.springify().mass(ed.mass).stiffness(ed.stiffness).damping(ed.damping);
const fadeOut = FadeOut.springify().mass(ef.mass).stiffness(ef.stiffness).damping(ef.damping);

export function HelperLine({ text, error }: { text: string; error: boolean }) {
  const c = colors[useColorScheme() ?? 'dark'];
  return (
    <Animated.View layout={height} accessibilityLiveRegion={error ? 'assertive' : 'none'}>
      {/* Keyed on text + state: old line fades out while the new one fades in */}
      <Animated.View
        key={`${error}:${text}`}
        entering={fadeIn}
        exiting={fadeOut}
        className="flex-row items-center justify-center gap-x-1"
      >
        {error && <Feather name="alert-circle" size={16} color={c.danger} />}
        <Animated.Text
          className={`shrink text-center font-sans text-body-sm font-normal ${error ? 'text-danger' : 'text-text-secondary'}`}
        >
          {text}
        </Animated.Text>
      </Animated.View>
    </Animated.View>
  );
}
