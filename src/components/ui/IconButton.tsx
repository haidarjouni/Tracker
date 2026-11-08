import { Pressable } from 'react-native';

import { useAppTheme } from '@/theme/AppThemeProvider';
import { Icon, type IconName } from './Icon';

export function IconButton({
  icon,
  label,
  onPress,
  disabled = false,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className="min-h-12 min-w-12 items-center justify-center rounded-full border border-transparent bg-surface-raised focus:border-accent active:bg-accent-soft"
    >
      <Icon name={icon} color={disabled ? colors.muted : colors.foreground} />
    </Pressable>
  );
}
