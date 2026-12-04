import type { ComponentRef, Ref } from 'react';
import { Pressable, type PressableProps } from 'react-native';
import { useScheme } from '@/hooks/useScheme';
import { colors, type ColorToken } from '@/theme/tokens';

type Props = Omit<PressableProps, 'android_ripple'> & {
  // Ripple colour at 12%; null: no ripple.
  ripple?: ColorToken | null;
  borderless?: boolean;
  rippleRadius?: number;
  ref?: Ref<ComponentRef<typeof Pressable>>;
};

// Pressable with a theme ripple. Reads the scheme here, so a theme change re-renders only this Pressable: its
// children are the parent's unchanged elements, which React skips.
export function RipplePressable({ ripple = 'text', borderless, rippleRadius, ...props }: Props) {
  const c = colors[useScheme()];
  return (
    <Pressable
      {...props}
      android_ripple={ripple ? { color: `${c[ripple]}1F`, borderless, radius: rippleRadius } : undefined}
    />
  );
}
