import { MotionView } from '@/components/ui/Motion';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionButton } from '@/components/ui/ActionButton';
import { Icon } from '@/components/ui/Icon';
import { SaveNotice } from '@/components/ui/SaveNotice';
import { useAppTheme } from '@/theme/AppThemeProvider';
import { CenteredHeader } from '../components/CenteredHeader';
import { ChoiceModal } from '../components/ChoiceModal';
import { ExerciseImage } from '../components/ExerciseImage';
import { equipmentOptions, labelFor, muscleOptions } from '../model';
import { useExerciseBrowser } from '../useExerciseBrowser';
import type { ExerciseListItem } from '../types';

const sections = {
  recent: 'Recently Viewed',
  custom: 'Custom Exercises',
  library: 'Exercise Library',
};

export default function ExercisesScreen() {
  const { colors } = useAppTheme();
  const browser = useExerciseBrowser();
  const [filter, setFilter] = useState<'equipment' | 'muscle' | null>(null);
  const list = useRef<FlatList<ExerciseListItem>>(null);
  useEffect(() => {
    list.current?.scrollToOffset({ offset: 0, animated: false });
  }, [browser.equipment, browser.muscle, browser.query]);
  const create = () =>
    router.push({
      pathname: '/exercises/edit',
      params: { name: browser.query.trim() },
    });
  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      className="motion-colors flex-1 bg-background"
    >
      <View className="mx-auto w-full max-w-screen-sm flex-1 px-5">
        <View className="gap-3 pb-2 pt-3">
          <CenteredHeader
            title="Exercises"
            right={
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Create exercise"
                onPress={create}
                className="min-h-12 min-w-12 items-center justify-center rounded-xl border border-transparent px-1 transition-colors duration-150 ease-out focus:border-accent active:bg-accent-soft motion-reduce:transition-none"
              >
                <Text
                  numberOfLines={1}
                  className="motion-colors font-body-semibold text-sm text-accent-ink"
                >
                  Create
                </Text>
              </Pressable>
            }
          />
          <SaveNotice />
          <View className="motion-colors min-h-12 flex-row items-center gap-2 rounded-xl border border-border-control bg-surface-sunken px-3">
            <Icon name="search" color={colors.muted} />
            <TextInput
              accessibilityLabel="Search exercises"
              placeholder="Search exercises"
              placeholderTextColor={colors.muted}
              value={browser.query}
              onChangeText={browser.setQuery}
              autoCorrect={false}
              className="motion-colors min-h-12 min-w-0 flex-1 py-2 font-body text-base text-foreground"
            />
          </View>
          <View className="flex-row flex-wrap gap-2">
            {(['equipment', 'muscle'] as const).map((kind) => (
              <Pressable
                key={kind}
                accessibilityRole="button"
                accessibilityLabel={`${kind === 'equipment' ? 'Equipment' : 'Muscle'} filter: ${browser[kind] ? labelFor(browser[kind]) : 'All'}`}
                onPress={() => setFilter(kind)}
                className="min-h-12 min-w-[132px] flex-1 flex-row items-center justify-between gap-2 rounded-xl bg-surface-overlay px-3 py-2 transition-colors duration-150 ease-out focus:bg-accent-soft active:bg-accent-soft motion-reduce:transition-none"
              >
                <Text className="motion-colors flex-1 font-body-medium text-sm text-foreground">
                  {browser[kind]
                    ? labelFor(browser[kind])
                    : kind === 'equipment'
                      ? 'All Equipment'
                      : 'All Muscles'}
                </Text>
                <Icon name="down" color={colors.muted} size={18} />
              </Pressable>
            ))}
          </View>
        </View>
        <MotionView
          className="flex-1"
          transitionKey={`${browser.equipment}:${browser.muscle}:${browser.query}:${browser.loading}:${browser.error}`}
        >
          <FlatList<ExerciseListItem>
            ref={list}
            data={browser.rows}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            initialNumToRender={12}
            maxToRenderPerBatch={12}
            windowSize={7}
            onEndReached={browser.loadMore}
            onEndReachedThreshold={0.4}
            contentContainerStyle={{ paddingBottom: 24 }}
            ListEmptyComponent={
              !browser.loading && !browser.error ? (
                <View className="gap-3 py-6">
                  <Text
                    accessibilityRole="header"
                    className="motion-colors font-body-semibold text-base text-foreground"
                  >
                    No exercises found
                  </Text>
                  <Text className="motion-colors font-body text-sm text-muted">
                    Try another search or create your own exercise.
                  </Text>
                  <ActionButton
                    title="Create Custom Exercise"
                    onPress={create}
                  />
                </View>
              ) : undefined
            }
            ListFooterComponent={
              <View className="gap-2 py-3">
                {browser.loading && (
                  <ActivityIndicator
                    color={colors.accent}
                    accessibilityLabel="Loading exercises"
                  />
                )}
                {!!browser.error && (
                  <>
                    <Text
                      accessibilityRole="alert"
                      className="motion-colors font-body text-sm text-error"
                    >
                      {browser.error}
                    </Text>
                    <ActionButton
                      secondary
                      title="Retry"
                      onPress={() => void browser.reload()}
                    />
                  </>
                )}
              </View>
            }
            renderItem={({ item, index }) => (
              <View>
                {(index === 0 ||
                  browser.rows[index - 1].section !== item.section) && (
                  <Text
                    accessibilityRole="header"
                    className="motion-colors pb-2 pt-4 font-body-semibold text-sm text-muted"
                  >
                    {sections[item.section]}
                  </Text>
                )}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${item.name}, ${labelFor(item.primaryMuscle)}${item.isCustom ? ', custom exercise' : ''}`}
                  onPress={() =>
                    router.push({
                      pathname: '/exercises/[id]',
                      params: { id: item.id },
                    })
                  }
                  className="min-h-20 flex-row items-center gap-3 border-b border-border-default py-3 transition-colors duration-150 ease-out focus:bg-accent-soft active:bg-surface-overlay motion-reduce:transition-none"
                >
                  <ExerciseImage exercise={item} />
                  <View className="min-w-0 flex-1 gap-1">
                    <Text
                      numberOfLines={2}
                      className="motion-colors font-body-semibold text-base text-foreground"
                    >
                      {item.name}
                    </Text>
                    <Text className="motion-colors font-body text-sm text-muted">
                      {labelFor(item.primaryMuscle)}
                    </Text>
                    {item.isCustom && (
                      <Text className="motion-colors self-start rounded-full bg-accent-soft px-2 py-1 font-body-medium text-xs text-accent-ink">
                        Custom
                      </Text>
                    )}
                  </View>
                  <Icon name="right" color={colors.muted} />
                </Pressable>
              </View>
            )}
          />
        </MotionView>
      </View>
      <ChoiceModal
        visible={filter !== null}
        title={filter === 'muscle' ? 'Muscles' : 'Equipment'}
        value={filter ? browser[filter] : ''}
        options={[
          {
            value: '',
            label: filter === 'muscle' ? 'All Muscles' : 'All Equipment',
          },
          ...(filter === 'muscle' ? muscleOptions : equipmentOptions),
        ]}
        onSelect={(value) => {
          if (filter === 'muscle') browser.setMuscle(value);
          else browser.setEquipment(value);
        }}
        onClose={() => setFilter(null)}
      />
    </SafeAreaView>
  );
}
