import { MotionView } from '@/components/ui/Motion';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';

import { ActionButton } from '@/components/ui/ActionButton';
import { IconButton } from '@/components/ui/IconButton';

import { formatSteps, parseSteps } from '../model';
import { measurementUnits } from '../types';
import type { useBodyEditor } from '../useBodyEditor';
import { MeasurementField } from './MeasurementField';

export function MeasurementForm({
  editor,
  onSave,
}: {
  editor: ReturnType<typeof useBodyEditor>;
  onSave: () => void;
}) {
  const [stepsFocused, setStepsFocused] = useState(false);
  const units = measurementUnits[editor.unit];
  const total = parseSteps(editor.draft.steps);
  return (
    <MotionView
      transitionKey={`${editor.date}:${editor.error}:${JSON.stringify(editor.errors)}`}
      className="motion-colors gap-4 rounded-3xl border border-border-default bg-surface-raised p-5"
    >
      <View className="flex-row items-center justify-between gap-2">
        <Text className="motion-colors flex-1 font-body text-sm text-muted">
          All measurements are optional.
        </Text>
        <IconButton
          icon="info"
          label="Measurement help"
          onPress={() =>
            Alert.alert(
              'Editing measurements',
              'Clear a saved value and save to remove it. Clearing every value asks you to confirm deleting this day’s record.',
            )
          }
        />
      </View>
      {(['weight', 'waist', 'steps'] as const).map((key) => (
        <MeasurementField
          key={key}
          label={
            key === 'weight'
              ? 'Weight'
              : key === 'waist'
                ? 'Waist'
                : 'Daily steps'
          }
          unit={key === 'steps' ? 'steps' : units[key]}
          value={editor.draft[key]}
          onChange={(value) => editor.edit(key, value)}
          error={editor.errors[key]}
          disabled={editor.saving}
          hint={
            key === 'steps'
              ? 'Optional. Below 100 means thousands: 2 means 2,000. 800 means 800.'
              : undefined
          }
          onFocus={() => setStepsFocused(key === 'steps')}
          onBlur={() => {
            if (key === 'steps') setStepsFocused(false);
          }}
        />
      ))}
      {stepsFocused && (
        <Text className="motion-colors font-body text-sm text-muted">
          2 = 2k; 20 = 20k; 800 = 0.8k
        </Text>
      )}
      {typeof total === 'number' && (
        <Text
          accessibilityLiveRegion="polite"
          className="motion-colors font-body text-sm text-muted"
        >
          {formatSteps(total)} steps ({total.toLocaleString('en-US')} total)
        </Text>
      )}
      {editor.error ? (
        <Text
          accessibilityRole="alert"
          className="motion-colors font-body text-sm text-error"
        >
          {editor.error}
        </Text>
      ) : null}
      <ActionButton
        title={editor.saving ? 'Saving...' : 'Save measurements'}
        fullWidth
        disabled={!editor.dirty || editor.saving}
        onPress={onSave}
      />
    </MotionView>
  );
}
