import { MotionView } from '@/components/ui/Motion';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionButton } from '@/components/ui/ActionButton';
import { IconButton } from '@/components/ui/IconButton';
import { SaveNotice, useSaveNotice } from '@/components/ui/SaveNotice';
import { screenContent } from '@/components/ui/ScreenHeader';
import { NameDialog } from '../components/NameDialog';
import { RoutineMenu } from '../components/RoutineMenu';
import { useRoutine } from '../useRoutine';

function backToWorkouts() {
  if (router.canGoBack()) router.back();
  else router.replace('/(tabs)/workouts');
}

export default function RoutineScreen() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = typeof params.id === 'string' ? params.id : '';
  const data = useRoutine(id);
  const { show } = useSaveNotice();
  const { width, fontScale } = useWindowDimensions();
  const stack = width < 350 || fontScale > 1.3;
  const [overlay, setOverlay] = useState<'menu' | 'rename' | null>(null);
  const disabled = data.loading || data.saving;

  function confirmDelete() {
    if (!data.routine) return;
    Alert.alert(
      `Delete ${data.routine.name}?`,
      'This routine will be removed.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            void data
              .remove()
              .then(() => {
                show('Routine deleted.');
                router.dismissTo('/(tabs)/workouts');
              })
              .catch(() => {});
          },
        },
      ],
    );
  }

  return (
    <SafeAreaView className="motion-colors flex-1 bg-background">
      <View className="motion-colors border-b border-border-default bg-surface-raised">
        <View className="mx-auto w-full max-w-screen-sm px-5 py-2">
          <View className="min-h-12 flex-row items-center gap-2">
            <IconButton
              plain
              icon="left"
              label="Back"
              onPress={backToWorkouts}
            />
            <Text
              accessibilityRole="header"
              className="motion-colors min-w-0 flex-1 text-center font-body-medium text-base text-foreground"
            >
              Routine
            </Text>
            <IconButton
              plain
              icon="more"
              label="Routine options"
              disabled={disabled || !data.routine}
              onPress={() => setOverlay('menu')}
            />
          </View>
        </View>
      </View>
      <ScrollView
        contentContainerStyle={screenContent}
        keyboardShouldPersistTaps="handled"
      >
        <MotionView
          transitionKey={`${data.loading}:${data.error}:${data.routine?.name}`}
          className="gap-6"
        >
          {data.routine && (
            <Text
              accessibilityRole="header"
              className="motion-colors font-heading-semibold text-2xl text-foreground"
            >
              {data.routine.name}
            </Text>
          )}
          <SaveNotice />
          {!!data.error && (
            <View className="gap-2">
              <Text
                accessibilityRole="alert"
                className="motion-colors font-body text-sm text-error"
              >
                {data.error}
              </Text>
              <ActionButton
                title="Retry"
                secondary
                onPress={() => void data.reload()}
              />
            </View>
          )}
          {data.loading && !data.routine ? (
            <Text
              accessibilityRole="progressbar"
              className="motion-colors font-body text-sm text-muted"
            >
              Loading routine…
            </Text>
          ) : data.routine ? (
            <>
              <ActionButton
                title="Start Routine"
                fullWidth
                disabled
                onPress={() => {}}
              />
              <Text className="motion-colors font-body text-sm text-muted">
                Workout logging coming later.
              </Text>
              <View className="gap-3">
                <View
                  className={
                    stack
                      ? 'gap-2'
                      : 'flex-row items-center justify-between gap-2'
                  }
                >
                  <Text
                    accessibilityRole="header"
                    className="motion-colors font-body-semibold text-xl text-foreground"
                  >
                    Exercises
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Edit Routine"
                    accessibilityState={{ disabled }}
                    disabled={disabled}
                    onPress={() => setOverlay('rename')}
                    className="min-h-12 min-w-12 items-center justify-center self-end rounded-xl border border-transparent px-1 transition-colors duration-150 ease-out focus:border-accent active:bg-surface-overlay motion-reduce:transition-none"
                  >
                    <Text
                      className={`motion-colors font-body-medium text-base ${disabled ? 'text-muted' : 'text-accent-ink'}`}
                    >
                      Edit Routine
                    </Text>
                  </Pressable>
                </View>
                <View className="motion-colors min-h-24 justify-center border-t border-border-default py-5">
                  <Text className="motion-colors font-body text-base text-muted">
                    No exercises yet
                  </Text>
                </View>
              </View>
            </>
          ) : !data.error ? (
            <View className="gap-3">
              <Text className="motion-colors font-body text-base text-muted">
                This routine is unavailable.
              </Text>
              <ActionButton
                title="Return to Workout"
                onPress={() => router.replace('/(tabs)/workouts')}
              />
            </View>
          ) : null}
        </MotionView>
      </ScrollView>
      {overlay === 'menu' && data.routine && (
        <RoutineMenu
          name={data.routine.name}
          onClose={() =>
            setOverlay((current) => (current === 'menu' ? null : current))
          }
          actions={[
            {
              title: 'Duplicate Routine',
              icon: 'duplicate',
              onPress: async () => {
                await data.duplicate();
                show('Routine duplicated.');
              },
            },
            {
              title: 'Edit Routine',
              icon: 'edit',
              onPress: () => setOverlay('rename'),
            },
            {
              title: 'Delete Routine',
              icon: 'close',
              destructive: true,
              onPress: confirmDelete,
            },
          ]}
        />
      )}
      {overlay === 'rename' && data.routine && (
        <NameDialog
          title="Edit Routine"
          label="Routine name"
          initialName={data.routine.name}
          onClose={() => setOverlay(null)}
          onSave={async (name) => {
            await data.rename(name);
            show('Routine renamed.');
          }}
        />
      )}
    </SafeAreaView>
  );
}
