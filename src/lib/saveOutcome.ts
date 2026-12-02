import { relativeDay } from './dates';
import { formatKg, spokenKg, weightUnit, type Units } from './units';

export type SaveInput = {
  mode: 'new' | 'edit';
  editingDate: string | null;
  date: string;
  kg: number;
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
  const { mode, editingDate, date, kg, today, existingDates, locale, units = 'metric' } = input;
  const op = mode === 'edit' && editingDate !== null && date !== editingDate ? 'move' : 'upsert';
  // New past-day saves always read "saved"; existingDates only matters for today.
  const updated = mode === 'edit' || (date === today && existingDates.has(date));
  const verb = updated ? 'updated' : 'saved';
  if (date === today) {
    return { op, snackbar: null, announcement: `Weight ${verb}: ${spokenKg(kg, units)} for today.` };
  }
  return {
    op,
    snackbar: `Weight ${verb}: ${formatKg(kg, units)} ${weightUnit(units)} for ${relativeDay(date, today, locale)}`,
    announcement: null,
  };
}
