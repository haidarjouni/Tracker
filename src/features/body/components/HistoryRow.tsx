import { memo } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { useAppTheme } from '@/theme/AppThemeProvider';
import { dateLabel, displayMeasurement, formatSteps } from '../model';
import { measurementUnits, type BodyRecord, type UnitSystem } from '../types';

export const HistoryRow = memo(function HistoryRow({
  date,
  today,
  record,
  unit,
  onPress,
  disabled = false,
}: {
  date: string;
  today: string;
  record?: BodyRecord;
  unit: UnitSystem;
  onPress: () => void;
  disabled?: boolean;
}) {
  const { colors } = useAppTheme();
  const units = measurementUnits[unit];
  const values = record
    ? [
        record.weightKg === null
          ? null
          : `${displayMeasurement(record.weightKg, unit, 'weight')} ${units.weight}`,
        record.waistCm === null
          ? null
          : `${displayMeasurement(record.waistCm, unit, 'waist')} ${units.waist}`,
        record.steps === null ? null : `${formatSteps(record.steps)} steps`,
      ]
        .filter(Boolean)
        .join(' · ')
    : '';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Edit ${dateLabel(date, today)}, ${date}. ${values || 'No entry'}`}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className="min-h-[64px] flex-row items-center gap-sp-2 border-b border-border-default py-compact focus:bg-accent-soft active:bg-surface-overlay"
    >
      <View className="min-w-0 flex-1 gap-sp-1">
        <Text className="font-body-semibold text-small text-foreground">
          {dateLabel(date, today)}
        </Text>
        <Text className="font-body text-small text-muted">
          {values || 'No entry'}
        </Text>
      </View>
      <Icon name="right" size={20} color={colors.muted} />
    </Pressable>
  );
});
