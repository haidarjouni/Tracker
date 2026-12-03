import type { SQLiteDatabase } from 'expo-sqlite';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Button } from '@/components/Button';
import { ChoiceGroup } from '@/components/ChoiceGroup';
import { HelperLine } from '@/components/HelperLine';
import { NumericInput } from '@/components/NumericInput';
import { clearGoal, clearWaistGoal, saveGoal, saveWaistGoal } from '@/db/settings';
import { goalPreview, waistGoalPreview, type Goal, type GoalDirection, type WaistDirection, type WaistGoal } from '@/lib/goal';
import { formatValue, parseValue, resolveEditedValue, unitOf, unitSpoken, valueBounds, type Units } from '@/lib/units';

type Common = {
  db: SQLiteDatabase;
  units?: Units;
  // GoalSheet places the body in the sheet's scroll area and the footer in its pinned slot.
  frame?: (body: ReactNode, footer: ReactNode, writing: boolean) => ReactNode;
};

export type GoalFormProps =
  | (Common & {
      metric?: 'weight';
      goal: Goal | null;
      avg7: number | null;
      // Any weight logged at all; without one the preview asks for a weight instead of quoting an average.
      hasWeight?: boolean;
      onSaved: (goal: Goal, changed: boolean) => void;
      onCleared: (previous: Goal) => void;
    })
  | (Common & {
      metric: 'waist';
      goal: WaistGoal | null;
      latestCm: number | null;
      onSaved: (goal: WaistGoal, changed: boolean) => void;
      onCleared: (previous: WaistGoal) => void;
    });

type AnyGoal = Goal | WaistGoal;

const DIRECTIONS = {
  weight: [
    { value: 'lose', label: 'Lose', a11yLabel: 'Lose weight' },
    { value: 'gain', label: 'Gain', a11yLabel: 'Gain weight' },
    { value: 'maintain', label: 'Maintain', a11yLabel: 'Maintain weight' },
  ],
  waist: [
    { value: 'lose', label: 'Lose', a11yLabel: 'Lose waist size' },
    { value: 'maintain', label: 'Maintain', a11yLabel: 'Maintain waist size' },
  ],
} satisfies Record<'weight' | 'waist', { value: GoalDirection; label: string; a11yLabel: string }[]>;

const EXAMPLE = { weight: 78, waist: 88 };

const errors = (type: 'weight' | 'waist', units: Units) => {
  const { min, max } = valueBounds(type, units);
  return {
    range: `Enter a target between ${min} and ${max} ${unitOf(type, units)}.`,
    nan: `Enter a number, like ${formatValue(type, EXAMPLE[type], units)}.`,
    save: "Couldn't save your goal. Try again.",
    clear: "Couldn't clear your goal. Try again.",
  };
};

const PREVIEW_DELAY = 300; // the preview waits for a pause in typing so it never flickers per character

const plain = (body: ReactNode, footer: ReactNode) => (
  <>
    {body}
    {footer}
  </>
);

export function GoalForm(props: GoalFormProps) {
  const { db, units = 'metric', frame = plain } = props;
  const type = props.metric ?? 'weight';
  // One cast: each metric's callbacks only ever receive goals built by `make` for that metric.
  const { goal, onSaved, onCleared } = props as {
    goal: AnyGoal | null;
    onSaved: (g: AnyGoal, changed: boolean) => void;
    onCleared: (g: AnyGoal) => void;
  };
  const stored = goal ? ('targetCm' in goal ? goal.targetCm : goal.targetKg) : null;
  const make = (d: GoalDirection, value: number): AnyGoal =>
    type === 'waist' ? { direction: d as WaistDirection, targetCm: value } : { direction: d, targetKg: value };
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [direction, setDirection] = useState<GoalDirection | null>(goal?.direction ?? null);
  const ERRORS = errors(type, units);
  const [text, setText] = useState(stored !== null ? formatValue(type, stored, units) : '');
  const [previewText, setPreviewText] = useState(text);
  const [submitted, setSubmitted] = useState(false);
  const [writeError, setWriteError] = useState<string | null>(null);
  const [writing, setWriting] = useState(false);
  const busy = useRef(false); // guards a second press landing before the re-render

  useEffect(() => {
    const t = setTimeout(() => setPreviewText(text), PREVIEW_DELAY);
    return () => clearTimeout(t);
  }, [text]);

  // An untouched target keeps the stored value, so an imperial round trip never drifts it.
  const read = (t: string) => (stored !== null ? resolveEditedValue(type, t, stored, units) : parseValue(type, t, units));
  const parsed = read(text);
  const preview = read(previewText);
  const previewValue = preview.kind === 'ok' ? preview.value : null;
  const validation = submitted && (parsed.kind === 'range' || parsed.kind === 'nan') ? ERRORS[parsed.kind] : null;
  const error = validation ?? writeError;
  const helper =
    error ??
    (props.metric === 'waist'
      ? waistGoalPreview(direction as WaistDirection | null, previewValue, props.latestCm, units)
      : goalPreview(direction, previewValue, props.avg7, units, props.hasWeight ?? props.avg7 !== null));
  const canSave = direction !== null && parsed.kind !== 'empty';

  const change = (t: string) => {
    if (busy.current) return;
    setText(t);
    setWriteError(null);
  };

  const choose = (d: GoalDirection) => {
    if (busy.current) return;
    setDirection(d);
    setWriteError(null);
  };

  const save = async () => {
    if (busy.current || direction === null) return;
    if (parsed.kind !== 'ok') {
      setSubmitted(true);
      inputRef.current?.focus();
      return;
    }
    const next = make(direction, parsed.value);
    if (goal && goal.direction === direction && stored === parsed.value) {
      onSaved(goal, false);
      return;
    }
    busy.current = true;
    setWriting(true);
    setWriteError(null);
    try {
      await (type === 'waist' ? saveWaistGoal(db, next as WaistGoal) : saveGoal(db, next as Goal));
    } catch {
      setWriteError(ERRORS.save);
      return;
    } finally {
      busy.current = false;
      setWriting(false);
    }
    onSaved(next, true);
  };

  const clear = async () => {
    if (busy.current || !goal) return;
    busy.current = true;
    setWriting(true);
    try {
      await (type === 'waist' ? clearWaistGoal(db) : clearGoal(db));
    } catch {
      setWriteError(ERRORS.clear);
      return;
    } finally {
      busy.current = false;
      setWriting(false);
    }
    onCleared(goal);
  };

  const body = (
    <View className="pt-6">
      <Text className="mb-2 font-sans text-body-sm font-normal text-text-secondary">Direction</Text>
      <ChoiceGroup
        variant="fill"
        label="Direction"
        value={direction}
        onChange={choose}
        items={DIRECTIONS[type]}
      />
      <Text className="mb-2 mt-6 font-sans text-body-sm font-normal text-text-secondary">{type === 'waist' ? 'Target waist' : 'Target weight'}</Text>
      <NumericInput
        inputRef={inputRef}
        value={text}
        onChangeText={change}
        placeholder="0.0"
        unit={unitOf(type, units)}
        accessibilityLabel={`Target ${type} in ${unitSpoken(type, units)}`}
        hint={helper}
        invalid={error !== null}
        autoFocus={!goal}
        onSubmitEditing={() => canSave && save()}
      />
      <View className="mt-2">
        <HelperLine text={helper} error={error !== null} />
      </View>
    </View>
  );

  const footer = (
    <View className="mt-6 gap-y-2">
      <Button
        variant="filled"
        wide
        label="Save"
        onPress={save}
        disabled={!canSave}
        busy={writing}
        accessibilityHint={canSave ? undefined : `Choose a direction and enter a target ${type}.`}
      />
      {goal && (
        <View className="flex-row justify-center">
          <Button variant="text" label="Clear goal" onPress={clear} disabled={writing} />
        </View>
      )}
    </View>
  );

  return frame(body, footer, writing);
}
