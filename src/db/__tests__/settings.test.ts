import { beforeEach, describe, expect, test } from '@jest/globals';
import { migrateDbIfNeeded } from '../migrations';
import {
  clearGoal,
  clearWaistGoal,
  DEFAULT_TARGET_STEPS,
  getGoal,
  getSetting,
  getTargets,
  getTheme,
  getUnits,
  getWaistGoal,
  isValidSettingValue,
  loadPreferences,
  saveGoal,
  saveTargetSteps,
  saveWaistGoal,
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
    expect(await getTargets(db)).toEqual({ targetSteps: 10000 });
  });

  test('round trip and bounds', async () => {
    await saveTargetSteps(db, 8000);
    expect(await getTargets(db)).toEqual({ targetSteps: 8000 });
    await saveTargetSteps(db, 1);
    expect(await getTargets(db)).toEqual({ targetSteps: 1 });
    await saveTargetSteps(db, 100000);
    expect(await getTargets(db)).toEqual({ targetSteps: 100000 });
  });

  test.each([0, 100001, 8000.5, -1, NaN, Infinity])('saveTargetSteps rejects %p and stores nothing', async (n) => {
    await expect(saveTargetSteps(db, n)).rejects.toThrow(RangeError);
    expect(await getSetting(db, 'target_steps')).toBeNull();
  });

  test.each(['0', '100001', '8000.5', 'abc', '', 'NaN', '-5'])('invalid stored steps %p falls back to 10000', async (v) => {
    await setSetting(db, 'target_steps', v);
    expect((await getTargets(db)).targetSteps).toBe(10000);
  });
});

describe('waist goal', () => {
  test('null when nothing is stored', async () => {
    expect(await getWaistGoal(db)).toBeNull();
  });

  test('round trip, both directions, bounds accepted', async () => {
    await saveWaistGoal(db, { direction: 'lose', targetCm: 88.5 });
    expect(await getWaistGoal(db)).toEqual({ direction: 'lose', targetCm: 88.5 });
    await saveWaistGoal(db, { direction: 'maintain', targetCm: 30 });
    expect(await getWaistGoal(db)).toEqual({ direction: 'maintain', targetCm: 30 });
    await saveWaistGoal(db, { direction: 'lose', targetCm: 250 });
    expect(await getWaistGoal(db)).toEqual({ direction: 'lose', targetCm: 250 });
  });

  test('a target with no direction (old data) reads as lose', async () => {
    await setSetting(db, 'target_waist_cm', '85.5');
    expect(await getWaistGoal(db)).toEqual({ direction: 'lose', targetCm: 85.5 });
  });

  test('an invalid stored direction with a valid target reads as lose', async () => {
    await setSetting(db, 'target_waist_cm', '85.5');
    await setSetting(db, 'waist_goal_direction', 'gain');
    expect(await getWaistGoal(db)).toEqual({ direction: 'lose', targetCm: 85.5 });
  });

  test('a direction with no target is no goal', async () => {
    await setSetting(db, 'waist_goal_direction', 'maintain');
    expect(await getWaistGoal(db)).toBeNull();
  });

  test.each(['29.9', '250.1', 'abc', '', '0', 'NaN'])('invalid stored target %p is no goal', async (v) => {
    await setSetting(db, 'target_waist_cm', v);
    await setSetting(db, 'waist_goal_direction', 'lose');
    expect(await getWaistGoal(db)).toBeNull();
  });

  test.each([29.9, 250.1, NaN, Infinity, 0])('saveWaistGoal rejects target %p and stores nothing', async (cm) => {
    await expect(saveWaistGoal(db, { direction: 'lose', targetCm: cm })).rejects.toThrow(RangeError);
    expect(await getSetting(db, 'target_waist_cm')).toBeNull();
    expect(await getSetting(db, 'waist_goal_direction')).toBeNull();
  });

  test.each(['gain', '', 'up'])('saveWaistGoal rejects direction %p and stores nothing', async (direction) => {
    await expect(saveWaistGoal(db, { direction: direction as never, targetCm: 88 })).rejects.toThrow(RangeError);
    expect(await getSetting(db, 'target_waist_cm')).toBeNull();
    expect(await getSetting(db, 'waist_goal_direction')).toBeNull();
  });

  test('clear removes both keys and leaves steps and the weight goal alone', async () => {
    await saveTargetSteps(db, 8000);
    await saveGoal(db, { direction: 'lose', targetKg: 78 });
    await saveWaistGoal(db, { direction: 'maintain', targetCm: 88 });
    await clearWaistGoal(db);
    expect(await getWaistGoal(db)).toBeNull();
    expect(await getSetting(db, 'target_waist_cm')).toBeNull();
    expect(await getSetting(db, 'waist_goal_direction')).toBeNull();
    expect((await getTargets(db)).targetSteps).toBe(8000);
    expect(await getGoal(db)).toEqual({ direction: 'lose', targetKg: 78 });
  });

  test('isValidSettingValue covers the direction key: lose and maintain only', () => {
    expect(isValidSettingValue('waist_goal_direction', 'lose')).toBe(true);
    expect(isValidSettingValue('waist_goal_direction', 'maintain')).toBe(true);
    expect(isValidSettingValue('waist_goal_direction', 'gain')).toBe(false);
    expect(isValidSettingValue('waist_goal_direction', '')).toBe(false);
  });
});
