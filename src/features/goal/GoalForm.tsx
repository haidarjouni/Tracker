import type { SQLiteDatabase } from 'expo-sqlite';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Button } from '@/components/Button';
import { ChoiceGroup } from '@/components/ChoiceGroup';
import { HelperLine } from '@/components/HelperLine';
import { NumericInput } from '@/components/NumericInput';
import { clearGoal, saveGoal } from '@/db/settings';
import { goalPreview, type Goal, type GoalDirection } from '@/lib/goal';
import { formatKg, parseWeight, resolveEditedKg, weightBounds, weightUnit, weightUnitSpoken, type Units } from '@/lib/units';

export type GoalFormProps = {
  goal: Goal | null;
  avg7: number | null;
  // Any weight logged at all; without one the preview asks for a weight instead of quoting an average.
  hasWeight?: boolean;
  db: SQLiteDatabase;
  onSaved: (goal: Goal, changed: boolean) => void;
  onCleared: (previous: Goal) => void;
  units?: Units;
  // GoalSheet places the body in the sheet's scroll area and the footer in its pinned slot.
  frame?: (body: ReactNode, footer: ReactNode, writing: boolean) => ReactNode;
};

const errors = (units: Units) => {
  const { min, max } = weightBounds(units);
  return {
    range: `Enter a target between ${min} and ${max} ${weightUnit(units)}.`,
    nan: `Enter a number, like ${formatKg(78, units)}.`,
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

export function GoalForm({ goal, avg7, hasWeight, db, onSaved, onCleared, units = 'metric', frame = plain }: GoalFormProps) {
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [direction, setDirection] = useState<GoalDirection | null>(goal?.direction ?? null);
  const ERRORS = errors(units);
  const [text, setText] = useState(goal ? formatKg(goal.targetKg, units) : '');
  const [previewText, setPreviewText] = useState(text);
  const [submitted, setSubmitted] = useState(false);
  const [writeError, setWriteError] = useState<string | null>(null);
  const [writing, setWriting] = useState(false);
  const busy = useRef(false); // guards a second press landing before the re-render

  useEffect(() => {
    const t = setTimeout(() => setPreviewText(text), PREVIEW_DELAY);
    return () => clearTimeout(t);
  }, [text]);

  // An untouched target keeps the stored kg, so a lb round trip never drifts it.
  const read = (t: string) => (goal ? resolveEditedKg(t, goal.targetKg, units) : parseWeight(t, units));
  const parsed = read(text);
  const preview = read(previewText);
  const validation = submitted && (parsed.kind === 'range' || parsed.kind === 'nan') ? ERRORS[parsed.kind] : null;
  const error = validation ?? writeError;
  const helper = error ?? goalPreview(direction, preview.kind === 'ok' ? preview.kg : null, avg7, units, hasWeight ?? avg7 !== null);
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
    const next: Goal = { direction, targetKg: parsed.kg };
    if (goal && goal.direction === next.direction && goal.targetKg === next.targetKg) {
      onSaved(goal, false);
      return;
    }
    busy.current = true;
    setWriting(true);
    setWriteError(null);
    try {
      await saveGoal(db, next);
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
      await clearGoal(db);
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
        items={[
          { value: 'lose', label: 'Lose', a11yLabel: 'Lose weight' },
          { value: 'gain', label: 'Gain', a11yLabel: 'Gain weight' },
          { value: 'maintain', label: 'Maintain', a11yLabel: 'Maintain weight' },
        ]}
      />
      <Text className="mb-2 mt-6 font-sans text-body-sm font-normal text-text-secondary">Target weight</Text>
      <NumericInput
        inputRef={inputRef}
        value={text}
        onChangeText={change}
        placeholder="0.0"
        unit={weightUnit(units)}
        accessibilityLabel={`Target weight in ${weightUnitSpoken(units)}`}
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
        accessibilityHint={canSave ? undefined : 'Choose a direction and enter a target weight.'}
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
