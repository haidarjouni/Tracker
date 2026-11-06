import { Pressable, Text, View } from 'react-native';

export function SegmentedControl<T extends string | number>({
  label,
  options,
  value,
  onChange,
  disabled = false,
}: {
  label: string;
  options: readonly { label: string; value: T }[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      className="flex-row flex-wrap gap-sp-1 rounded-control bg-surface-overlay p-sp-1"
    >
      {options.map((option) => (
        <Pressable
          key={option.value}
          accessibilityRole="radio"
          accessibilityLabel={option.label}
          accessibilityState={{ checked: option.value === value, disabled }}
          disabled={disabled}
          onPress={() => onChange(option.value)}
          className={`min-h-[44px] min-w-[64px] flex-1 items-center justify-center rounded-[8px] border border-transparent px-sp-2 py-sp-2 focus:border-accent ${option.value === value ? 'bg-surface-raised' : 'active:bg-accent-soft'}`}
        >
          <Text
            className={`text-center font-body-semibold text-small ${option.value === value ? 'text-accent' : 'text-muted'}`}
          >
            {option.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
