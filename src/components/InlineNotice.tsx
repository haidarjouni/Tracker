import { Feather } from '@expo/vector-icons';
import { View } from 'react-native';
import { useScheme } from '@/hooks/useScheme';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { colors, motion } from '@/theme/tokens';

const sd = motion.springSpatialDefault;
const ed = motion.springEffectsDefault;
const ef = motion.springEffectsFast;
// Height in/out on spatialDefault; opacity in effectsDefault, out effectsFast (DESIGN.md §5.17).
const height = LinearTransition.springify().mass(sd.mass).stiffness(sd.stiffness).damping(sd.damping);
const fadeIn = FadeIn.springify().mass(ed.mass).stiffness(ed.stiffness).damping(ed.damping);
const fadeOut = FadeOut.springify().mass(ef.mass).stiffness(ef.stiffness).damping(ef.damping);

export function InlineNotice({ text }: { text: string | null }) {
  const c = colors[useScheme()];
  return (
    <Animated.View layout={height} accessibilityLiveRegion="polite">
      {text !== null && (
        <Animated.View
          entering={fadeIn}
          exiting={fadeOut}
          className="flex-row gap-x-3 rounded-sm bg-surface-sunken p-3"
        >
          <Feather name="alert-circle" size={20} color={c.text} />
          <View className="flex-1">
            {/* Keyed: a different conflicting day crossfades the text in place */}
            <Animated.Text
              key={text}
              entering={fadeIn}
              exiting={fadeOut}
              className="font-sans text-body-sm font-normal text-text"
            >
              {text}
            </Animated.Text>
          </View>
        </Animated.View>
      )}
    </Animated.View>
  );
}
