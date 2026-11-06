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
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-background">
      <View className="mx-auto w-full max-w-[640px] flex-1 px-sp-3">
        <View className="gap-compact pb-sp-2 pt-compact">
          <CenteredHeader
            title="Exercises"
            right={
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Create exercise"
                onPress={create}
                className="min-h-[44px] min-w-[44px] items-center justify-center rounded-control border border-transparent px-sp-1 focus:border-accent active:bg-accent-soft"
              >
                <Text
                  numberOfLines={1}
                  className="font-body-semibold text-small text-accent"
                >
                  Create
                </Text>
              </Pressable>
            }
          />
          <SaveNotice />
          <View className="min-h-[48px] flex-row items-center gap-sp-2 rounded-control border border-border-control bg-surface-sunken px-compact">
            <Icon name="search" color={colors.muted} />
            <TextInput
              accessibilityLabel="Search exercises"
              placeholder="Search exercises"
              placeholderTextColor={colors.muted}
              value={browser.query}
              onChangeText={browser.setQuery}
              autoCorrect={false}
              className="min-h-[48px] min-w-0 flex-1 py-sp-2 font-body text-body text-foreground"
            />
          </View>
          <View className="flex-row flex-wrap gap-sp-2">
            {(['equipment', 'muscle'] as const).map((kind) => (
              <Pressable
                key={kind}
                accessibilityRole="button"
                accessibilityLabel={`${kind === 'equipment' ? 'Equipment' : 'Muscle'} filter: ${browser[kind] ? labelFor(browser[kind]) : 'All'}`}
                onPress={() => setFilter(kind)}
                className="min-h-[44px] min-w-[132px] flex-1 flex-row items-center justify-between gap-sp-2 rounded-control bg-surface-overlay px-compact py-sp-2 focus:bg-accent-soft active:bg-accent-soft"
              >
                <Text className="flex-1 font-body-medium text-small text-foreground">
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
              <View className="gap-compact py-sp-4">
                <Text
                  accessibilityRole="header"
                  className="font-body-semibold text-body text-foreground"
                >
                  No exercises found
                </Text>
                <Text className="font-body text-small text-muted">
                  Try another search or create your own exercise.
                </Text>
                <ActionButton title="Create Custom Exercise" onPress={create} />
              </View>
            ) : undefined
          }
          ListFooterComponent={
            <View className="gap-sp-2 py-compact">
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
                    className="font-body text-small text-error"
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
                  className="pb-sp-2 pt-sp-3 font-body-semibold text-small text-muted"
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
                className="min-h-[76px] flex-row items-center gap-compact border-b border-border-default py-compact focus:bg-accent-soft active:bg-surface-overlay"
              >
                <ExerciseImage exercise={item} />
                <View className="min-w-0 flex-1 gap-sp-1">
                  <Text
                    numberOfLines={2}
                    className="font-body-semibold text-body text-foreground"
                  >
                    {item.name}
                  </Text>
                  <Text className="font-body text-small text-muted">
                    {labelFor(item.primaryMuscle)}
                  </Text>
                  {item.isCustom && (
                    <Text className="self-start rounded-[4px] bg-accent-soft px-sp-1 font-body-medium text-tiny text-accent">
                      Custom
                    </Text>
                  )}
                </View>
                <Icon name="right" color={colors.muted} />
              </Pressable>
            </View>
          )}
        />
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
