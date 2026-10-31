import type { BodyDraft, BodyErrors, BodyRecord, UnitSystem } from './types';

export function localDate(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function dateObject(date: string): Date {
  const [year, month, day] = date.split('-').map(Number);
  // Noon avoids daylight-saving transitions at midnight.
  const result = new Date(0);
  result.setFullYear(year, month - 1, day);
  result.setHours(12, 0, 0, 0);
  return result;
}

export function shiftDate(date: string, days: number): string {
  const result = dateObject(date);
  result.setDate(result.getDate() + days);
  return localDate(result);
}

export function validDate(date: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(date) && localDate(dateObject(date)) === date
  );
}

export function dateLabel(date: string, today: string): string {
  if (date === today) return 'Today';
  if (date === shiftDate(today, -1)) return 'Yesterday';
  return dateObject(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function displayMeasurement(
  value: number | null,
  unit: UnitSystem,
  kind: 'weight' | 'waist',
): string {
  if (value === null) return '';
  const converted =
    unit === 'metric' ? value : value / (kind === 'weight' ? 0.45359237 : 2.54);
  return String(Number(converted.toFixed(2)));
}

export function recordDraft(
  record: BodyRecord | null,
  unit: UnitSystem,
): BodyDraft {
  return {
    weight: displayMeasurement(record?.weightKg ?? null, unit, 'weight'),
    waist: displayMeasurement(record?.waistCm ?? null, unit, 'waist'),
    steps:
      record?.steps == null
        ? ''
        : record.steps < 100_000
          ? stepsInThousands(record.steps)
          : String(record.steps),
  };
}

function stepsInThousands(steps: number): string {
  const whole = Math.floor(steps / 1000);
  const fraction = String(steps % 1000)
    .padStart(3, '0')
    .replace(/0+$/, '');
  return fraction ? `${whole}.${fraction}` : String(whole);
}

export function formatSteps(steps: number): string {
  return `${stepsInThousands(steps)}k`;
}

/** Short entries mean thousands; 100 and above are literal steps unless suffixed k. */
export function parseSteps(input: string): number | null | undefined {
  const text = input.trim().toLowerCase().replace(',', '.');
  if (!text) return null;
  if (!/^(?:\d+(?:\.\d{0,3})?|\.\d{1,3})k?$/.test(text)) return undefined;
  const numberText = text.replace(/k$/, '');
  const value = Number(numberText);
  const [whole = '0', fraction = ''] = numberText.split('.');
  const steps =
    text.endsWith('k') || value < 100
      ? Number(`${whole || '0'}${fraction.padEnd(3, '0')}`)
      : value;
  return Number.isSafeInteger(steps) && steps >= 0 ? steps : undefined;
}

export function isDirty(
  draft: BodyDraft,
  record: BodyRecord | null,
  unit: UnitSystem,
): boolean {
  const original = recordDraft(record, unit);
  return (Object.keys(draft) as (keyof BodyDraft)[]).some(
    (key) => draft[key] !== original[key],
  );
}

export function isEmptyRecord(record: BodyRecord): boolean {
  return (
    record.weightKg === null && record.waistCm === null && record.steps === null
  );
}

export function validateDraft(
  date: string,
  draft: BodyDraft,
  original: BodyRecord | null,
  unit: UnitSystem,
  today = localDate(),
): { record: BodyRecord; errors: BodyErrors } {
  const errors: BodyErrors = {};
  const baseline = recordDraft(original, unit);
  function measurement(
    key: 'weight' | 'waist',
    previous: number | null,
  ): number | null {
    // Preserve full stored precision when only another metric was edited.
    if (draft[key] === baseline[key]) return previous;
    const text = draft[key].trim();
    if (!text) return null;
    const value = Number(text.replace(',', '.'));
    if (
      !/^(?:\d+(?:[.,]\d{0,2})?|[.,]\d{1,2})$/.test(text) ||
      !Number.isFinite(value) ||
      value <= 0 ||
      value > Number.MAX_SAFE_INTEGER
    ) {
      errors[key] = 'Enter a positive number with up to 2 decimal places.';
      return null;
    }
    return unit === 'metric'
      ? value
      : value * (key === 'weight' ? 0.45359237 : 2.54);
  }
  const weightKg = measurement('weight', original?.weightKg ?? null);
  const waistCm = measurement('waist', original?.waistCm ?? null);
  const steps = parseSteps(draft.steps);
  if (steps === undefined)
    errors.steps = 'Use up to 3 decimals for thousands, or a whole step count.';
  if (!validDate(date) || date > today)
    throw new Error('Choose today or a past date.');
  return { record: { date, weightKg, waistCm, steps: steps ?? null }, errors };
}

export function historyDates(
  today: string,
  earliest: string | null,
  count: number,
): string[] {
  if (!earliest) return [];
  const dates: string[] = [];
  for (
    let date = today;
    date >= earliest && dates.length < count;
    date = shiftDate(date, -1)
  ) {
    dates.push(date);
  }
  return dates;
}
