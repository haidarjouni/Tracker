import { relativeDay } from './dates';
import type { MetricType } from '@/db/measurements';
import { formatValue, spokenValue, unitOf, type Units } from './units';

const LABEL: Record<MetricType, string> = { weight: 'Weight', waist: 'Waist', steps: 'Steps' };

export type SaveInput = {
  mode: 'new' | 'edit';
  editingDate: string | null;
  date: string;
  type: MetricType;
  value: number;
  today: string;
  existingDates: Set<string>;
  locale?: string;
  units?: Units;
};

export type SaveOutcome = {
  op: 'upsert' | 'move';
  snackbar: string | null;
  announcement: string | null;
};

// Today is announced for screen readers; past days get a snackbar with the short day.
export function saveOutcome(input: SaveInput): SaveOutcome {
  const { mode, editingDate, date, type, value, today, existingDates, locale, units = 'metric' } = input;
  const op = mode === 'edit' && editingDate !== null && date !== editingDate ? 'move' : 'upsert';
  // New past-day saves always read "saved"; existingDates only matters for today.
  const updated = mode === 'edit' || (date === today && existingDates.has(date));
  const verb = updated ? 'updated' : 'saved';
  if (date === today) {
    return { op, snackbar: null, announcement: `${LABEL[type]} ${verb}: ${spokenValue(type, value, units)} for today.` };
  }
  // Steps carry no unit word in the snackbar.
  const shown = type === 'steps' ? formatValue(type, value) : `${formatValue(type, value, units)} ${unitOf(type, units)}`;
  return {
    op,
    snackbar: `${LABEL[type]} ${verb}: ${shown} for ${relativeDay(date, today, locale)}`,
    announcement: null,
  };
}
