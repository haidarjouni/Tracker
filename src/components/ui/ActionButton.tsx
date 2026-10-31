import { Pressable, Text } from 'react-native';

export function ActionButton({
  title,
  onPress,
  disabled = false,
  secondary = false,
  accessibilityLabel,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`min-h-[44px] min-w-[44px] items-center justify-center self-start rounded-[8px] border px-compact py-sp-2 ${disabled ? 'border-border-control bg-surface-overlay' : secondary ? 'border-border-control bg-surface-raised focus:border-accent active:bg-surface-overlay' : 'border-accent bg-accent focus:border-foreground active:bg-accent/90'}`}
    >
      <Text
        className={`text-center font-body-semibold text-small ${disabled ? 'text-muted' : secondary ? 'text-foreground' : 'text-on-accent'}`}
      >
        {title}
      </Text>
    </Pressable>
  );
}
