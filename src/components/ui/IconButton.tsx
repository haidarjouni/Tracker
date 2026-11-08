import { Pressable } from 'react-native';

import { useAppTheme } from '@/theme/AppThemeProvider';
import { Icon, type IconName } from './Icon';

export function IconButton({
  icon,
  label,
  onPress,
  disabled = false,
  plain = false,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  plain?: boolean;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`min-h-12 min-w-12 items-center justify-center rounded-full border border-transparent transition duration-150 ease-out focus:border-accent active:scale-[0.98] active:bg-accent-soft motion-reduce:transform-none motion-reduce:transition-none ${plain ? 'bg-transparent' : 'bg-surface-raised'}`}
    >
      <Icon name={icon} color={disabled ? colors.muted : colors.foreground} />
    </Pressable>
  );
}
