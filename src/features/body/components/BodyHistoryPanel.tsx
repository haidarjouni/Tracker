import { ActivityIndicator, FlatList, Text, View } from 'react-native';

import { ActionButton } from '@/components/ui/ActionButton';
import { useAppTheme } from '@/theme/AppThemeProvider';

import type { UnitSystem } from '../types';
import { useBodyHistory } from '../useBodyHistory';
import { HistoryRow } from './HistoryRow';

// Three rows, two gaps, and breathing room above/below their borders.
const HISTORY_HEIGHT = 3 * 64 + 2 * 8 + 16;

export function BodyHistoryPanel({
  today,
  revision,
  unit,
  selectedDate,
  disabled,
  visible,
  onSelectDate,
}: {
  today: string;
  revision: number;
  unit: UnitSystem;
  selectedDate: string;
  disabled: boolean;
  visible: boolean;
  onSelectDate: (date: string) => void;
}) {
  const history = useBodyHistory(today, revision);
  const { colors, mode } = useAppTheme();

  return (
    <View
      style={{ display: visible ? 'flex' : 'none' }}
      className="w-full max-w-[640px] self-center px-sp-3 pb-sp-2"
    >
      <View className="mb-sp-2 flex-row flex-wrap items-baseline justify-between gap-sp-2">
        <Text
          accessibilityRole="header"
          className="font-heading-semibold text-h3 text-foreground"
        >
          Daily history
        </Text>
        <Text className="font-body text-small text-muted">
          {history.dates.length > 3 || history.hasMore
            ? 'Scroll for more'
            : 'Tap to edit'}
        </Text>
      </View>
      <View style={{ height: HISTORY_HEIGHT }} className="overflow-hidden">
        <FlatList
          accessibilityLabel="Daily history"
          accessibilityHint="Scroll to see earlier days. Tap a day to edit it."
          data={history.dates}
          keyExtractor={(date) => date}
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingVertical: 8, paddingHorizontal: 2 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator
          indicatorStyle={mode === 'dark' ? 'white' : 'black'}
          onEndReached={visible ? history.loadMore : undefined}
          onEndReachedThreshold={0.25}
          initialNumToRender={6}
          renderItem={({ item }) => (
            <HistoryRow
              date={item}
              today={today}
              record={history.byDate.get(item)}
              unit={unit}
              selected={item === selectedDate}
              disabled={disabled}
              onPress={() => onSelectDate(item)}
            />
          )}
          ListEmptyComponent={
            !history.loading && !history.error ? (
              <View className="gap-sp-2 rounded-card border border-border-default bg-surface-raised p-compact">
                <Text className="font-body-semibold text-small text-foreground">
                  No measurements yet
                </Text>
                <Text className="font-body text-small text-muted">
                  Save your first check-in, or choose a past date.
                </Text>
              </View>
            ) : undefined
          }
          ListFooterComponent={
            <View className="gap-sp-2 py-sp-2">
              {history.error ? (
                <View className="gap-sp-2 rounded-card border-l-[4px] border-error bg-alert-surface p-compact">
                  <Text
                    accessibilityRole="alert"
                    className="font-body text-small text-foreground"
                  >
                    Couldn&apos;t load history. Your saved measurements are
                    safe.
                  </Text>
                  <ActionButton
                    title="Retry history"
                    secondary
                    onPress={history.retry}
                  />
                </View>
              ) : history.loading ? (
                <ActivityIndicator
                  color={colors.accent}
                  accessibilityLabel="Loading history"
                />
              ) : history.hasMore ? (
                <ActionButton
                  title="Load earlier days"
                  secondary
                  onPress={history.loadMore}
                />
              ) : history.dates.length > 0 ? (
                <Text className="text-center font-body text-tiny text-muted">
                  Beginning of your history
                </Text>
              ) : null}
            </View>
          }
        />
      </View>
    </View>
  );
}
