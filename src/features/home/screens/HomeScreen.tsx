import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionButton } from '@/components/ui/ActionButton';
import { IconButton } from '@/components/ui/IconButton';
import { SaveNotice } from '@/components/ui/SaveNotice';
import { ScreenHeader, screenContent } from '@/components/ui/ScreenHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useAppTheme } from '@/theme/AppThemeProvider';

import { MeasurementCard } from '../components/MeasurementCard';
import { RecentCheckIns } from '../components/RecentCheckIns';
import { TodaySummary } from '../components/TodaySummary';
import { chartWindow, fullDate } from '../model';
import { metricOptions, type Metric } from '../types';
import { useHomeData } from '../useHomeData';

export default function HomeScreen() {
  const data = useHomeData();
  const { colors } = useAppTheme();
  const [metric, setMetric] = useState<Metric>('weight');
  const record = data.records.find((entry) => entry.date === data.today);
  const window = chartWindow(data.today, 30);
  return (
    <SafeAreaView
      className="flex-1 bg-background"
      edges={['top', 'left', 'right']}
    >
      <ScrollView contentContainerStyle={screenContent}>
        <ScreenHeader
          title="Today"
          subtitle={fullDate(data.today)}
          right={
            <IconButton
              icon="settings"
              label="Settings"
              onPress={() => router.push('/settings')}
            />
          }
        />
        <SaveNotice />
        {data.loading ? (
          <ActivityIndicator
            color={colors.accent}
            accessibilityLabel="Loading measurements"
          />
        ) : data.error ? (
          <View className="gap-sp-2 rounded-card bg-alert-surface p-compact">
            <Text
              accessibilityRole="alert"
              className="font-body text-small text-foreground"
            >
              Couldn&apos;t load measurements.
            </Text>
            <ActionButton
              title="Try again"
              secondary
              onPress={() => void data.reload()}
            />
          </View>
        ) : (
          <>
            <TodaySummary record={record} unit={data.unit} />
            <ActionButton
              title={record ? 'Edit today' : 'Log measurements'}
              fullWidth
              onPress={() =>
                router.push({
                  pathname: '/measurements',
                  params: { date: data.today },
                })
              }
            />
            <View className="gap-sp-2">
              <View className="flex-row flex-wrap items-center justify-between gap-sp-2">
                <Text
                  accessibilityRole="header"
                  className="font-body-semibold text-h4 text-foreground"
                >
                  Your progress
                </Text>
                <Text className="font-body text-tiny text-muted">
                  Last 30 days
                </Text>
              </View>
              <SegmentedControl
                label="Progress metric"
                options={metricOptions}
                value={metric}
                onChange={setMetric}
              />
              <MeasurementCard
                key={`${metric}-${data.today}-${data.revision}`}
                metric={metric}
                records={data.records}
                unit={data.unit}
                today={data.today}
                window={window}
                loading={false}
                error={false}
                preview
              />
              <ActionButton
                title="View trends"
                secondary
                onPress={() =>
                  router.push({ pathname: '/trends', params: { metric } })
                }
              />
            </View>
            <RecentCheckIns
              records={data.records}
              unit={data.unit}
              today={data.today}
            />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
