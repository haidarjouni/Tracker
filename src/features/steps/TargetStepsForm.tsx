import type { SQLiteDatabase } from 'expo-sqlite';
import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { TextInput, View } from 'react-native';
import { Button } from '@/components/Button';
import { HelperLine } from '@/components/HelperLine';
import { NumericInput } from '@/components/NumericInput';
import { saveTargetSteps } from '@/db/settings';
import { formatValue, inputText, parseValue } from '@/lib/units';

export type TargetStepsFormProps = {
  target: number;
  // Steps card's 7-day average; null when nothing was logged in the last 7 days.
  avg7: number | null;
  db: SQLiteDatabase;
  onSaved: (target: number, changed: boolean) => void;
  // TargetStepsSheet places the body in the sheet's scroll area and the footer in its pinned slot.
  frame?: (body: ReactNode, footer: ReactNode, writing: boolean) => ReactNode;
};

const ERRORS = {
  range: 'Enter steps between 1 and 100,000.',
  nan: 'Enter a whole number, like 10000.',
  save: "Couldn't save your target. Try again.",
};

const plain = (body: ReactNode, footer: ReactNode) => (
  <>
    {body}
    {footer}
  </>
);

// Same rule as saveTargetSteps: whole 1-100,000, digits only (leading zeros fine).
function parseTarget(text: string) {
  const p = parseValue('steps', text);
  return p.kind === 'ok' && p.value < 1 ? { kind: 'range' as const } : p;
}

// Daily steps target sheet body (settings.md §16.3).
export function TargetStepsForm({ target, avg7, db, onSaved, frame = plain }: TargetStepsFormProps) {
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [text, setText] = useState(inputText('steps', target));
  const [submitted, setSubmitted] = useState(false);
  const [writeError, setWriteError] = useState<string | null>(null);
  const [writing, setWriting] = useState(false);
  const busy = useRef(false); // guards a second press landing before the re-render

  const parsed = parseTarget(text);
  const validation = submitted && (parsed.kind === 'range' || parsed.kind === 'nan') ? ERRORS[parsed.kind] : null;
  const error = validation ?? writeError;
  const helper =
    error ?? (avg7 === null ? 'How many steps a day you aim for.' : `Your 7-day average is ${formatValue('steps', avg7)} steps.`);
  const canSave = parsed.kind !== 'empty';

  const change = (t: string) => {
    if (busy.current) return;
    setText(t);
    setWriteError(null);
  };

  const save = async () => {
    if (busy.current) return;
    if (parsed.kind !== 'ok') {
      setSubmitted(true);
      inputRef.current?.focus();
      return;
    }
    const next = parsed.value;
    if (next === target) {
      onSaved(target, false);
      return;
    }
    busy.current = true;
    setWriting(true);
    setWriteError(null);
    try {
      await saveTargetSteps(db, next);
    } catch {
      setWriteError(ERRORS.save);
      return;
    } finally {
      busy.current = false;
      setWriting(false);
    }
    onSaved(next, true);
  };

  const body = (
    <View className="pt-6">
      <NumericInput
        inputRef={inputRef}
        value={text}
        onChangeText={change}
        placeholder={inputText('steps', target)}
        unit="steps"
        accessibilityLabel="Daily steps target"
        hint={helper}
        invalid={error !== null}
        keyboardType="number-pad"
        maxLength={6}
        autoFocus
        onSubmitEditing={() => canSave && save()}
      />
      <View className="mt-2">
        <HelperLine text={helper} error={error !== null} />
      </View>
    </View>
  );

  const footer = (
    <View className="mt-6">
      <Button
        variant="filled"
        wide
        label="Save"
        onPress={save}
        disabled={!canSave}
        busy={writing}
        accessibilityHint={canSave ? undefined : 'Enter a target.'}
      />
    </View>
  );

  return frame(body, footer, writing);
}
