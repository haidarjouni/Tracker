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
      className={`min-w-12 items-center justify-center rounded-2xl border px-4 py-3 ${secondary ? 'min-h-12' : 'min-h-14'} ${fullWidth ? 'self-stretch' : 'self-start'} ${disabled ? 'border-transparent bg-surface-overlay' : secondary ? 'border-transparent bg-accent-soft focus:border-accent active:bg-surface-overlay' : 'border-accent bg-accent focus:border-foreground active:bg-accent-pressed'}`}
    >
      <Text
        className={`text-center font-body-semibold text-base ${disabled ? 'text-muted' : secondary ? 'text-foreground' : 'text-on-accent'}`}
      >
        {title}
      </Text>
    </Pressable>
  );
}
