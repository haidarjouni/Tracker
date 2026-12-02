import { DatePickerDialog, Host } from '@expo/ui/jetpack-compose';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useRef, useState, type ReactNode } from 'react';
import { View, useColorScheme } from 'react-native';
import { Button } from '@/components/Button';
import { ChoiceGroup } from '@/components/ChoiceGroup';
import { Dialog } from '@/components/Dialog';
import { HelperLine } from '@/components/HelperLine';
import { InlineNotice } from '@/components/InlineNotice';
import { NumericInput } from '@/components/NumericInput';
import {
  deleteMeasurement,
  moveMeasurement,
  upsertMeasurement,
  type Measurement,
} from '@/db/measurements';
import { addDays, formatDayShort, formatDaySpoken, relativeDay } from '@/lib/dates';
import { saveOutcome, type SaveOutcome } from '@/lib/saveOutcome';
import { formatKg, parseWeight, resolveEditedKg, weightBounds, weightUnit, weightUnitSpoken, type Units } from '@/lib/units';
import { colors } from '@/theme/tokens';

type Choice = 'today' | 'yesterday' | 'other';

export type LogFormProps = {
  mode: 'new' | 'edit';
  today: string;
  entries: Measurement[];
  db: SQLiteDatabase;
  onSaved: (outcome: SaveOutcome, kg: number, date: string) => void;
  onDeleted: (row: Measurement) => void;
  units?: Units;
  // LogSheet places the body in the sheet's scroll area and the footer in its pinned slot.
  frame?: (body: ReactNode, footer: ReactNode, writing: boolean) => ReactNode;
};

const errors = (units: Units) => {
  const { min, max } = weightBounds(units);
  return {
    range: `Enter a weight between ${min} and ${max} ${weightUnit(units)}.`,
    nan: `Enter a number, like ${formatKg(82.4, units)}.`,
    save: "Couldn't save. Try again.",
    delete: "Couldn't delete this entry. Try again.",
  };
};

const plain = (body: ReactNode, footer: ReactNode) => (
  <>
    {body}
    {footer}
  </>
);

export function LogForm({ mode, today: todayProp, entries: entriesProp, db, onSaved, onDeleted, units = 'metric', frame = plain }: LogFormProps) {
  const c = colors[useColorScheme() ?? 'dark'];
  // One sheet visit works on the data it opened with: a reload behind the closing sheet changes nothing here.
  const [{ today, entries }] = useState({ today: todayProp, entries: entriesProp });
  const editing = mode === 'edit' ? (entries.find((e) => e.date === today) ?? null) : null;
  const last = entries.filter((e) => e !== editing).at(-1);

  const unit = weightUnit(units);
  const ERRORS = errors(units);
  const [text, setText] = useState(editing ? formatKg(editing.value, units) : '');
  const [choice, setChoice] = useState<Choice>('today');
  const [otherDate, setOtherDate] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [writeError, setWriteError] = useState<string | null>(null);
  const [writing, setWriting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const busy = useRef(false); // guards a second press landing before the re-render

  const yesterday = addDays(today, -1);
  const date = choice === 'today' ? today : choice === 'yesterday' ? yesterday : (otherDate ?? today);
  // An untouched edit keeps the stored kg, so a lb round trip never drifts it.
  const parsed = editing ? resolveEditedKg(text, editing.value, units) : parseWeight(text, units);
  const conflict = entries.find((e) => e.date === date && e !== editing);

  const validation = submitted && (parsed.kind === 'range' || parsed.kind === 'nan') ? ERRORS[parsed.kind] : null;
  const error = validation ?? writeError;
  const helper =
    error ?? (last ? `Last: ${formatKg(last.value, units)} ${unit}, ${relativeDay(last.date, today)}` : `Weight in ${unit}`);

  const change = (t: string) => {
    if (busy.current) return;
    setText(t);
    setWriteError(null);
  };

  const pick = (v: Choice) => {
    if (busy.current) return;
    if (v === 'other') setPicking(true);
    else setChoice(v);
  };

  const picked = (d: Date) => {
    setPicking(false);
    // The Compose picker reports the chosen day at UTC midnight.
    const iso = d.toISOString().slice(0, 10);
    if (iso === today) setChoice('today');
    else if (iso === yesterday) setChoice('yesterday');
    else {
      setOtherDate(iso);
      setChoice('other');
    }
  };

  const save = async () => {
    if (busy.current) return;
    if (parsed.kind !== 'ok') {
      setSubmitted(true);
      return;
    }
    const outcome = saveOutcome({
      mode,
      editingDate: editing?.date ?? null,
      date,
      kg: parsed.kg,
      today,
      existingDates: new Set(entries.map((e) => e.date)),
      units,
    });
    busy.current = true;
    setWriting(true);
    setWriteError(null);
    try {
      if (outcome.op === 'move' && editing) await moveMeasurement(db, 'weight', editing.date, date, parsed.kg);
      else await upsertMeasurement(db, 'weight', date, parsed.kg);
    } catch {
      setWriteError(ERRORS.save);
      return;
    } finally {
      busy.current = false;
      setWriting(false);
    }
    onSaved(outcome, parsed.kg, date);
  };

  const remove = async () => {
    if (busy.current || !editing) return;
    busy.current = true;
    setWriting(true);
    try {
      await deleteMeasurement(db, editing.id);
    } catch {
      setConfirming(false);
      setWriteError(ERRORS.delete);
      return;
    } finally {
      busy.current = false;
      setWriting(false);
    }
    setConfirming(false);
    onDeleted(editing);
  };

  const canSave = parsed.kind !== 'empty';

  const body = (
    <View className="pt-6">
      <NumericInput
        value={text}
        onChangeText={change}
        placeholder={last ? formatKg(last.value, units) : '0.0'}
        unit={unit}
        accessibilityLabel={`Weight in ${weightUnitSpoken(units)}`}
        hint={helper}
        invalid={error !== null}
        autoFocus
        onSubmitEditing={() => canSave && save()}
      />
      <View className="mt-2">
        <HelperLine text={helper} error={error !== null} />
      </View>
      <View className="mt-6">
        <ChoiceGroup
          variant="hug"
          label="Date"
          value={choice}
          onChange={pick}
          items={[
            { value: 'today', label: 'Today' },
            { value: 'yesterday', label: 'Yesterday' },
            {
              value: 'other',
              icon: 'calendar',
              label: otherDate ? formatDayShort(otherDate) : 'Other date',
              a11yLabel: otherDate ? `Other date, ${formatDaySpoken(otherDate)}` : 'Other date',
            },
          ]}
        />
      </View>
      <View className={conflict ? 'mt-3' : undefined}>
        <InlineNotice
          text={
            conflict
              ? `You already logged ${formatKg(conflict.value, units)} ${unit} for this day. Saving replaces it.`
              : null
          }
        />
      </View>
    </View>
  );

  const footer = (
    <View className="mt-6 gap-y-2">
      <Button variant="filled" wide label="Save" onPress={save} disabled={!canSave} busy={writing && !confirming} />
      {editing && (
        <View className="flex-row justify-center">
          <Button
            variant="text-danger"
            label="Delete entry"
            accessibilityLabel="Delete this weight entry"
            onPress={() => setConfirming(true)}
            disabled={writing}
          />
        </View>
      )}
    </View>
  );

  return (
    <>
      {frame(body, footer, writing)}
      {editing && (
        <Dialog
          open={confirming}
          title="Delete this entry?"
          body={`Weight ${formatKg(editing.value, units)} ${unit} for ${relativeDay(editing.date, today)} will be removed. This can't be undone.`}
          confirmLabel="Delete"
          cancelLabel="Cancel"
          onConfirm={remove}
          onCancel={() => setConfirming(false)}
          destructive
          busy={writing}
        />
      )}
      {picking && (
        <Host matchContents>
          <DatePickerDialog
            initialDate={date}
            selectableDates={{ end: new Date(`${today}T00:00:00Z`) }}
            color={c.accent}
            onDateSelected={picked}
            onDismissRequest={() => setPicking(false)}
          />
        </Host>
      )}
    </>
  );
}
