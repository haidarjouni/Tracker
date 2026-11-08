import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionButton } from '@/components/ui/ActionButton';
import { SaveNotice, useSaveNotice } from '@/components/ui/SaveNotice';
import { ScreenHeader, screenContent } from '@/components/ui/ScreenHeader';
import { NameDialog } from '../components/NameDialog';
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
  const [editing, setEditing] = useState(false);
  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView
        contentContainerStyle={screenContent}
        keyboardShouldPersistTaps="handled"
      >
        <ScreenHeader
          title={data.routine?.name ?? 'Routine'}
          back
          onBack={backToWorkouts}
        />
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
                  className="font-body-semibold text-h3 text-foreground"
                >
                  Exercises
                </Text>
                <ActionButton
                  title="Edit Routine"
                  secondary
                  disabled={data.saving}
                  onPress={() => setEditing(true)}
                />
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
      {editing && data.routine && (
        <NameDialog
          title="Edit Routine"
          label="Routine name"
          initialName={data.routine.name}
          onClose={() => setEditing(false)}
          onSave={async (name) => {
            await data.rename(name);
            show('Routine renamed.');
          }}
        />
      )}
    </SafeAreaView>
  );
}
