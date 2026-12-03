import { beforeEach, describe, expect, test } from '@jest/globals';
import { migrateDbIfNeeded } from '../migrations';
import {
  clearGoal,
  clearTargetWaist,
  DEFAULT_TARGET_STEPS,
  getGoal,
  getSetting,
  getTargets,
  getTheme,
  getUnits,
  loadPreferences,
  saveGoal,
  saveTargetSteps,
  saveTargetWaist,
  setSetting,
  setTheme,
  setUnits,
} from '../settings';
import { createTestDb } from '../test-db';
import type { SQLiteDatabase } from 'expo-sqlite';
import type { Goal } from '@/lib/goal';

let db: SQLiteDatabase;

beforeEach(async () => {
  db = createTestDb();
  await migrateDbIfNeeded(db);
});

describe('settings', () => {
  test('missing key returns null', async () => {
    expect(await getSetting(db, 'units')).toBeNull();
  });

  test('set then get', async () => {
    await setSetting(db, 'units', 'imperial');
    expect(await getSetting(db, 'units')).toBe('imperial');
  });

  test('set overwrites', async () => {
    await setSetting(db, 'units', 'imperial');
    await setSetting(db, 'units', 'metric');
    expect(await getSetting(db, 'units')).toBe('metric');
  });

  test('goal round trip', async () => {
    await saveGoal(db, { direction: 'lose', targetKg: 78 });
    expect(await getGoal(db)).toEqual({ direction: 'lose', targetKg: 78 });
  });

  test('getGoal null when half set', async () => {
    await setSetting(db, 'goal_direction', 'lose');
    expect(await getGoal(db)).toBeNull();
  });

  test.each([
    ['up', '78'],
    ['lose', '19.9'],
    ['lose', '400.1'],
    ['lose', 'NaN'],
    ['lose', ''],
  ])('getGoal null for stored %s / %s', async (direction, target) => {
    await setSetting(db, 'goal_direction', direction);
    await setSetting(db, 'target_weight_kg', target);
    expect(await getGoal(db)).toBeNull();
  });

  test.each([
    { direction: 'lose', targetKg: 19.9 },
    { direction: 'lose', targetKg: 400.1 },
    { direction: 'lose', targetKg: NaN },
    { direction: 'up', targetKg: 78 },
  ])('saveGoal rejects bad input: %p', async (goal) => {
    await expect(saveGoal(db, goal as Goal)).rejects.toThrow(RangeError);
    expect(await getSetting(db, 'goal_direction')).toBeNull();
    expect(await getSetting(db, 'target_weight_kg')).toBeNull();
  });

  test('clearGoal removes both', async () => {
    await saveGoal(db, { direction: 'lose', targetKg: 78 });
    await clearGoal(db);
    expect(await getGoal(db)).toBeNull();
    expect(await getSetting(db, 'goal_direction')).toBeNull();
    expect(await getSetting(db, 'target_weight_kg')).toBeNull();
  });
});

describe('theme and units', () => {
  test('defaults when missing', async () => {
    expect(await getTheme(db)).toBe('system');
    expect(await getUnits(db)).toBe('metric');
  });

  test('theme round trip', async () => {
    for (const v of ['dark', 'light', 'system'] as const) {
      await setTheme(db, v);
      expect(await getTheme(db)).toBe(v);
    }
  });

  test('units round trip', async () => {
    await setUnits(db, 'imperial');
    expect(await getUnits(db)).toBe('imperial');
    await setUnits(db, 'metric');
    expect(await getUnits(db)).toBe('metric');
  });

  test('invalid stored values fall back to defaults', async () => {
    await setSetting(db, 'theme', 'blue');
    await setSetting(db, 'units', 'stone');
    expect(await getTheme(db)).toBe('system');
    expect(await getUnits(db)).toBe('metric');
  });

  test('setters reject bad values and store nothing', async () => {
    await expect(setTheme(db, 'blue' as never)).rejects.toThrow(RangeError);
    await expect(setUnits(db, 'stone' as never)).rejects.toThrow(RangeError);
    expect(await getSetting(db, 'theme')).toBeNull();
    expect(await getSetting(db, 'units')).toBeNull();
  });

  test('loadPreferences returns both, defaults when empty', async () => {
    expect(await loadPreferences(db)).toEqual({ theme: 'system', units: 'metric' });
    await setTheme(db, 'dark');
    await setUnits(db, 'imperial');
    expect(await loadPreferences(db)).toEqual({ theme: 'dark', units: 'imperial' });
  });
});

describe('targets', () => {
  test('defaults when nothing is stored', async () => {
    expect(DEFAULT_TARGET_STEPS).toBe(10000);
    expect(await getTargets(db)).toEqual({ targetWaistCm: null, targetSteps: 10000 });
  });

  test('round trip', async () => {
    await saveTargetSteps(db, 8000);
    await saveTargetWaist(db, 85.5);
    expect(await getTargets(db)).toEqual({ targetWaistCm: 85.5, targetSteps: 8000 });
  });

  test('bounds are accepted', async () => {
    await saveTargetSteps(db, 1);
    await saveTargetWaist(db, 30);
    expect(await getTargets(db)).toEqual({ targetWaistCm: 30, targetSteps: 1 });
    await saveTargetSteps(db, 100000);
    await saveTargetWaist(db, 250);
    expect(await getTargets(db)).toEqual({ targetWaistCm: 250, targetSteps: 100000 });
  });

  test.each([0, 100001, 8000.5, -1, NaN, Infinity])('saveTargetSteps rejects %p and stores nothing', async (n) => {
    await expect(saveTargetSteps(db, n)).rejects.toThrow(RangeError);
    expect(await getSetting(db, 'target_steps')).toBeNull();
  });

  test.each([29.9, 250.1, NaN, Infinity, 0])('saveTargetWaist rejects %p and stores nothing', async (cm) => {
    await expect(saveTargetWaist(db, cm)).rejects.toThrow(RangeError);
    expect(await getSetting(db, 'target_waist_cm')).toBeNull();
  });

  test('clearTargetWaist removes it and leaves steps alone', async () => {
    await saveTargetSteps(db, 8000);
    await saveTargetWaist(db, 85);
    await clearTargetWaist(db);
    expect(await getTargets(db)).toEqual({ targetWaistCm: null, targetSteps: 8000 });
    expect(await getSetting(db, 'target_waist_cm')).toBeNull();
  });

  test.each(['0', '100001', '8000.5', 'abc', '', 'NaN', '-5'])('invalid stored steps %p falls back to 10000', async (v) => {
    await setSetting(db, 'target_steps', v);
    expect((await getTargets(db)).targetSteps).toBe(10000);
  });

  test.each(['29.9', '250.1', 'abc', '', '0', 'NaN'])('invalid stored waist %p falls back to null', async (v) => {
    await setSetting(db, 'target_waist_cm', v);
    expect((await getTargets(db)).targetWaistCm).toBeNull();
  });
});
