import { Feather } from '@expo/vector-icons';
import type { ComponentRef, Ref } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useScheme } from '@/hooks/useScheme';
import { SwipeRow } from '@/components/SwipeRow';
import type { Measurement } from '@/db/measurements';
import { historyDay } from '@/lib/dates';
import { rowA11yLabel } from '@/lib/history';
import { formatValue, unitOf, type Units } from '@/lib/units';
import { colors } from '@/theme/tokens';

const LABEL = { weight: 'Weight', waist: 'Waist', steps: 'Steps' } as const;

type Props = {
  entry: Measurement;
  goalHit: boolean;
  units: Units;
  today: string;
  // Large font: the date moves under the type line (history.md §7).
  stacked: boolean;
  leaving: boolean;
  entering?: boolean;
  onPress: (entry: Measurement) => void;
  onDelete: (entry: Measurement, via: 'swipe' | 'action') => void;
  ref?: Ref<ComponentRef<typeof Pressable>>;
};

// One History entry (history.md §4): value + unit, type, trailing date, on a swipe-to-delete row.
export function HistoryRow({ entry, goalHit, units, today, stacked, leaving, entering, onPress, onDelete, ref }: Props) {
  const c = colors[useScheme()];
  const date = (
    <Text className="font-sans text-body-sm font-normal text-text-secondary" style={{ fontVariant: ['tabular-nums'] }}>
      {historyDay(entry.date, today)}
    </Text>
  );
  return (
    <SwipeRow
      ref={ref}
      accessibilityLabel={rowA11yLabel(entry, goalHit, units, today)}
      accessibilityHint="Opens the entry to edit."
      leaving={leaving}
      entering={entering}
      resetKey={entry.id}
      onPress={() => onPress(entry)}
      onDelete={(via) => onDelete(entry, via)}
    >
      <View className="min-h-[72px] justify-center py-2">
        <View className="flex-row items-center justify-between gap-x-4">
          <View className="flex-row items-center">
            <Text className="font-sans text-title font-semibold text-text" style={{ fontVariant: ['tabular-nums'] }}>
              {formatValue(entry.type, entry.value, units)}
            </Text>
            <Text className="ml-0.5 font-sans text-body-sm font-semibold text-text-secondary">
              {unitOf(entry.type, units)}
            </Text>
            {goalHit && (
              <View testID="goal-hit" className="ml-1" importantForAccessibility="no-hide-descendants">
                <Feather name="check" size={16} color={c.positive} />
              </View>
            )}
          </View>
          {!stacked && date}
        </View>
        <Text className="font-sans text-body-sm font-normal text-text-secondary">{LABEL[entry.type]}</Text>
        {stacked && date}
      </View>
    </SwipeRow>
  );
}
