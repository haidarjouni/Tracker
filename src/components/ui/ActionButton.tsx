import { Pressable, Text } from 'react-native';

export function ActionButton({
  title,
  onPress,
  disabled = false,
  secondary = false,
  accessibilityLabel,
  fullWidth = false,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
  accessibilityLabel?: string;
  fullWidth?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`min-h-[44px] min-w-[44px] items-center justify-center rounded-control border px-compact py-compact ${fullWidth ? 'self-stretch' : 'self-start'} ${disabled ? 'border-transparent bg-surface-overlay' : secondary ? 'border-transparent bg-surface-overlay focus:border-accent active:bg-accent-soft' : 'border-accent bg-accent focus:border-foreground active:bg-accent/90'}`}
    >
      <Text
        className={`text-center font-body-semibold text-small ${disabled ? 'text-muted' : secondary ? 'text-foreground' : 'text-on-accent'}`}
      >
        {title}
      </Text>
    </Pressable>
  );
}
