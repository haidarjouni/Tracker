import { beforeEach, describe, expect, test } from '@jest/globals';
import { migrateDbIfNeeded } from '../migrations';
import { clearGoal, getGoal, getSetting, saveGoal, setSetting } from '../settings';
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
