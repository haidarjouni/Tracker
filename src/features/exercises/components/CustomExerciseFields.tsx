import { useState } from 'react';
import { Image, Pressable, Switch, Text, TextInput, View } from 'react-native';

import { ActionButton } from '@/components/ui/ActionButton';
import { Icon } from '@/components/ui/Icon';
import { useAppTheme } from '@/theme/AppThemeProvider';

import {
  equipmentOptions,
  labelFor,
  muscleOptions,
  trackingModeOptions,
} from '../model';
import { photoUri } from '../photos';
import type { TrackingMode } from '../types';
import type { useCustomExerciseEditor } from '../useCustomExerciseEditor';
import { ChoiceModal } from './ChoiceModal';

type Editor = ReturnType<typeof useCustomExerciseEditor>;
type Choice = 'equipment' | 'mode' | 'primary' | 'secondary';

function SelectField({
  label,
  value,
  disabled,
  onPress,
}: {
  label: string;
  value: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  const { colors } = useAppTheme();
  return (
    <View className="gap-sp-1">
      <Text className="font-body-medium text-small text-foreground">
        {label}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value}`}
        accessibilityState={{ disabled: Boolean(disabled) }}
        disabled={disabled}
        onPress={onPress}
        className="min-h-[48px] flex-row items-center justify-between gap-sp-2 rounded-control border border-border-control bg-surface-sunken px-compact py-sp-2 focus:border-accent active:bg-accent-soft"
      >
        <Text className="flex-1 font-body text-body text-foreground">
          {value}
        </Text>
        {!disabled && <Icon name="down" color={colors.muted} size={20} />}
      </Pressable>
    </View>
  );
}

export function CustomExerciseFields({ editor }: { editor: Editor }) {
  const { colors } = useAppTheme();
  const [choice, setChoice] = useState<Choice | null>(null);
  const [imageFailed, setImageFailed] = useState(false);
  const draft = editor.draft;
  const busy = editor.saving || editor.picking;
  const preview =
    editor.photo.kind === 'replace'
      ? editor.photo.asset.uri
      : editor.photo.kind === 'remove'
        ? undefined
        : photoUri(draft.photoPath);
  const options =
    choice === 'equipment'
      ? equipmentOptions
      : choice === 'mode'
        ? trackingModeOptions
        : choice === 'secondary'
          ? muscleOptions.filter(
              (muscle) =>
                muscle.value !== draft.primaryMuscle &&
                !draft.secondaryMuscles.includes(muscle.value),
            )
          : muscleOptions;
  const inputClass =
    'min-h-[48px] rounded-control border border-border-control bg-surface-sunken px-compact py-sp-2 font-body text-body text-foreground';

  function select(value: string) {
    if (choice === 'equipment') editor.edit('equipment', value);
    if (choice === 'mode') editor.edit('mode', value as TrackingMode);
    if (choice === 'primary') {
      editor.edit('primaryMuscle', value);
      editor.edit(
        'secondaryMuscles',
        draft.secondaryMuscles.filter((muscle) => muscle !== value),
      );
    }
    if (choice === 'secondary')
      editor.edit('secondaryMuscles', [...draft.secondaryMuscles, value]);
  }

  return (
    <View className="gap-sp-3">
      <View className="gap-sp-1">
        <Text className="font-body-medium text-small text-foreground">
          Name *
        </Text>
        <TextInput
          accessibilityLabel="Exercise name"
          value={draft.name}
          onChangeText={(text) => editor.edit('name', text)}
          editable={!busy}
          autoCapitalize="words"
          placeholder="Exercise name"
          placeholderTextColor={colors.muted}
          className={inputClass}
        />
      </View>
      <SelectField
        label="Equipment *"
        value={draft.equipment ? labelFor(draft.equipment) : 'Choose equipment'}
        disabled={busy}
        onPress={() => setChoice('equipment')}
      />
      <SelectField
        label="Tracking mode *"
        value={
          trackingModeOptions.find((item) => item.value === draft.mode)
            ?.label ?? draft.mode
        }
        disabled={busy || Boolean(editor.id)}
        onPress={() => setChoice('mode')}
      />
      {editor.id && (
        <Text className="-mt-sp-2 font-body text-tiny text-muted">
          Tracking mode is fixed after saving. Create a new exercise to use a
          different mode.
        </Text>
      )}
      <SelectField
        label="Primary muscle *"
        value={
          draft.primaryMuscle
            ? labelFor(draft.primaryMuscle)
            : 'Choose primary muscle'
        }
        disabled={busy}
        onPress={() => setChoice('primary')}
      />
      <View className="gap-sp-2">
        <Text className="font-body-medium text-small text-foreground">
          Secondary muscles
        </Text>
        {draft.secondaryMuscles.length ? (
          <View className="flex-row flex-wrap gap-sp-2">
            {draft.secondaryMuscles.map((muscle) => (
              <Pressable
                key={muscle}
                accessibilityRole="button"
                accessibilityLabel={`Remove secondary muscle ${labelFor(muscle)}`}
                disabled={busy}
                onPress={() =>
                  editor.edit(
                    'secondaryMuscles',
                    draft.secondaryMuscles.filter((value) => value !== muscle),
                  )
                }
                className="min-h-[44px] flex-row items-center gap-sp-2 rounded-control border border-border-control bg-surface-raised px-compact py-sp-2 focus:border-accent active:bg-accent-soft"
              >
                <Text className="shrink font-body text-small text-foreground">
                  {labelFor(muscle)}
                </Text>
                <Icon name="close" size={16} color={colors.muted} />
              </Pressable>
            ))}
          </View>
        ) : (
          <Text className="font-body text-small text-muted">None</Text>
        )}
        <ActionButton
          title="Add secondary muscle"
          secondary
          disabled={busy}
          onPress={() => setChoice('secondary')}
        />
      </View>
      <View className="min-h-[44px] flex-row items-center justify-between gap-compact">
        <Text className="flex-1 font-body text-small text-foreground">
          Single-side movement
        </Text>
        <Switch
          accessibilityLabel="Single-side movement"
          value={draft.isUnilateral}
          disabled={busy}
          onValueChange={(value) => editor.edit('isUnilateral', value)}
          trackColor={{ true: colors.accent, false: colors.border.control }}
        />
      </View>
      <View className="gap-sp-1">
        <Text className="font-body-medium text-small text-foreground">
          Instructions (optional)
        </Text>
        <TextInput
          accessibilityLabel="Exercise instructions, one step per line"
          value={draft.instructions.join('\n')}
          onChangeText={(text) => editor.edit('instructions', text.split('\n'))}
          editable={!busy}
          multiline
          textAlignVertical="top"
          placeholder="One step per line"
          placeholderTextColor={colors.muted}
          className={`${inputClass} min-h-[120px]`}
        />
      </View>
      <View className="gap-sp-2">
        <Text className="font-body-medium text-small text-foreground">
          Photo (optional)
        </Text>
        {preview && !imageFailed ? (
          <Image
            key={preview}
            source={{ uri: preview }}
            onLoad={() => setImageFailed(false)}
            onError={() => setImageFailed(true)}
            accessibilityLabel="Custom exercise photo preview"
            resizeMode="contain"
            className="h-[180px] w-full rounded-control bg-surface-overlay"
          />
        ) : (
          <Text className="font-body text-small text-muted">
            {preview
              ? 'Photo unavailable. Choose a different photo or remove it.'
              : 'No photo selected'}
          </Text>
        )}
        <View className="flex-row flex-wrap gap-sp-2">
          <ActionButton
            title={
              editor.picking
                ? 'Opening photos…'
                : preview
                  ? 'Replace photo'
                  : 'Choose photo'
            }
            secondary
            disabled={busy}
            onPress={() => {
              setImageFailed(false);
              void editor.pickPhoto();
            }}
          />
          {preview && (
            <ActionButton
              title="Remove photo"
              secondary
              disabled={busy}
              onPress={editor.removePhoto}
            />
          )}
        </View>
        <Text className="font-body text-tiny text-muted">
          A resized copy stays privately on this device.
        </Text>
      </View>
      <ChoiceModal
        visible={choice !== null}
        title={
          choice === 'equipment'
            ? 'Equipment'
            : choice === 'mode'
              ? 'Tracking mode'
              : choice === 'secondary'
                ? 'Add secondary muscle'
                : 'Primary muscle'
        }
        options={options}
        value={
          choice === 'equipment'
            ? draft.equipment
            : choice === 'mode'
              ? draft.mode
              : draft.primaryMuscle
        }
        onSelect={select}
        onClose={() => setChoice(null)}
      />
    </View>
  );
}
