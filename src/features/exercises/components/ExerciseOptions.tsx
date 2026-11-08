import { MotionModal, MotionView } from '@/components/ui/Motion';
import { router } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useRef, useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';

import { ActionButton } from '@/components/ui/ActionButton';
import { useSaveNotice } from '@/components/ui/SaveNotice';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import {
  archiveCustomExercise,
  duplicateCustomExercise,
  setExerciseUnit,
} from '../repository';
import type { Exercise } from '../types';

export function ExerciseOptions({
  visible,
  exercise,
  db,
  onClose,
  onChanged,
}: {
  visible: boolean;
  exercise: Exercise;
  db: SQLiteDatabase;
  onClose: () => void;
  onChanged: () => Promise<void>;
}) {
  const { show } = useSaveNotice();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const writing = useRef(false);
  async function perform(action: () => Promise<void>) {
    if (writing.current) return;
    writing.current = true;
    setBusy(true);
    setError('');
    try {
      await action();
    } catch {
      setError('Couldn’t save this change. Try again.');
    } finally {
      writing.current = false;
      setBusy(false);
    }
  }
  function archive() {
    Alert.alert(
      'Archive exercise?',
      'Hide this exercise from future selection. Existing routines and workout history keep their records.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Archive',
          style: 'destructive',
          onPress: () =>
            void perform(async () => {
              await archiveCustomExercise(db, exercise.id);
              show('Exercise archived.');
              onClose();
              router.dismissTo('/exercises');
            }),
        },
      ],
    );
  }
  return (
    <MotionModal
      transparent
      visible={visible}
      onRequestClose={() => {
        if (!busy) onClose();
      }}
    >
      <View className="motion-colors flex-1 items-center justify-center bg-scrim/50 p-4">
        <View
          accessibilityViewIsModal
          className="motion-colors max-h-[90%] w-full max-w-[480px] rounded-3xl bg-surface-raised p-5"
        >
          <ScrollView contentContainerStyle={{ gap: 16 }}>
            <MotionView
              transitionKey={`${busy}:${error}:${exercise.unit}`}
              style={{ gap: 16 }}
            >
              <Text
                accessibilityRole="header"
                className="motion-colors font-heading-semibold text-2xl text-foreground"
              >
                Exercise options
              </Text>
              <Text className="motion-colors font-body text-sm text-muted">
                Weight display for this exercise
              </Text>
              <SegmentedControl
                label="Exercise weight unit"
                value={exercise.unit ?? 'inherit'}
                disabled={busy}
                options={[
                  { label: 'Default', value: 'inherit' },
                  { label: 'kg', value: 'kg' },
                  { label: 'lb', value: 'lb' },
                ]}
                onChange={(next) =>
                  void perform(async () => {
                    await setExerciseUnit(
                      db,
                      exercise.id,
                      next === 'inherit' ? null : (next as 'kg' | 'lb'),
                    );
                    await onChanged();
                  })
                }
              />
              {exercise.isCustom && (
                <>
                  <ActionButton
                    secondary
                    fullWidth
                    title="Edit Exercise"
                    disabled={busy}
                    onPress={() => {
                      onClose();
                      router.push({
                        pathname: '/exercises/edit',
                        params: { id: exercise.id },
                      });
                    }}
                  />
                  <ActionButton
                    secondary
                    fullWidth
                    title="Duplicate Exercise"
                    disabled={busy}
                    onPress={() =>
                      void perform(async () => {
                        const id = await duplicateCustomExercise(
                          db,
                          exercise.id,
                        );
                        show('Exercise duplicated.');
                        onClose();
                        router.push({
                          pathname: '/exercises/[id]',
                          params: { id },
                        });
                      })
                    }
                  />
                  {!exercise.archived && (
                    <ActionButton
                      secondary
                      fullWidth
                      title="Archive Exercise"
                      disabled={busy}
                      onPress={archive}
                    />
                  )}
                </>
              )}
              {!!error && (
                <Text
                  accessibilityRole="alert"
                  className="motion-colors font-body text-sm text-error"
                >
                  {error}
                </Text>
              )}
              <ActionButton
                fullWidth
                title={busy ? 'Saving…' : 'Done'}
                disabled={busy}
                onPress={onClose}
              />
            </MotionView>
          </ScrollView>
        </View>
      </View>
    </MotionModal>
  );
}
