import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionButton } from '@/components/ui/ActionButton';
import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { SaveNotice } from '@/components/ui/SaveNotice';
import { useAppTheme } from '@/theme/AppThemeProvider';
import { CenteredHeader } from '../components/CenteredHeader';
import { ExerciseImage } from '../components/ExerciseImage';
import { ExerciseDetailTabs } from '../components/ExerciseDetailTabs';
import { ExerciseOptions } from '../components/ExerciseOptions';
import { ExerciseWeightChart } from '../components/ExerciseWeightChart';
import { LoggingHelpModal } from '../components/LoggingHelpModal';
import { loggingHelp } from '../loggingHelp';
import { labelFor } from '../model';
import { supportsWeightTrend } from '../performance';
import { useExerciseDetail } from '../useExerciseDetail';

type Tab = 'summary' | 'history' | 'howto';

export default function ExerciseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const exerciseId = typeof id === 'string' ? id : '';
  return <ExerciseDetail key={exerciseId} id={exerciseId} />;
}

function ExerciseDetail({ id }: { id: string }) {
  const detail = useExerciseDetail(id);
  const { colors } = useAppTheme();
  const [tab, setTab] = useState<Tab>('summary');
  const [helpOpen, setHelpOpen] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const exercise = detail.exercise;
  const help = exercise ? loggingHelp(exercise) : null;
  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-background">
      <View className="mx-auto w-full max-w-[640px] flex-1">
        <View className="gap-compact px-sp-3 pb-compact pt-compact">
          <CenteredHeader
            title={exercise?.name ?? 'Exercise'}
            right={
              exercise ? (
                <IconButton
                  icon="more"
                  label="Exercise options"
                  onPress={() => setOptionsOpen(true)}
                />
              ) : undefined
            }
          />
          <SaveNotice />
          {!!detail.error && (
            <View className="gap-sp-2">
              <Text
                accessibilityRole="alert"
                className="font-body text-small text-error"
              >
                {detail.error}
              </Text>
              <ActionButton
                secondary
                title="Retry"
                onPress={() => void detail.reload()}
              />
            </View>
          )}
          {exercise && <ExerciseDetailTabs value={tab} onChange={setTab} />}
        </View>
        {detail.loading && !exercise ? (
          <ActivityIndicator
            color={colors.accent}
            accessibilityLabel="Loading exercise details"
          />
        ) : !exercise ? (
          !detail.error && (
            <Text className="px-sp-3 py-sp-4 font-body text-body text-muted">
              Exercise not found.
            </Text>
          )
        ) : (
          <ScrollView
            contentContainerStyle={{
              padding: 16,
              paddingTop: 0,
              gap: 16,
              paddingBottom: 32,
            }}
          >
            {exercise.archived && (
              <Text className="rounded-control bg-surface-overlay p-compact font-body text-small text-muted">
                Archived exercise · retained for existing records
              </Text>
            )}
            {tab === 'history' ? (
              <View className="gap-sp-2 py-sp-4">
                <Text
                  accessibilityRole="header"
                  className="font-body-semibold text-body text-foreground"
                >
                  No exercise history yet
                </Text>
                <Text className="font-body text-small text-muted">
                  Completed sets for this exercise will appear here when workout
                  logging is available.
                </Text>
              </View>
            ) : (
              <>
                <ExerciseImage exercise={exercise} large />
                <View className="gap-sp-2">
                  <Text
                    accessibilityRole="header"
                    className="font-heading-semibold text-h3 text-foreground"
                  >
                    {exercise.name}
                  </Text>
                  {tab === 'summary' && (
                    <>
                      <Text className="font-body text-small text-foreground">
                        Primary: {labelFor(exercise.primaryMuscle)}
                      </Text>
                      <Text className="font-body text-small text-muted">
                        Secondary:{' '}
                        {exercise.secondaryMuscles.length
                          ? exercise.secondaryMuscles.map(labelFor).join(', ')
                          : 'None'}
                      </Text>
                      <Text className="font-body text-small text-muted">
                        Equipment: {labelFor(exercise.equipment)}
                      </Text>
                    </>
                  )}
                </View>
                {tab === 'summary' ? (
                  <>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => setHelpOpen(true)}
                      className="min-h-[48px] flex-row items-center gap-compact rounded-control bg-surface-raised p-compact focus:bg-accent-soft active:bg-accent-soft"
                    >
                      <Icon name="info" color={colors.accent} />
                      <Text className="flex-1 font-body-medium text-small text-foreground">
                        {help?.title}
                      </Text>
                      <Icon name="right" color={colors.muted} />
                    </Pressable>
                    {supportsWeightTrend(exercise.mode) && (
                      <ExerciseWeightChart
                        points={detail.points}
                        unit={exercise.unit ?? detail.defaultUnit}
                      />
                    )}
                  </>
                ) : exercise.instructions.length ? (
                  <View className="gap-compact">
                    {exercise.instructions.map((instruction, index) => (
                      <View key={index} className="flex-row gap-compact">
                        <Text className="min-w-[24px] font-body-semibold text-body text-accent">
                          {index + 1}.
                        </Text>
                        <Text className="min-w-0 flex-1 font-body text-body text-foreground">
                          {instruction}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : (
                  <Text className="font-body text-small text-muted">
                    No written instructions yet.
                    {exercise.isCustom
                      ? ' Add them using Edit Exercise in the options menu.'
                      : ''}
                  </Text>
                )}
              </>
            )}
          </ScrollView>
        )}
      </View>
      {exercise && (
        <ExerciseOptions
          visible={optionsOpen}
          exercise={exercise}
          db={detail.db}
          onClose={() => setOptionsOpen(false)}
          onChanged={detail.reload}
        />
      )}
      {help && (
        <LoggingHelpModal
          visible={helpOpen}
          title={help.title}
          body={help.body}
          onClose={() => setHelpOpen(false)}
        />
      )}
    </SafeAreaView>
  );
}
