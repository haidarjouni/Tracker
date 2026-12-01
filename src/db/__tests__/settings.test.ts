import { beforeEach, describe, expect, test } from '@jest/globals';
import { migrateDbIfNeeded } from '../migrations';
import { getSetting, setSetting } from '../settings';
import { createTestDb } from '../test-db';
import type { SQLiteDatabase } from 'expo-sqlite';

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
});
