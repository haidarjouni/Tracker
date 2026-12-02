import { describe, expect, test } from '@jest/globals';
import { saveOutcome } from '../saveOutcome';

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
        kg: 82.4,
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
        kg: 82.4,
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
        kg: 82.4,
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
      kg: 82.4,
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
        kg: 82.4,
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
        kg: 82.4,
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
        kg: 82.4,
        today: TODAY,
        existingDates: none,
        locale: LOCALE,
      }).op,
    ).toBe('upsert');
  });
});

describe('saveOutcome imperial', () => {
  const base = { mode: 'new' as const, editingDate: null, kg: 80, today: TODAY, existingDates: none, locale: LOCALE };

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
