import { describe, expect, test } from '@jest/globals';
import type { Entry } from '../stats';
import { waistAfterSave, waistChangeEffect } from '../waistSave';

const TODAY = '2026-12-01';
const rows: Entry[] = [
  { date: '2026-11-20', value: 92 },
  { date: '2026-11-28', value: 91 },
];

describe('waistAfterSave', () => {
  test('adds, replaces and moves, date ASC', () => {
    expect(waistAfterSave(rows, { date: '2026-11-10', value: 93 })).toEqual([{ date: '2026-11-10', value: 93 }, ...rows]);
    expect(waistAfterSave(rows, { date: '2026-11-28', value: 90 })).toEqual([rows[0], { date: '2026-11-28', value: 90 }]);
    expect(waistAfterSave(rows, { date: '2026-11-01', value: 91 }, '2026-11-28')).toEqual([{ date: '2026-11-01', value: 91 }, rows[0]]);
  });
});

describe('waistChangeEffect', () => {
  const effect = (row: Entry, movedFrom?: string) => waistChangeEffect(rows, waistAfterSave(rows, row, movedFrom), TODAY);

  test('backdated older entry does not land', () => {
    expect(effect({ date: '2026-11-10', value: 93 }).land).toBe(false);
  });
  test('same-date value change lands', () => {
    expect(effect({ date: '2026-11-28', value: 90 }).land).toBe(true);
  });
  test('a move that exposes an older latest does not land', () => {
    expect(effect({ date: '2026-11-01', value: 91 }, '2026-11-28').land).toBe(false);
  });
  test('a move that stays the latest lands', () => {
    expect(effect({ date: '2026-11-30', value: 91 }, '2026-11-28').land).toBe(true);
  });
  test('first entry lands and removes the never prompt', () => {
    expect(waistChangeEffect([], [{ date: TODAY, value: 91 }], TODAY)).toEqual({ land: true, promptChanged: true });
  });
  test('prompt changes', () => {
    // latest 3 days old: no prompt; exposing the 11 days old entry makes it due
    expect(effect({ date: '2026-11-01', value: 91 }, '2026-11-28').promptChanged).toBe(true);
    // still not due
    expect(effect({ date: '2026-11-28', value: 90 }).promptChanged).toBe(false);
    // delete the only entry: never prompt appears
    expect(waistChangeEffect([rows[1]], [], TODAY).promptChanged).toBe(true);
    // due prompt text changes when a backdated entry is newer but still due
    const old: Entry[] = [{ date: '2026-11-10', value: 92 }];
    expect(waistChangeEffect(old, waistAfterSave(old, { date: '2026-11-20', value: 91 }), TODAY)).toEqual({ land: true, promptChanged: true });
  });
  test('removing a row never lands', () => {
    expect(waistChangeEffect(rows, [rows[0]], TODAY).land).toBe(false);
  });
});
