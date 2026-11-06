import { Text, useWindowDimensions, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { displayMeasurement, formatSteps } from '@/features/body/model';
import {
  measurementUnits,
  type BodyRecord,
  type UnitSystem,
} from '@/features/body/types';
import { useAppTheme } from '@/theme/AppThemeProvider';

export function TodaySummary({
  record,
  unit,
}: {
  record?: BodyRecord;
  unit: UnitSystem;
}) {
  const { width, fontScale } = useWindowDimensions();
  const { colors } = useAppTheme();
  const units = measurementUnits[unit];
  const stacked = width < 340 || fontScale > 1.3;
  return (
    <View className="gap-sp-2" accessibilityLabel="Today's measurements">
      <View className={stacked ? 'gap-sp-2' : 'flex-row gap-sp-2'}>
        {(['weight', 'waist'] as const).map((metric) => {
          const value = displayMeasurement(
            (metric === 'weight' ? record?.weightKg : record?.waistCm) ?? null,
            unit,
            metric,
          );
          return (
            <View
              key={metric}
              style={stacked ? undefined : { flex: 1 }}
              className="min-w-0 gap-sp-2 rounded-card border border-border-default bg-surface-raised p-compact"
            >
              <View className="flex-row items-center gap-sp-2">
                <Icon name={metric} size={20} color={colors.accent} />
                <Text className="font-body-medium text-small text-muted">
                  {metric === 'weight' ? 'Weight' : 'Waist'}
                </Text>
              </View>
              <Text
                className={
                  value
                    ? 'font-mono-bold text-[24px] leading-[32px] text-foreground'
                    : 'font-body text-small text-muted'
                }
              >
                {value ? `${value} ${units[metric]}` : 'Not logged'}
              </Text>
            </View>
          );
        })}
      </View>
      <View className="flex-row flex-wrap items-center justify-between gap-sp-2 rounded-card border border-border-default bg-surface-raised p-compact">
        <View className="flex-row items-center gap-sp-2">
          <Icon name="steps" size={20} color={colors.accent} />
          <Text className="font-body-medium text-small text-muted">Steps</Text>
        </View>
        <Text
          className={
            record?.steps != null
              ? 'font-body-semibold text-body text-foreground'
              : 'font-body text-small text-muted'
          }
        >
          {record?.steps != null
            ? `${formatSteps(record.steps)} steps`
            : 'Not logged'}
        </Text>
      </View>
    </View>
  );
}
