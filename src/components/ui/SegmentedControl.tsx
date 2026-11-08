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
      className="motion-colors flex-row flex-wrap gap-1 rounded-2xl bg-surface-overlay p-1"
    >
      {options.map((option) => (
        <Pressable
          key={option.value}
          accessibilityRole="radio"
          accessibilityLabel={option.label}
          accessibilityState={{ checked: option.value === value, disabled }}
          disabled={disabled}
          onPress={() => onChange(option.value)}
          className={`min-h-12 min-w-16 flex-1 items-center justify-center rounded-xl border border-transparent px-2 py-2 transition-colors duration-150 ease-out focus:border-accent motion-reduce:transition-none ${option.value === value ? 'bg-accent-soft' : 'active:bg-surface-raised'}`}
        >
          <Text
            className={`motion-colors text-center font-body-semibold text-sm ${option.value === value ? 'text-accent-ink' : 'text-muted'}`}
          >
            {option.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
