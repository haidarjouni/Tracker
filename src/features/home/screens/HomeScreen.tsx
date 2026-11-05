import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionButton } from '@/components/ui/ActionButton';

import { HomeButton } from '../components/HomeButton';
import { MeasurementCard } from '../components/MeasurementCard';
import { chartWindow, earliestMeasurementDate, shortDate } from '../model';
import type { HomeRange } from '../types';
import { useHomeData } from '../useHomeData';

export default function HomeScreen() {
  const data = useHomeData();
  const [range, setRange] = useState<HomeRange>(30);
  const [offset, setOffset] = useState(0);
  const window = chartWindow(
    data.today,
    range,
    offset,
    earliestMeasurementDate(data.records, data.today),
  );
  const busy = data.loading || data.error;
  return (
    <SafeAreaView
      className="flex-1 bg-background"
      edges={['top', 'left', 'right']}
    >
      <ScrollView
        contentContainerStyle={{
          padding: 16,
          gap: 12,
          maxWidth: 640,
          width: '100%',
          alignSelf: 'center',
        }}
      >
        <View className="flex-row flex-wrap items-center justify-between gap-sp-2">
          <Text
            accessibilityRole="header"
            className="font-heading-semibold text-h1 text-foreground"
          >
            Home
          </Text>
          <ActionButton
            title="Add measurement"
            onPress={() => router.navigate('/body')}
          />
        </View>
        <View
          accessibilityLabel="Chart range"
          className="flex-row flex-wrap gap-sp-2"
        >
          {([7, 30, 90, 'all'] as const).map((value) => (
            <HomeButton
              key={value}
              label={value === 'all' ? 'All history' : `${value} days`}
              selected={range === value}
              onPress={() => {
                setRange(value);
                setOffset(0);
              }}
            >
              {value === 'all' ? 'All' : `${value}D`}
            </HomeButton>
          ))}
        </View>
        <View className="flex-row flex-wrap items-center justify-between gap-sp-1">
          <HomeButton
            label="Previous period"
            disabled={busy || !window.canPrevious}
            onPress={() => setOffset(offset + 1)}
          >
            {'\u2039'}
          </HomeButton>
          <Text className="min-w-0 shrink text-center font-body text-tiny text-muted">
            {shortDate(window.start)}, {window.start.slice(0, 4)} –{' '}
            {shortDate(window.end)}, {window.end.slice(0, 4)}
          </Text>
          <HomeButton
            label="Next period"
            disabled={busy || !window.canNext}
            onPress={() => setOffset(Math.max(0, offset - 1))}
          >
            {'\u203a'}
          </HomeButton>
        </View>
        {data.error && (
          <View className="gap-sp-2 rounded-card border-l-[4px] border-error bg-alert-surface p-compact">
            <Text
              accessibilityRole="alert"
              className="font-body text-small text-foreground"
            >
              Couldn&apos;t load measurements.
            </Text>
            <ActionButton
              title="Try again"
              secondary
              onPress={() => {
                void data.reload();
              }}
            />
          </View>
        )}
        {(['weight', 'waist', 'steps'] as const).map((metric) => (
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
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
