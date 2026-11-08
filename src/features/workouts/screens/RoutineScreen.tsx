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
    <SafeAreaView className="flex-1 bg-background">
      <View className="mx-auto w-full max-w-[640px] px-sp-3 py-sp-2">
        <View className="min-h-[44px] flex-row items-center gap-sp-2">
          <IconButton icon="left" label="Back" onPress={backToWorkouts} />
          <Text
            accessibilityRole="header"
            className="min-w-0 flex-1 text-center font-body-medium text-body text-foreground"
          >
            Routine
          </Text>
          <IconButton
            icon="more"
            label="Routine options"
            disabled={disabled || !data.routine}
            onPress={() => setOverlay('menu')}
          />
        </View>
      </View>
      <ScrollView
        contentContainerStyle={screenContent}
        keyboardShouldPersistTaps="handled"
      >
        {data.routine && (
          <Text
            accessibilityRole="header"
            className="font-heading-semibold text-h1 text-foreground"
          >
            {data.routine.name}
          </Text>
        )}
        <SaveNotice />
        {!!data.error && (
          <View className="gap-sp-2">
            <Text
              accessibilityRole="alert"
              className="font-body text-small text-error"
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
            className="font-body text-small text-muted"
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
            <Text className="font-body text-small text-muted">
              Workout logging coming later.
            </Text>
            <View className="gap-compact">
              <View
                className={
                  stack
                    ? 'gap-sp-2'
                    : 'flex-row items-center justify-between gap-sp-2'
                }
              >
                <Text
                  accessibilityRole="header"
                  className="font-body-semibold text-h4 text-foreground"
                >
                  Exercises
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Edit Routine"
                  accessibilityState={{ disabled }}
                  disabled={disabled}
                  onPress={() => setOverlay('rename')}
                  className="min-h-[44px] min-w-[44px] items-center justify-center self-end rounded-control border border-transparent px-sp-1 focus:border-accent active:bg-surface-overlay"
                >
                  <Text
                    className={`font-body-medium text-small ${disabled ? 'text-muted' : 'text-accent'}`}
                  >
                    Edit Routine
                  </Text>
                </Pressable>
              </View>
              <Text className="font-body text-small text-muted">
                No exercises yet
              </Text>
            </View>
          </>
        ) : !data.error ? (
          <View className="gap-compact">
            <Text className="font-body text-body text-muted">
              This routine is unavailable.
            </Text>
            <ActionButton
              title="Return to Workout"
              onPress={() => router.replace('/(tabs)/workouts')}
            />
          </View>
        ) : null}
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
              onPress: async () => {
                await data.duplicate();
                show('Routine duplicated.');
              },
            },
            { title: 'Edit Routine', onPress: () => setOverlay('rename') },
            { title: 'Delete Routine', onPress: confirmDelete },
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
