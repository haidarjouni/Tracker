import { Pressable, Text, View } from 'react-native';

export type ExerciseDetailTab = 'summary' | 'history' | 'howto';
const tabs = [
  { value: 'summary', label: 'Summary' },
  { value: 'history', label: 'History' },
  { value: 'howto', label: 'How to' },
] as const;

export function ExerciseDetailTabs({
  value,
  onChange,
}: {
  value: ExerciseDetailTab;
  onChange: (value: ExerciseDetailTab) => void;
}) {
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel="Exercise detail section"
      className="flex-row flex-wrap border-b border-border-default"
    >
      {tabs.map((tab) => (
        <Pressable
          key={tab.value}
          accessibilityRole="tab"
          accessibilityState={{ selected: value === tab.value }}
          onPress={() => onChange(tab.value)}
          className={`min-h-[44px] min-w-[88px] flex-1 items-center justify-center border-b-2 px-sp-2 py-compact focus:bg-accent-soft active:bg-surface-overlay ${value === tab.value ? 'border-accent' : 'border-transparent'}`}
        >
          <Text
            className={`font-body-semibold text-small ${value === tab.value ? 'text-accent' : 'text-muted'}`}
          >
            {tab.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
