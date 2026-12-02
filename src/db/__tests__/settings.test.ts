import { beforeEach, describe, expect, test } from '@jest/globals';
import { migrateDbIfNeeded } from '../migrations';
import {
  clearGoal,
  getGoal,
  getSetting,
  getTheme,
  getUnits,
  loadPreferences,
  saveGoal,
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
