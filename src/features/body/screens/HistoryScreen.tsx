import { MotionView } from '@/components/ui/Motion';
import { router } from 'expo-router';
import { ActivityIndicator, FlatList, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionButton } from '@/components/ui/ActionButton';
import { SaveNotice } from '@/components/ui/SaveNotice';
import { ScreenHeader, screenContent } from '@/components/ui/ScreenHeader';

import { HistoryRow } from '../components/HistoryRow';
import { useBodyHistory } from '../useBodyHistory';
import { useLocalToday } from '../useLocalToday';
import { useUnitPreference } from '../useUnitPreference';
import { useAppTheme } from '@/theme/AppThemeProvider';

export default function HistoryScreen() {
  const today = useLocalToday();
  const preference = useUnitPreference();
  const history = useBodyHistory(today, preference.revision);
  const { colors } = useAppTheme();
  const openEditor = (date: string) =>
    router.push({ pathname: '/measurements', params: { date } });
  return (
    <SafeAreaView
      className="motion-colors flex-1 bg-background"
      edges={['top', 'left', 'right']}
    >
      <MotionView
        className="flex-1"
        transitionKey={`${preference.unit}:${history.loading}:${history.error}:${history.dates.length}`}
      >
        <FlatList
          data={preference.loading || preference.error ? [] : history.dates}
          accessibilityLabel="Daily history"
          keyExtractor={(date) => date}
          contentContainerStyle={{ ...screenContent, gap: 0 }}
          initialNumToRender={12}
          onEndReached={history.loadMore}
          onEndReachedThreshold={0.25}
          ListHeaderComponent={
            <View className="mb-4 gap-3">
              <ScreenHeader title="History" subtitle="Your daily check-ins" />
              <SaveNotice />
              <ActionButton
                title="Log measurements"
                secondary
                onPress={() => openEditor(today)}
              />
              {preference.error ? (
                <View className="gap-2">
                  <Text
                    accessibilityRole="alert"
                    className="motion-colors font-body text-sm text-error"
                  >
                    {preference.error}
                  </Text>
                  <ActionButton
                    title="Retry units"
                    secondary
                    onPress={() => void preference.reload()}
                  />
                </View>
              ) : null}
            </View>
          }
          renderItem={({ item }) => (
            <HistoryRow
              date={item}
              today={today}
              record={history.byDate.get(item)}
              unit={preference.unit}
              onPress={() => openEditor(item)}
            />
          )}
          ListEmptyComponent={
            !history.loading &&
            !history.error &&
            !preference.loading &&
            !preference.error ? (
              <Text className="motion-colors font-body text-sm text-muted">
                No measurements yet. Log today or choose a past date in the
                editor.
              </Text>
            ) : undefined
          }
          ListFooterComponent={
            <View className="gap-2 py-2">
              {(history.loading || preference.loading) && (
                <ActivityIndicator
                  color={colors.accent}
                  accessibilityLabel="Loading history"
                />
              )}
              {history.error ? (
                <>
                  <Text
                    accessibilityRole="alert"
                    className="motion-colors font-body text-sm text-error"
                  >
                    Couldn&apos;t load history. Your saved measurements are
                    safe.
                  </Text>
                  <ActionButton
                    title="Retry history"
                    secondary
                    onPress={history.retry}
                  />
                </>
              ) : history.hasMore && !history.loading ? (
                <ActionButton
                  title="Load earlier days"
                  secondary
                  onPress={history.loadMore}
                />
              ) : null}
            </View>
          }
        />
      </MotionView>
    </SafeAreaView>
  );
}
