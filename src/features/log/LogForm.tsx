import { DatePickerDialog, Host } from '@expo/ui/jetpack-compose';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useRef, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { useScheme } from '@/hooks/useScheme';
import { Button } from '@/components/Button';
import { ChoiceGroup } from '@/components/ChoiceGroup';
import { Dialog } from '@/components/Dialog';
import { HelperLine } from '@/components/HelperLine';
import { InlineNotice } from '@/components/InlineNotice';
import { NumericInput } from '@/components/NumericInput';
import { RangeTabs } from '@/components/RangeTabs';
import {
  deleteMeasurement,
  moveMeasurement,
  upsertMeasurement,
  type Measurement,
  type MetricType,
} from '@/db/measurements';
import { addDays, formatDayShort, formatDaySpoken, relativeDay } from '@/lib/dates';
import { saveOutcome, type SaveOutcome } from '@/lib/saveOutcome';
import {
  formatValue,
  inputText,
  parseValue,
  resolveEditedValue,
  unitOf,
  unitSpoken,
  valueBounds,
  type Units,
} from '@/lib/units';
import { colors } from '@/theme/tokens';

type Choice = 'today' | 'yesterday' | 'other';

export type LogFormProps = {
  mode: 'new' | 'edit';
  // New: the initially selected type. Edit: the entry's type, fixed.
  type: MetricType;
  // Edit: the entry's date (any day).
  editDate?: string;
  today: string;
  entries: Record<MetricType, Measurement[]>;
  db: SQLiteDatabase;
  onSaved: (outcome: SaveOutcome, row: { type: MetricType; date: string; value: number }) => void;
  onDeleted: (row: Measurement) => void;
  units?: Units;
  // LogSheet places the body in the sheet's scroll area and the footer in its pinned slot.
  frame?: (body: ReactNode, footer: ReactNode, writing: boolean) => ReactNode;
};

const LABEL: Record<MetricType, string> = { weight: 'Weight', waist: 'Waist', steps: 'Steps' };
const EXAMPLE: Record<MetricType, number> = { weight: 82.4, waist: 91.5, steps: 8000 };
const TABS = (['weight', 'waist', 'steps'] as const).map((value) => ({ value, label: LABEL[value] }));

const errors = (type: MetricType, units: Units) => {
  const { min, max } = valueBounds(type, units);
  return {
    range:
      type === 'steps'
        ? `Enter steps between ${min} and ${formatValue('steps', max)}.`
        : `Enter a ${type} between ${min} and ${max} ${unitOf(type, units)}.`,
    nan: `Enter ${type === 'steps' ? 'a whole number' : 'a number'}, like ${inputText(type, EXAMPLE[type], units)}.`,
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

export function LogForm({
  mode,
  type: typeProp,
  editDate,
  today: todayProp,
  entries: entriesProp,
  db,
  onSaved,
  onDeleted,
  units = 'metric',
  frame = plain,
}: LogFormProps) {
  const c = colors[useScheme()];
  // One sheet visit works on the data it opened with: a reload behind the closing sheet changes nothing here.
  const [{ today, all, editing }] = useState(() => ({
    today: todayProp,
    all: entriesProp,
    editing: mode === 'edit' ? (entriesProp[typeProp].find((e) => e.date === editDate) ?? null) : null,
  }));
  const [type, setType] = useState(typeProp);
  const entries = all[type];
  const last = entries.filter((e) => e !== editing).at(-1);

  const unit = unitOf(type, units);
  const ERRORS = errors(type, units);
  const yesterday = addDays(today, -1);
  const [text, setText] = useState(editing ? inputText(type, editing.value, units) : '');
  // The edit date picks the chip even if its entry is missing, so a save never lands on today by accident.
  const start = mode === 'edit' && editDate ? editDate : today;
  const [choice, setChoice] = useState<Choice>(start === today ? 'today' : start === yesterday ? 'yesterday' : 'other');
  const [otherDate, setOtherDate] = useState<string | null>(start !== today && start !== yesterday ? start : null);
  const [picking, setPicking] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [writeError, setWriteError] = useState<string | null>(null);
  const [writing, setWriting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const busy = useRef(false); // guards a second press landing before the re-render

  const date = choice === 'today' ? today : choice === 'yesterday' ? yesterday : (otherDate ?? today);
  // An untouched edit keeps the stored value, so an imperial round trip never drifts it.
  const parsed = editing ? resolveEditedValue(type, text, editing.value, units) : parseValue(type, text, units);
  const conflict = entries.find((e) => e.date === date && e !== editing);

  const validation = submitted && (parsed.kind === 'range' || parsed.kind === 'nan') ? ERRORS[parsed.kind] : null;
  const error = validation ?? writeError;
  const helper =
    error ??
    (last
      ? `Last: ${formatValue(type, last.value, units)} ${unit}, ${relativeDay(last.date, today)}`
      : type === 'steps'
        ? 'Steps for the day'
        : `${LABEL[type]} in ${type === 'waist' && units === 'imperial' ? 'inches' : unit}`);

  const change = (t: string) => {
    if (busy.current) return;
    setText(t);
    setWriteError(null);
  };

  // Switching type starts the value over; the chosen date stays.
  const switchType = (t: MetricType) => {
    if (busy.current || t === type) return;
    setType(t);
    setText('');
    setSubmitted(false);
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
      type,
      value: parsed.value,
      today,
      existingDates: new Set(entries.map((e) => e.date)),
      units,
    });
    busy.current = true;
    setWriting(true);
    setWriteError(null);
    try {
      if (outcome.op === 'move' && editing) await moveMeasurement(db, type, editing.date, date, parsed.value);
      else await upsertMeasurement(db, type, date, parsed.value);
    } catch {
      setWriteError(ERRORS.save);
      return;
    } finally {
      busy.current = false;
      setWriting(false);
    }
    onSaved(outcome, { type, date, value: parsed.value });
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
    <View className={mode === 'new' ? 'pt-3' : 'pt-6'}>
      {mode === 'new' && (
        <View className="mb-6">
          <RangeTabs items={TABS} value={type} onChange={switchType} accessibilityLabel="Entry type" />
        </View>
      )}
      <NumericInput
        value={text}
        onChangeText={change}
        placeholder={last ? inputText(type, last.value, units) : type === 'steps' ? '0' : '0.0'}
        unit={unit}
        accessibilityLabel={type === 'steps' ? 'Step count' : `${LABEL[type]} in ${unitSpoken(type, units)}`}
        hint={helper}
        invalid={error !== null}
        keyboardType={type === 'steps' ? 'number-pad' : 'decimal-pad'}
        maxLength={type === 'steps' ? 6 : 5}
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
              ? `You already logged ${formatValue(type, conflict.value, units)} ${unit} for this day. Saving replaces it.`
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
            accessibilityLabel={`Delete this ${type} entry`}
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
          // Steps carry no unit word (spec copy table).
          body={`${LABEL[type]} ${formatValue(type, editing.value, units)}${type === 'steps' ? '' : ` ${unit}`} for ${relativeDay(editing.date, today)} will be removed. This can't be undone.`}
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
