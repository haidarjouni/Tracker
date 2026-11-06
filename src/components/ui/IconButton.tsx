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
      className="min-h-[44px] min-w-[44px] items-center justify-center rounded-control border border-transparent focus:border-accent active:bg-surface-overlay"
    >
      <Icon name={icon} color={disabled ? colors.muted : colors.foreground} />
    </Pressable>
  );
}
