import { memo } from 'react';
import { Pressable, Text, View } from 'react-native';

import { dateLabel, displayMeasurement, formatSteps } from '../model';
import { measurementUnits, type BodyRecord, type UnitSystem } from '../types';

export const HistoryRow = memo(function HistoryRow({
  date,
  today,
  record,
  unit,
  selected,
  onPress,
  disabled,
}: {
  date: string;
  today: string;
  record?: BodyRecord;
  unit: UnitSystem;
  selected: boolean;
  onPress: () => void;
  disabled: boolean;
}) {
  const units = measurementUnits[unit];
  const summary = record
    ? `Weight ${record.weightKg === null ? 'not recorded' : `${displayMeasurement(record.weightKg, unit, 'weight')} ${units.weight}`}, waist ${record.waistCm === null ? 'not recorded' : `${displayMeasurement(record.waistCm, unit, 'waist')} ${units.waist}`}, steps ${record.steps ?? 'not recorded'}`
    : 'No entry';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Edit ${dateLabel(date, today)}, ${date}. ${summary}`}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`mb-sp-2 min-h-[64px] justify-center gap-sp-1 rounded-control border p-sp-2 focus:border-accent active:bg-surface-overlay ${selected ? 'border-accent bg-surface-overlay' : 'border-border-default bg-surface-raised'}`}
    >
      <View className="flex-row flex-wrap items-center justify-between gap-sp-2">
        <View className="flex-1 flex-row flex-wrap items-center gap-sp-2">
          <Text className="font-body-semibold text-small text-foreground">
            {dateLabel(date, today)}
          </Text>
          {!record && (
            <Text className="font-body text-small text-muted">No entry</Text>
          )}
        </View>
        <Text
          accessible={false}
          className={`font-body-medium text-tiny ${selected ? 'text-accent' : 'text-muted'}`}
        >
          {selected ? 'Editing' : 'Edit ›'}
        </Text>
      </View>
      {record ? (
        <View className="flex-row flex-wrap gap-sp-2">
          <View className="min-w-[80px] flex-1">
            <Text className="font-mono-bold text-mono text-accent">
              {displayMeasurement(record.weightKg, unit, 'weight') || '—'}{' '}
              {units.weight}
            </Text>
          </View>
          <View className="min-w-[80px] flex-1">
            <Text className="font-mono text-mono text-foreground">
              {displayMeasurement(record.waistCm, unit, 'waist') || '—'}{' '}
              {units.waist}
            </Text>
          </View>
          <View className="min-w-[80px] flex-1">
            <Text className="font-mono text-mono text-foreground">
              {record.steps === null ? '—' : formatSteps(record.steps)}{' '}
              <Text className="font-body text-tiny text-muted">steps</Text>
            </Text>
          </View>
        </View>
      ) : null}
    </Pressable>
  );
});
