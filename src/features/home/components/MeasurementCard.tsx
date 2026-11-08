import { MotionView } from '@/components/ui/Motion';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Text, View } from 'react-native';

import { type BodyRecord, type UnitSystem } from '@/features/body/types';
import { useAppTheme } from '@/theme/AppThemeProvider';
import { IconButton } from '@/components/ui/IconButton';

import {
  formatValue,
  fullDate,
  measurementPoints,
  metricUnit,
  periodChange,
  weeklyAverage,
  shortDate,
} from '../model';
import type { ChartWindow, Metric } from '../types';
import { MeasurementChart } from './MeasurementChart';

export function MeasurementCard({
  metric,
  records,
  unit,
  today,
  window,
  loading,
  error,
  preview = false,
}: {
  metric: Metric;
  records: BodyRecord[];
  unit: UnitSystem;
  today: string;
  window: ChartWindow;
  loading: boolean;
  error: boolean;
  preview?: boolean;
}) {
  const { colors } = useAppTheme();
  const title = { weight: 'Weight', waist: 'Waist', steps: 'Steps' }[metric];
  const suffix = metricUnit(metric, unit);
  const points = useMemo(
    () => measurementPoints(records, metric, unit, window),
    [records, metric, unit, window],
  );
  const [selection, setSelection] = useState<number | null>(null);
  const selectedIndex = Math.min(
    selection ?? points.length - 1,
    points.length - 1,
  );
  const point = points[selectedIndex];
  const change = periodChange(points);
  const average = useMemo(
    () => weeklyAverage(records, metric, unit, today),
    [records, metric, unit, today],
  );
  const busy = loading || error;

  return (
    <MotionView
      transitionKey={`${metric}:${window.start}:${window.end}:${unit}:${loading}:${error}`}
      accessibilityLabel={`${title} chart card`}
      className="motion-colors gap-3 rounded-3xl border border-border-default bg-surface-raised p-5"
    >
      <View className="flex-row flex-wrap items-center justify-between gap-x-2">
        <Text
          accessibilityRole="header"
          className="motion-colors font-body-semibold text-base text-foreground"
        >
          {title}
        </Text>
        {!busy && !preview && (
          <Text className="motion-colors font-body text-xs text-muted">
            {change === null
              ? 'Not enough entries for change'
              : `${change > 0 ? '+' : change < 0 ? '\u2212' : ''}${formatValue(Math.abs(change))} ${suffix} in period`}
          </Text>
        )}
      </View>
      {busy ? (
        <View className="min-h-[184px] items-center justify-center gap-2">
          {loading && <ActivityIndicator color={colors.accent} />}
          <Text className="motion-colors font-body text-sm text-muted">
            {loading ? `Loading ${metric}...` : `${title} unavailable`}
          </Text>
        </View>
      ) : point ? (
        <>
          <View className="flex-row flex-wrap items-center justify-between gap-x-2">
            <View className="min-w-0 shrink grow">
              <Text
                accessibilityLiveRegion="polite"
                className="motion-colors font-mono-bold text-2xl text-accent-ink"
              >
                {formatValue(point.value)} {suffix}
              </Text>
              <Text className="motion-colors font-body text-xs text-muted">
                {fullDate(point.date)} ·{' '}
                {selectedIndex === points.length - 1 ? 'Latest' : 'Selected'}
              </Text>
            </View>
            {!preview && (
              <View className="flex-row gap-1">
                <IconButton
                  icon="left"
                  label={`Previous ${metric} measurement`}
                  disabled={selectedIndex <= 0}
                  onPress={() => setSelection(selectedIndex - 1)}
                />
                <IconButton
                  icon="right"
                  label={`Next ${metric} measurement`}
                  disabled={selectedIndex >= points.length - 1}
                  onPress={() => setSelection(selectedIndex + 1)}
                />
              </View>
            )}
          </View>
          <MeasurementChart
            points={points}
            window={window}
            selectedIndex={selectedIndex}
            onSelect={setSelection}
            label={`${title} (${suffix})`}
            wholeNumbers={metric === 'steps'}
            compact={preview}
            interactive={!preview}
          />
        </>
      ) : (
        <View
          className={
            preview
              ? 'min-h-[112px] justify-center'
              : 'min-h-[184px] justify-center'
          }
        >
          <Text className="motion-colors font-body text-sm text-muted">
            {records.some(
              (record) =>
                record.weightKg !== null ||
                record.waistCm !== null ||
                record.steps !== null,
            )
              ? `No ${metric} entries in this period`
              : `Add a measurement to see your ${metric} chart.`}
          </Text>
        </View>
      )}
      {!busy && !preview && (
        <View className="flex-row flex-wrap items-center justify-between gap-x-1">
          <View className="min-w-0 shrink grow">
            <Text className="motion-colors font-body text-xs text-muted">
              This week&apos;s average:{' '}
              <Text className="motion-colors font-body-medium text-xs text-foreground">
                {average.count
                  ? `${average.formatted} ${suffix}`
                  : 'No entries this week'}
              </Text>
            </Text>
            <Text className="motion-colors font-body text-xs text-muted">
              {shortDate(average.start)}–{shortDate(average.end)} ·{' '}
              {average.count} logged {average.count === 1 ? 'day' : 'days'}
            </Text>
          </View>
          <IconButton
            icon="info"
            label={`How this week's ${metric} average is calculated`}
            onPress={() =>
              Alert.alert(
                "How this week's average is calculated",
                average.explanation,
              )
            }
          />
        </View>
      )}
    </MotionView>
  );
}
