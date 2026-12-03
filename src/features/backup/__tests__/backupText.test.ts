import { describe, expect, test } from '@jest/globals';
import {
  countParts,
  countsText,
  groupDigits,
  importDialogBody,
  importDoneText,
  importErrorBody,
} from '../backupText';

const L = 'en-GB';
const counts = (weight: number, waist: number, steps: number) => ({ weight, waist, steps });
// Local noon, so the calendar day is the same in any test time zone.
const at = (iso: string) => new Date(`${iso}T12:00:00`).toISOString();

describe('groupDigits', () => {
  test('adds a comma every three digits', () => {
    expect(groupDigits(0)).toBe('0');
    expect(groupDigits(999)).toBe('999');
    expect(groupDigits(3650)).toBe('3,650');
    expect(groupDigits(1234567)).toBe('1,234,567');
  });
});

describe('countsText', () => {
  test('all three types, fixed order, "and" before the last', () => {
    expect(countsText(counts(365, 52, 340))).toBe('365 weigh-ins, 52 waist and 340 step days');
  });

  test('zero types are left out', () => {
    expect(countsText(counts(365, 0, 340))).toBe('365 weigh-ins and 340 step days');
    expect(countsText(counts(0, 0, 12))).toBe('12 step days');
  });

  test('singulars and grouping', () => {
    expect(countsText(counts(1, 1, 1))).toBe('1 weigh-in, 1 waist and 1 step day');
    expect(countsText(counts(3650, 0, 0))).toBe('3,650 weigh-ins');
  });

  test('spoken variant says waist measurements', () => {
    expect(countsText(counts(365, 52, 340), true)).toBe('365 weigh-ins, 52 waist measurements and 340 step days');
    expect(countsText(counts(0, 1, 0), true)).toBe('1 waist measurement');
  });

  test('no entries gives an empty string', () => {
    expect(countsText(counts(0, 0, 0))).toBe('');
  });
});

describe('countParts', () => {
  test('number and word per non-zero type', () => {
    expect(countParts(counts(365, 0, 1))).toEqual([
      { type: 'weight', n: 365, word: 'weigh-ins', spoken: 'weigh-ins' },
      { type: 'steps', n: 1, word: 'step day', spoken: 'step day' },
    ]);
  });
});

describe('importDialogBody', () => {
  const today = '2026-12-03';

  test('older file in another year, several replaced', () => {
    expect(
      importDialogBody({ exportedAt: at('2025-11-25'), counts: counts(365, 52, 340), replaced: 12 }, today, L),
    ).toBe(
      'Backup from Tue 25 Nov 2025: 365 weigh-ins, 52 waist and 340 step days.\n\n' +
        "12 of your entries will be replaced by the file's values. Your other entries stay.\n\n" +
        'Your theme, units and goal will be replaced too.',
    );
  });

  test('this year: no year; one replaced uses the singular', () => {
    expect(importDialogBody({ exportedAt: at('2026-11-24'), counts: counts(2, 0, 0), replaced: 1 }, today, L)).toBe(
      'Backup from Tue 24 Nov: 2 weigh-ins.\n\n' +
        "1 of your entries will be replaced by the file's value. Your other entries stay.\n\n" +
        'Your theme, units and goal will be replaced too.',
    );
  });

  test('today and yesterday; nothing replaced', () => {
    const body = importDialogBody({ exportedAt: at('2026-12-03'), counts: counts(0, 3, 0), replaced: 0 }, today, L);
    expect(body).toBe(
      'Backup from today: 3 waist.\n\n' +
        "None of your entries will be replaced. The file's entries are added.\n\n" +
        'Your theme, units and goal will be replaced too.',
    );
    expect(
      importDialogBody({ exportedAt: at('2026-12-02'), counts: counts(1, 0, 0), replaced: 0 }, today, L),
    ).toMatch(/^Backup from yesterday: 1 weigh-in\./);
  });

  test('no entries: settings only, no replaced paragraph', () => {
    expect(importDialogBody({ exportedAt: at('2026-12-03'), counts: counts(0, 0, 0), replaced: 0 }, today, L)).toBe(
      'Backup from today: settings only, no entries.\n\nYour theme, units and goal will be replaced too.',
    );
  });
});

describe('importDoneText', () => {
  test('counts, spoken variant and settings only', () => {
    expect(importDoneText(counts(365, 52, 340))).toBe('Backup imported: 365 weigh-ins, 52 waist and 340 step days.');
    expect(importDoneText(counts(365, 52, 340), true)).toBe(
      'Backup imported: 365 weigh-ins, 52 waist measurements and 340 step days.',
    );
    expect(importDoneText(counts(0, 0, 0))).toBe('Backup imported: settings only.');
  });
});

describe('importErrorBody', () => {
  test('one body per reason; not-backup names the example file', () => {
    expect(importErrorBody('too-big', 'x')).toBe("It's too big to be a Tracker backup. Nothing was changed.");
    expect(importErrorBody('not-backup', 'tracker-backup-2026-12-03.json')).toBe(
      "This isn't a Tracker backup. Backups are named like tracker-backup-2026-12-03.json. Nothing was changed.",
    );
    expect(importErrorBody('read', 'x')).toBe(
      "Tracker couldn't open this file. Try again, or pick another file. Nothing was changed.",
    );
  });
});
