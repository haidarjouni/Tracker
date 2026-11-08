import { MotionView } from '@/components/ui/Motion';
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
    <SafeAreaView
      edges={['top', 'bottom']}
      className="motion-colors flex-1 bg-background"
    >
      <View className="mx-auto w-full max-w-screen-sm flex-1">
        <View className="gap-3 px-5 pb-3 pt-3">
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
            <View className="gap-2">
              <Text
                accessibilityRole="alert"
                className="motion-colors font-body text-sm text-error"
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
            <Text className="motion-colors px-4 py-6 font-body text-base text-muted">
              Exercise not found.
            </Text>
          )
        ) : (
          <ScrollView
            contentContainerStyle={{
              padding: 20,
              paddingTop: 0,
              gap: 24,
              paddingBottom: 32,
            }}
          >
            <MotionView transitionKey={tab} style={{ gap: 24 }}>
              {exercise.archived && (
                <Text className="motion-colors rounded-xl bg-surface-overlay p-3 font-body text-sm text-muted">
                  Archived exercise · retained for existing records
                </Text>
              )}
              {tab === 'history' ? (
                <View className="gap-2 py-6">
                  <Text
                    accessibilityRole="header"
                    className="motion-colors font-body-semibold text-base text-foreground"
                  >
                    No exercise history yet
                  </Text>
                  <Text className="motion-colors font-body text-sm text-muted">
                    Completed sets for this exercise will appear here when
                    workout logging is available.
                  </Text>
                </View>
              ) : (
                <>
                  <ExerciseImage exercise={exercise} large />
                  <View className="gap-2">
                    <Text
                      accessibilityRole="header"
                      className="motion-colors font-heading-semibold text-2xl text-foreground"
                    >
                      {exercise.name}
                    </Text>
                    {tab === 'summary' && (
                      <>
                        <Text className="motion-colors font-body text-sm text-foreground">
                          Primary: {labelFor(exercise.primaryMuscle)}
                        </Text>
                        <Text className="motion-colors font-body text-sm text-muted">
                          Secondary:{' '}
                          {exercise.secondaryMuscles.length
                            ? exercise.secondaryMuscles.map(labelFor).join(', ')
                            : 'None'}
                        </Text>
                        <Text className="motion-colors font-body text-sm text-muted">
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
                        className="min-h-12 flex-row items-center gap-3 rounded-xl bg-surface-raised p-3 transition-colors duration-150 ease-out focus:bg-accent-soft active:bg-accent-soft motion-reduce:transition-none"
                      >
                        <Icon name="info" color={colors.accent} />
                        <Text className="motion-colors flex-1 font-body-medium text-sm text-foreground">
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
                    <View className="gap-3">
                      {exercise.instructions.map((instruction, index) => (
                        <View key={index} className="flex-row gap-3">
                          <Text className="motion-colors min-w-[24px] font-body-semibold text-base text-accent-ink">
                            {index + 1}.
                          </Text>
                          <Text className="motion-colors min-w-0 flex-1 font-body text-base text-foreground">
                            {instruction}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : (
                    <Text className="motion-colors font-body text-sm text-muted">
                      No written instructions yet.
                      {exercise.isCustom
                        ? ' Add them using Edit Exercise in the options menu.'
                        : ''}
                    </Text>
                  )}
                </>
              )}
            </MotionView>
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
