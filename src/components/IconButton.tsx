import { Feather } from '@expo/vector-icons';
import type { ComponentProps, ComponentRef, Ref } from 'react';
import { Pressable } from 'react-native';
import { useScheme } from '@/hooks/useScheme';
import Animated from 'react-native-reanimated';
import { usePress } from '@/motion/usePress';
import { colors } from '@/theme/tokens';

type Props = {
  icon: ComponentProps<typeof Feather>['name'];
  label: string;
  onPress: () => void;
  tone?: 'text' | 'secondary';
  ref?: Ref<ComponentRef<typeof Pressable>>;
};

export function IconButton({ icon, label, onPress, tone = 'text', ref }: Props) {
  const c = colors[useScheme()];
  // No container, so no morph; the scale applies to the icon only.
  const { onPressIn, onPressOut, animatedStyle } = usePress({ scale: 'compact', morph: false });

  return (
    <Pressable
      ref={ref}
      role="button"
      accessibilityLabel={label}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      android_ripple={{ color: `${c.text}1F`, borderless: true, radius: 20 }}
      className="h-12 w-12 items-center justify-center"
    >
      <Animated.View style={animatedStyle}>
        <Feather name={icon} size={24} color={tone === 'text' ? c.text : c['text-secondary']} />
      </Animated.View>
    </Pressable>
  );
}
