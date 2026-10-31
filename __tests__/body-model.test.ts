import {
  dateObject,
  historyDates,
  isDirty,
  isEmptyRecord,
  localDate,
  recordDraft,
  formatSteps,
  parseSteps,
  shiftDate,
  validDate,
  validateDraft,
} from '@/features/body/model';
import type { BodyDraft, BodyRecord } from '@/features/body/types';

const date = '2026-10-31';
const blank: BodyDraft = { weight: '', waist: '', steps: '' };
const parse = (draft: BodyDraft, original: BodyRecord | null = null) =>
  validateDraft(date, draft, original, 'metric', date);

describe('body measurements', () => {
  it.each([
    [
      { ...blank, weight: '80.25' },
      { weightKg: 80.25, waistCm: null, steps: null },
    ],
    [
      { ...blank, waist: '90,5' },
      { weightKg: null, waistCm: 90.5, steps: null },
    ],
    [
      { ...blank, steps: '0' },
      { weightKg: null, waistCm: null, steps: 0 },
    ],
    [
      { weight: '80', waist: '90', steps: '8000' },
      { weightKg: 80, waistCm: 90, steps: 8000 },
    ],
  ])('accepts optional fields: %j', (draft, expected) => {
    const result = parse(draft);
    expect(result.errors).toEqual({});
    expect(result.record).toEqual({ date, ...expected });
  });

  it.each(['-2', '0', '1.234', '1,2.3', 'NaN', 'Infinity', '1e2', '1 000'])(
    'rejects invalid measurements %s',
    (text) => {
      expect(
        parse({ ...blank, weight: text, waist: text }).errors,
      ).toHaveProperty('weight');
      expect(
        parse({ ...blank, weight: text, waist: text }).errors,
      ).toHaveProperty('waist');
    },
  );

  it.each([
    '-1',
    '100.5',
    '1.0001',
    '1e3',
    '9007199254740992',
    '9007199254741k',
  ])('rejects invalid steps %s', (steps) => {
    expect(parse({ ...blank, steps }).errors.steps).toBeDefined();
  });

  it('keeps full canonical precision when adding steps in another unit', () => {
    const original = {
      date,
      weightKg: 80.123456,
      waistCm: 90.123456,
      steps: null,
    };
    let current: BodyRecord = original;
    for (let index = 0; index < 20; index++) {
      const unit = index % 2 === 0 ? 'imperial' : 'metric';
      const draft = { ...recordDraft(current, unit), steps: String(index) };
      current = validateDraft(date, draft, current, unit, date).record;
    }
    expect(current.weightKg).toBe(original.weightKg);
    expect(current.waistCm).toBe(original.waistCm);
  });

  it('converts imperial entries and clears individual measurements', () => {
    const converted = validateDraft(
      date,
      { weight: '200', waist: '40', steps: '' },
      null,
      'imperial',
      date,
    ).record;
    expect(converted.weightKg).toBeCloseTo(90.718474);
    expect(converted.waistCm).toBe(101.6);
    const result = validateDraft(
      date,
      { ...recordDraft(converted, 'metric'), weight: '' },
      converted,
      'metric',
      date,
    );
    expect(result.record).toEqual({ ...converted, weightKg: null });
    expect(isEmptyRecord(result.record)).toBe(false);
    expect(isEmptyRecord(parse(blank).record)).toBe(true);
  });

  it('detects edits and rejects future dates', () => {
    expect(isDirty(blank, null, 'metric')).toBe(false);
    expect(isDirty({ ...blank, steps: '0' }, null, 'metric')).toBe(true);
    expect(() =>
      validateDraft('2026-11-01', blank, null, 'metric', date),
    ).toThrow();
  });
});

describe('step shorthand', () => {
  it.each([
    ['2', 2000, '2k'],
    ['20', 20000, '20k'],
    ['800', 800, '0.8k'],
    ['1000', 1000, '1k'],
    ['0.8', 800, '0.8k'],
    ['0,8', 800, '0.8k'],
    ['.8', 800, '0.8k'],
    ['1.001', 1001, '1.001k'],
    ['99', 99000, '99k'],
    ['100', 100, '0.1k'],
    ['100k', 100000, '100k'],
    ['20K', 20000, '20k'],
    ['0.02k', 20, '0.02k'],
    ['0', 0, '0k'],
  ])('saves %s as %i steps and displays %s', (input, total, display) => {
    const result = parse({ ...blank, steps: input });
    expect(result.errors).toEqual({});
    expect(result.record.steps).toBe(total);
    expect(formatSteps(total)).toBe(display);
  });

  it.each([
    0,
    1,
    20,
    99,
    100,
    800,
    1000,
    20000,
    99999,
    100000,
    Number.MAX_SAFE_INTEGER,
  ])(
    'preserves an existing total of %i when editing another measurement',
    (steps) => {
      const original: BodyRecord = {
        date,
        weightKg: null,
        waistCm: null,
        steps,
      };
      const draft = recordDraft(original, 'metric');
      expect(isDirty(draft, original, 'metric')).toBe(false);
      expect(parseSteps(draft.steps)).toBe(steps);
      const result = parse({ ...draft, weight: '80' }, original);
      expect(result.errors).toEqual({});
      expect(result.record.steps).toBe(steps);
    },
  );

  it('keeps a blank field empty and rejects malformed shorthand', () => {
    expect(parseSteps('  ')).toBeNull();
    for (const input of ['k', 'NaN', 'Infinity', '1,2.3', '-2', '2kk']) {
      expect(parseSteps(input)).toBeUndefined();
    }
  });
});

describe('calendar history', () => {
  it('includes empty dates, leap days, and year boundaries', () => {
    expect(historyDates('2024-03-01', '2024-02-28', 30)).toEqual([
      '2024-03-01',
      '2024-02-29',
      '2024-02-28',
    ]);
    expect(shiftDate('2026-01-01', -1)).toBe('2025-12-31');
    expect(validDate('2025-02-29')).toBe(false);
    expect(validDate('2024-02-29')).toBe(true);
  });

  it('limits long histories and does not fabricate an empty history', () => {
    expect(historyDates(date, '2000-01-01', 30)).toHaveLength(30);
    expect(historyDates(date, null, 30)).toEqual([]);
    expect(localDate(dateObject(date))).toBe(date);
  });
});
