import { Feather } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { useScheme } from '@/hooks/useScheme';
import { colors, type ColorToken } from '@/theme/tokens';

type Props = { name: ComponentProps<typeof Feather>['name']; size: number; color: ColorToken };

// Feather icon in a token colour. Reads the scheme here, so a theme change re-renders only the icon, not its parent.
export function Icon({ name, size, color }: Props) {
  return <Feather name={name} size={size} color={colors[useScheme()][color]} />;
}
