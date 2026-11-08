import { MotionView } from '@/components/ui/Motion';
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
      className="motion-colors flex-1 bg-background"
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
        <MotionView
          transitionKey={`${data.loading}:${data.error}`}
          className="gap-6"
        >
          {data.loading ? (
            <ActivityIndicator
              color={colors.accent}
              accessibilityLabel="Loading measurements"
            />
          ) : data.error ? (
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
              <View className="gap-2">
                <View className="flex-row flex-wrap items-center justify-between gap-2">
                  <Text
                    accessibilityRole="header"
                    className="motion-colors font-body-semibold text-xl text-foreground"
                  >
                    Your progress
                  </Text>
                  <Text className="motion-colors font-body text-xs text-muted">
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
        </MotionView>
      </ScrollView>
    </SafeAreaView>
  );
}
