import { describe, expect, test } from '@jest/globals';
import { eventMotion } from '../dashboardMotion';
import type { Entry } from '../stats';

const TODAY = '2026-12-03';
const e = (date: string, value: number): Entry => ({ date, value });
const steps = [e('2026-11-30', 8000), e('2026-12-01', 9000)];
const withToday = [...steps, e(TODAY, 6240)];
const save = (date: string, value: number, op: 'upsert' | 'move' = 'upsert') => ({ kind: 'save' as const, type: 'steps' as const, date, value, op });

describe('eventMotion', () => {
  test('first save today switches the card and lands', () => {
    expect(eventMotion(steps, TODAY, save(TODAY, 6240))).toEqual({ cardChanged: true, lands: true });
  });

  test('first entry ever, dated today', () => {
    expect(eventMotion([], TODAY, save(TODAY, 6240))).toEqual({ cardChanged: true, lands: true });
  });

  test("changed value of today's entry lands without a card switch", () => {
    expect(eventMotion(withToday, TODAY, save(TODAY, 7000))).toEqual({ cardChanged: false, lands: true });
  });

  test('same value saved again: nothing', () => {
    expect(eventMotion(withToday, TODAY, save(TODAY, 6240))).toEqual({ cardChanged: false, lands: false });
  });

  test('backdate newer than the latest entry lands', () => {
    expect(eventMotion(steps, TODAY, save('2026-12-02', 5000))).toEqual({ cardChanged: false, lands: true });
  });

  test('backdate older than the latest entry does not land', () => {
    expect(eventMotion(steps, TODAY, save('2026-11-29', 5000))).toEqual({ cardChanged: false, lands: false });
  });

  test('backdate on the latest day with a new value lands', () => {
    expect(eventMotion(steps, TODAY, save('2026-12-01', 9500))).toEqual({ cardChanged: false, lands: true });
  });

  test("moving today's entry switches the card and never lands", () => {
    expect(eventMotion(withToday, TODAY, save('2026-11-29', 6240, 'move'))).toEqual({ cardChanged: true, lands: false });
  });

  test('moving an entry onto today switches the card', () => {
    expect(eventMotion(steps, TODAY, save(TODAY, 9000, 'move'))).toEqual({ cardChanged: true, lands: false });
  });

  test("delete of today's latest entry switches the card, no landing", () => {
    expect(eventMotion(withToday, TODAY, { kind: 'delete', type: 'steps', date: TODAY })).toEqual({ cardChanged: true, lands: false });
  });

  test('undo of the latest entry lands again', () => {
    expect(eventMotion(withToday, TODAY, { kind: 'undo', type: 'steps', date: TODAY })).toEqual({ cardChanged: true, lands: true });
  });

  test('undo of an older entry does not land', () => {
    expect(eventMotion(withToday, TODAY, { kind: 'undo', type: 'steps', date: '2026-11-30' })).toEqual({ cardChanged: false, lands: false });
  });

  test('weight events switch the log card and land by the same rule', () => {
    const weight = [e('2026-12-01', 82.6)];
    expect(eventMotion(weight, TODAY, { kind: 'save', type: 'weight', date: TODAY, value: 82.4, op: 'upsert' })).toEqual({ cardChanged: true, lands: true });
    expect(eventMotion([...weight, e(TODAY, 82.4)], TODAY, { kind: 'undo', type: 'weight', date: TODAY })).toEqual({ cardChanged: true, lands: true });
  });

  test('waist has no card on the Dashboard', () => {
    expect(eventMotion([], TODAY, { kind: 'save', type: 'waist', date: TODAY, value: 90, op: 'upsert' })).toEqual({ cardChanged: false, lands: false });
    expect(eventMotion([e(TODAY, 90)], TODAY, { kind: 'delete', type: 'waist', date: TODAY })).toEqual({ cardChanged: false, lands: false });
  });

  describe('weight landing', () => {
    const W = '2026-12-04';
    const weight = [e('2026-12-01', 80), e('2026-12-03', 81)];
    const wsave = (date: string, value: number, op: 'upsert' | 'move' = 'upsert') => ({ kind: 'save' as const, type: 'weight' as const, date, value, op });

    test.each([
      ['save today', wsave(W, 81.2)],
      ['changed value on the latest day', wsave('2026-12-03', 80.5)],
      ['undo of the latest', { kind: 'undo' as const, type: 'weight' as const, date: '2026-12-03' }],
    ])('lands: %s', (_name, event) => {
      expect(eventMotion(weight, W, event).lands).toBe(true);
    });

    test.each([
      ['older backdate', wsave('2026-12-02', 80.5)],
      ['same value', wsave('2026-12-03', 81)],
      ['move', wsave(W, 81, 'move')],
      ['delete', { kind: 'delete' as const, type: 'weight' as const, date: '2026-12-03' }],
      ['undo of an older entry', { kind: 'undo' as const, type: 'weight' as const, date: '2026-12-01' }],
    ])('does not land: %s', (_name, event) => {
      expect(eventMotion(weight, W, event).lands).toBe(false);
    });

    test('waist save newer than the latest does not land', () => {
      expect(eventMotion(weight, W, { kind: 'save', type: 'waist', date: W, value: 90, op: 'upsert' }).lands).toBe(false);
    });
  });
});
