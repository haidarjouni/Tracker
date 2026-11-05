import { Pressable, Text } from 'react-native';

export function HomeButton({
  label,
  children,
  onPress,
  disabled = false,
  selected = false,
}: {
  label: string;
  children: string;
  onPress: () => void;
  disabled?: boolean;
  selected?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      className={`min-h-[44px] min-w-[44px] items-center justify-center rounded-control border px-sp-2 py-sp-1 focus:border-accent ${selected ? 'border-accent bg-accent' : 'border-border-control bg-surface-raised active:bg-surface-overlay'}`}
    >
      <Text
        className={`text-center font-body-semibold text-small ${selected ? 'text-on-accent' : disabled ? 'text-muted' : 'text-foreground'}`}
      >
        {children}
      </Text>
    </Pressable>
  );
}
