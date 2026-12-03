import { describe, expect, test } from '@jest/globals';
import { deleteOutcome, saveOutcome } from '../saveOutcome';

const TODAY = '2026-12-01';
const LOCALE = 'en-GB';
const none = new Set<string>();
const logged = new Set([TODAY]);

describe('saveOutcome', () => {
  test('new, today, not logged yet: saved, spoken announcement, no snackbar', () => {
    expect(
      saveOutcome({
        mode: 'new',
        editingDate: null,
        date: TODAY,
        type: 'weight',
        value: 82.4,
        today: TODAY,
        existingDates: none,
        locale: LOCALE,
      }),
    ).toEqual({
      op: 'upsert',
      snackbar: null,
      announcement: 'Weight saved: 82.4 kilograms for today.',
    });
  });

  test('new, today, already logged: updated', () => {
    expect(
      saveOutcome({
        mode: 'new',
        editingDate: null,
        date: TODAY,
        type: 'weight',
        value: 82.4,
        today: TODAY,
        existingDates: logged,
        locale: LOCALE,
      }),
    ).toEqual({
      op: 'upsert',
      snackbar: null,
      announcement: 'Weight updated: 82.4 kilograms for today.',
    });
  });

  test('edit, today, same day: updated, no snackbar', () => {
    expect(
      saveOutcome({
        mode: 'edit',
        editingDate: TODAY,
        date: TODAY,
        type: 'weight',
        value: 82.4,
        today: TODAY,
        existingDates: logged,
        locale: LOCALE,
      }),
    ).toEqual({
      op: 'upsert',
      snackbar: null,
      announcement: 'Weight updated: 82.4 kilograms for today.',
    });
  });

  test('new, yesterday: snackbar with relative day, saved even if logged', () => {
    const input = {
      mode: 'new' as const,
      editingDate: null,
      date: '2026-11-30',
      type: 'weight' as const,
      value: 82.4,
      today: TODAY,
      locale: LOCALE,
    };
    expect(saveOutcome({ ...input, existingDates: none })).toEqual({
      op: 'upsert',
      snackbar: 'Weight saved: 82.4 kg for yesterday',
      announcement: null,
    });
    expect(saveOutcome({ ...input, existingDates: new Set(['2026-11-30']) })).toEqual({
      op: 'upsert',
      snackbar: 'Weight saved: 82.4 kg for yesterday',
      announcement: null,
    });
  });

  test('new, older day: snackbar with short day', () => {
    expect(
      saveOutcome({
        mode: 'new',
        editingDate: null,
        date: '2026-11-29',
        type: 'weight',
        value: 82.4,
        today: TODAY,
        existingDates: none,
        locale: LOCALE,
      }),
    ).toEqual({
      op: 'upsert',
      snackbar: 'Weight saved: 82.4 kg for Sun 29 Nov',
      announcement: null,
    });
  });

  test('edit, moved to older day: move, updated snackbar', () => {
    expect(
      saveOutcome({
        mode: 'edit',
        editingDate: TODAY,
        date: '2026-11-29',
        type: 'weight',
        value: 82.4,
        today: TODAY,
        existingDates: none,
        locale: LOCALE,
      }),
    ).toEqual({
      op: 'move',
      snackbar: 'Weight updated: 82.4 kg for Sun 29 Nov',
      announcement: null,
    });
  });

  test('edit without an editing date is never a move', () => {
    expect(
      saveOutcome({
        mode: 'edit',
        editingDate: null,
        date: TODAY,
        type: 'weight',
        value: 82.4,
        today: TODAY,
        existingDates: none,
        locale: LOCALE,
      }).op,
    ).toBe('upsert');
  });
});

describe('saveOutcome imperial', () => {
  const base = { mode: 'new' as const, editingDate: null, type: 'weight' as const, value: 80, today: TODAY, existingDates: none, locale: LOCALE };

  test('today announcement in pounds', () => {
    expect(saveOutcome({ ...base, date: TODAY, units: 'imperial' }).announcement).toBe(
      'Weight saved: 176.4 pounds for today.',
    );
  });

  test('past-day snackbar in lb', () => {
    expect(saveOutcome({ ...base, date: '2026-11-30', units: 'imperial' }).snackbar).toBe(
      'Weight saved: 176.4 lb for yesterday',
    );
  });
});

describe('saveOutcome per metric', () => {
  const base = { mode: 'new' as const, editingDate: null, today: TODAY, existingDates: none, locale: LOCALE };

  test('waist: centimetres', () => {
    expect(saveOutcome({ ...base, type: 'waist', value: 91, date: TODAY }).announcement).toBe(
      'Waist saved: 91.0 centimetres for today.',
    );
    expect(saveOutcome({ ...base, type: 'waist', value: 91, date: '2026-11-30' }).snackbar).toBe(
      'Waist saved: 91.0 cm for yesterday',
    );
  });

  test('waist: inches', () => {
    expect(saveOutcome({ ...base, type: 'waist', value: 91.44, date: TODAY, units: 'imperial' }).announcement).toBe(
      'Waist saved: 36.0 inches for today.',
    );
    expect(saveOutcome({ ...base, type: 'waist', value: 91.44, date: '2026-11-30', units: 'imperial' }).snackbar).toBe(
      'Waist saved: 36.0 in for yesterday',
    );
  });

  test('steps: thousands separator, no unit word in the snackbar, units ignored', () => {
    expect(saveOutcome({ ...base, type: 'steps', value: 6240, date: TODAY }).announcement).toBe(
      'Steps saved: 6,240 steps for today.',
    );
    expect(saveOutcome({ ...base, type: 'steps', value: 6240, date: '2026-11-30', units: 'imperial' }).snackbar).toBe(
      'Steps saved: 6,240 for yesterday',
    );
  });

  test('updated replaces saved for edits and logged days', () => {
    expect(
      saveOutcome({ ...base, mode: 'edit', editingDate: '2026-11-29', type: 'steps', value: 500, date: '2026-11-29' })
        .snackbar,
    ).toBe('Steps updated: 500 for Sun 29 Nov');
    expect(
      saveOutcome({ ...base, existingDates: logged, type: 'waist', value: 91, date: TODAY }).announcement,
    ).toBe('Waist updated: 91.0 centimetres for today.');
  });
});

describe('deleteOutcome', () => {
  const TODAY_D = '2026-12-02';

  test('weight: value with unit and short day, spoken adds the undo hint', () => {
    expect(deleteOutcome({ type: 'weight', date: '2026-11-30', value: 82.4 }, 'metric', TODAY_D, LOCALE)).toEqual({
      snackbar: 'Weight deleted: 82.4 kg for Mon 30 Nov',
      spoken: 'Weight deleted: 82.4 kg for Mon 30 Nov. Undo available.',
    });
  });

  test('waist: centimetres', () => {
    expect(deleteOutcome({ type: 'waist', date: '2026-11-23', value: 91 }, 'metric', TODAY_D, LOCALE).snackbar).toBe(
      'Waist deleted: 91.0 cm for Mon 23 Nov',
    );
  });

  test('steps: thousands separator, no unit word, yesterday and today words', () => {
    expect(deleteOutcome({ type: 'steps', date: '2026-12-01', value: 6240 }, 'metric', TODAY_D, LOCALE).snackbar).toBe(
      'Steps deleted: 6,240 for yesterday',
    );
    expect(deleteOutcome({ type: 'steps', date: TODAY_D, value: 6240 }, 'metric', TODAY_D, LOCALE).snackbar).toBe(
      'Steps deleted: 6,240 for today',
    );
  });

  test('weight in pounds', () => {
    expect(deleteOutcome({ type: 'weight', date: '2026-11-30', value: 82.4 }, 'imperial', TODAY_D, LOCALE).snackbar).toBe(
      'Weight deleted: 181.7 lb for Mon 30 Nov',
    );
  });
});
