import { describe, expect, test } from '@jest/globals';
import { migrateDbIfNeeded } from '../migrations';
import { upsertMeasurement, listMeasurements } from '../measurements';
import { createTestDb } from '../test-db';

describe('migrateDbIfNeeded', () => {
  test('fresh db reaches version 1', async () => {
    const db = createTestDb();
    await migrateDbIfNeeded(db);
    const v = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    expect(v?.user_version).toBe(1);
    const tables = await db.getAllAsync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('measurements', 'settings')"
    );
    expect(tables.map((t) => t.name).sort()).toEqual(['measurements', 'settings']);
  });

  test('migrate twice keeps data', async () => {
    const db = createTestDb();
    await migrateDbIfNeeded(db);
    await upsertMeasurement(db, 'weight', '2026-12-01', 82.4);
    await migrateDbIfNeeded(db);
    const rows = await listMeasurements(db, 'weight');
    expect(rows).toHaveLength(1);
    expect(rows[0].value).toBe(82.4);
    const v = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    expect(v?.user_version).toBe(1);
  });

  test('schema rejects unknown type', async () => {
    const db = createTestDb();
    await migrateDbIfNeeded(db);
    await expect(
      db.runAsync(
        "INSERT INTO measurements (type, date, value, created_at) VALUES ('height', '2026-12-01', 180, 'x')"
      )
    ).rejects.toThrow();
  });

  test('already-current db is left alone', async () => {
    const db = createTestDb();
    await db.execAsync('PRAGMA user_version = 1');
    await migrateDbIfNeeded(db);
    const tables = await db.getAllAsync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('measurements', 'settings')"
    );
    expect(tables).toEqual([]);
  });

  test('newer db version is not downgraded', async () => {
    const db = createTestDb();
    await db.execAsync('PRAGMA user_version = 2');
    await migrateDbIfNeeded(db);
    const v = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    expect(v?.user_version).toBe(2);
  });
});
