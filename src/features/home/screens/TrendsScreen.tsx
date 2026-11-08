import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionButton } from '@/components/ui/ActionButton';
import { IconButton } from '@/components/ui/IconButton';
import { ScreenHeader, screenContent } from '@/components/ui/ScreenHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';

import { MeasurementCard } from '../components/MeasurementCard';
import { chartWindow, earliestMeasurementDate, shortDate } from '../model';
import { metricOptions, type HomeRange, type Metric } from '../types';
import { useHomeData } from '../useHomeData';

const ranges = [
  { label: '7D', value: 7 },
  { label: '30D', value: 30 },
  { label: '90D', value: 90 },
  { label: 'All', value: 'all' },
] as const;

export default function TrendsScreen({
  initialMetric = 'weight',
}: {
  initialMetric?: Metric;
}) {
  const data = useHomeData();
  const [metric, setMetric] = useState(initialMetric);
  const [range, setRange] = useState<HomeRange>(30);
  const [offset, setOffset] = useState(0);
  const window = chartWindow(
    data.today,
    range,
    offset,
    earliestMeasurementDate(data.records, data.today),
  );
  return (
    <SafeAreaView className="motion-colors flex-1 bg-background">
      <ScrollView contentContainerStyle={screenContent}>
        <ScreenHeader title="Trends" back />
        <SegmentedControl
          label="Trend metric"
          options={metricOptions}
          value={metric}
          onChange={setMetric}
        />
        <SegmentedControl<HomeRange>
          label="Chart range"
          options={ranges}
          value={range}
          onChange={(next) => {
            setRange(next);
            setOffset(0);
          }}
        />
        <View className="flex-row items-center gap-1">
          <IconButton
            icon="left"
            label="Previous period"
            disabled={data.loading || data.error || !window.canPrevious}
            onPress={() => setOffset(offset + 1)}
          />
          <Text className="motion-colors min-w-0 flex-1 text-center font-body text-xs text-muted">
            {shortDate(window.start)}, {window.start.slice(0, 4)} –{' '}
            {shortDate(window.end)}, {window.end.slice(0, 4)}
          </Text>
          <IconButton
            icon="right"
            label="Next period"
            disabled={data.loading || data.error || !window.canNext}
            onPress={() => setOffset(Math.max(0, offset - 1))}
          />
        </View>
        {data.error && (
          <View className="motion-colors gap-2 rounded-3xl bg-alert-surface p-3">
            <Text
              accessibilityRole="alert"
              className="motion-colors font-body text-sm text-foreground"
            >
              Couldn&apos;t load measurements.
            </Text>
            <ActionButton
              title="Try again"
              secondary
              onPress={() => void data.reload()}
            />
          </View>
        )}
        <MeasurementCard
          key={`${metric}-${range}-${window.start}-${window.end}-${data.revision}`}
          metric={metric}
          records={data.records}
          unit={data.unit}
          today={data.today}
          window={window}
          loading={data.loading}
          error={data.error}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
