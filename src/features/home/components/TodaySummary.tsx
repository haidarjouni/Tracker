import { MotionView } from '@/components/ui/Motion';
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
    <MotionView
      transitionKey={`${unit}:${record?.date}:${record?.weightKg}:${record?.waistCm}:${record?.steps}`}
      className="gap-2"
      accessibilityLabel="Today's measurements"
    >
      <View className={stacked ? 'gap-2' : 'flex-row gap-2'}>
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
              className="motion-colors min-w-0 gap-3 rounded-3xl border border-border-default bg-surface-raised p-4"
            >
              <View className="flex-row flex-wrap items-center gap-2">
                <View className="motion-colors h-10 w-10 items-center justify-center rounded-full bg-accent-soft">
                  <Icon name={metric} size={20} color={colors.accent} />
                </View>
                <Text className="motion-colors shrink font-body-medium text-sm text-muted">
                  {metric === 'weight' ? 'Weight' : 'Waist'}
                </Text>
              </View>
              <Text
                className={
                  value
                    ? 'font-mono-bold text-2xl text-foreground'
                    : 'font-body text-sm text-muted'
                }
              >
                {value ? `${value} ${units[metric]}` : 'Not logged'}
              </Text>
            </View>
          );
        })}
      </View>
      <View className="motion-colors flex-row flex-wrap items-center justify-between gap-3 rounded-3xl border border-border-default bg-surface-raised p-4">
        <View className="flex-row flex-wrap items-center gap-2">
          <Icon name="steps" size={20} color={colors.accent} />
          <Text className="motion-colors shrink font-body-medium text-sm text-muted">
            Steps
          </Text>
        </View>
        <Text
          className={
            record?.steps != null
              ? 'font-body-semibold text-base text-foreground'
              : 'font-body text-sm text-muted'
          }
        >
          {record?.steps != null
            ? `${formatSteps(record.steps)} steps`
            : 'Not logged'}
        </Text>
      </View>
    </MotionView>
  );
}
