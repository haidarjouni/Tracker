import { describe, expect, test } from '@jest/globals';
import { addDays, formatDaySpoken, formatDayShort, relativeDay, toISODate } from '../dates';

describe('toISODate', () => {
  test('uses the local calendar day', () => {
    expect(toISODate(new Date(2026, 11, 1, 23, 59))).toBe('2026-12-01');
  });
});

describe('addDays', () => {
  test('crosses a month boundary backwards', () => {
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  test('is DST-safe across the autumn clock change', () => {
    expect(addDays('2026-10-25', 1)).toBe('2026-10-26');
  });

  test('crosses a year boundary', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
});

describe('formatDayShort', () => {
  test('en-GB gives weekday, day and short month with single spaces', () => {
    expect(formatDayShort('2026-11-24', 'en-GB')).toBe('Tue 24 Nov');
  });

  test('de-DE keeps the dot after the day', () => {
    expect(formatDayShort('2026-11-24', 'de-DE')).toContain('24.');
  });

  test('ja-JP keeps the 月 and 日 markers', () => {
    const out = formatDayShort('2026-11-24', 'ja-JP');
    expect(out).toContain('月');
    expect(out).toContain('日');
  });
});

describe('relativeDay', () => {
  test('same day is today', () => {
    expect(relativeDay('2026-12-01', '2026-12-01')).toBe('today');
  });

  test('previous day is yesterday', () => {
    expect(relativeDay('2026-11-30', '2026-12-01')).toBe('yesterday');
  });

  test('older days use the short format', () => {
    expect(relativeDay('2026-11-28', '2026-12-01', 'en-GB')).toBe('Sat 28 Nov');
  });
});

describe('formatDaySpoken', () => {
  test('en-GB gives full weekday and month names', () => {
    expect(formatDaySpoken('2026-11-24', 'en-GB')).toBe('Tuesday 24 November');
  });
});
