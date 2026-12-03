import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { migrateDbIfNeeded } from '../migrations';
import { upsertMeasurement, listAllMeasurements, listMeasurements, deleteMeasurement, moveMeasurement } from '../measurements';
import { createTestDb } from '../test-db';
import type { SQLiteDatabase } from 'expo-sqlite';

let db: SQLiteDatabase;

beforeEach(async () => {
  db = createTestDb();
  await migrateDbIfNeeded(db);
});

afterEach(() => {
  jest.useRealTimers();
});

describe('measurements', () => {
  test('upsert then list', async () => {
    await upsertMeasurement(db, 'weight', '2026-12-01', 82.4);
    const rows = await listMeasurements(db, 'weight');
    expect(rows).toHaveLength(1);
    expect(rows[0].value).toBe(82.4);
    expect(rows[0].date).toBe('2026-12-01');
  });

  test('upsert same day replaces', async () => {
    await upsertMeasurement(db, 'weight', '2026-12-01', 82.4);
    await upsertMeasurement(db, 'weight', '2026-12-01', 81.9);
    const rows = await listMeasurements(db, 'weight');
    expect(rows).toHaveLength(1);
    expect(rows[0].value).toBe(81.9);
  });

  test('upsert same day refreshes created_at', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-01T08:00:00Z') });
    await upsertMeasurement(db, 'weight', '2026-12-01', 82.4);
    jest.setSystemTime(new Date('2026-12-01T09:00:00Z'));
    await upsertMeasurement(db, 'weight', '2026-12-01', 81.9);
    const rows = await listMeasurements(db, 'weight');
    expect(rows).toHaveLength(1);
    expect(rows[0].created_at).toBe('2026-12-01T09:00:00.000Z');
  });

  test('types are independent', async () => {
    await upsertMeasurement(db, 'weight', '2026-12-01', 82.4);
    await upsertMeasurement(db, 'steps', '2026-12-01', 8000);
    expect(await listMeasurements(db, 'weight')).toHaveLength(1);
    expect(await listMeasurements(db, 'steps')).toHaveLength(1);
  });

  test('list is ascending by date', async () => {
    await upsertMeasurement(db, 'weight', '2026-12-03', 80);
    await upsertMeasurement(db, 'weight', '2026-12-01', 82);
    await upsertMeasurement(db, 'weight', '2026-12-02', 81);
    const rows = await listMeasurements(db, 'weight');
    expect(rows.map((r) => r.date)).toEqual(['2026-12-01', '2026-12-02', '2026-12-03']);
  });

  test('listAll returns every type, ascending by date', async () => {
    expect(await listAllMeasurements(db)).toEqual([]);
    await upsertMeasurement(db, 'steps', '2026-12-03', 9000);
    await upsertMeasurement(db, 'weight', '2026-12-01', 82);
    await upsertMeasurement(db, 'waist', '2026-12-02', 91);
    await upsertMeasurement(db, 'weight', '2026-12-03', 81);
    const rows = await listAllMeasurements(db);
    expect(rows.map((r) => r.date)).toEqual(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-03']);
    expect(rows.map((r) => r.type).sort()).toEqual(['steps', 'waist', 'weight', 'weight']);
    expect(rows[0]).toMatchObject({ type: 'weight', value: 82 });
  });

  test('delete removes row', async () => {
    await upsertMeasurement(db, 'weight', '2026-12-01', 82.4);
    const [row] = await listMeasurements(db, 'weight');
    await deleteMeasurement(db, row.id);
    expect(await listMeasurements(db, 'weight')).toEqual([]);
  });

  test('move to another day', async () => {
    await upsertMeasurement(db, 'weight', '2026-12-01', 82.4);
    await moveMeasurement(db, 'weight', '2026-12-01', '2026-11-30', 82.4);
    const rows = await listMeasurements(db, 'weight');
    expect(rows).toHaveLength(1);
    expect(rows[0].date).toBe('2026-11-30');
  });

  test('move onto an existing day replaces it', async () => {
    await upsertMeasurement(db, 'weight', '2026-12-01', 82.4);
    await upsertMeasurement(db, 'weight', '2026-11-30', 80);
    await moveMeasurement(db, 'weight', '2026-12-01', '2026-11-30', 82.4);
    const rows = await listMeasurements(db, 'weight');
    expect(rows).toHaveLength(1);
    expect(rows[0].date).toBe('2026-11-30');
    expect(rows[0].value).toBe(82.4);
  });

  test('move with an invalid value keeps the original', async () => {
    await upsertMeasurement(db, 'weight', '2026-12-01', 82.4);
    await expect(moveMeasurement(db, 'weight', '2026-12-01', '2026-11-30', 500)).rejects.toThrow(
      RangeError
    );
    const rows = await listMeasurements(db, 'weight');
    expect(rows).toHaveLength(1);
    expect(rows[0].date).toBe('2026-12-01');
    expect(rows[0].value).toBe(82.4);
  });

  test.each([
    ['weight', 19.9],
    ['weight', 400.1],
    ['waist', 29.9],
    ['waist', 250.1],
    ['steps', -1],
    ['steps', 100001],
    ['steps', 1.5],
    ['weight', NaN],
    ['weight', Infinity],
  ] as const)('rejects invalid values: %s %p', async (type, value) => {
    await expect(upsertMeasurement(db, type, '2026-12-01', value)).rejects.toThrow(RangeError);
    expect(await listMeasurements(db, type)).toEqual([]);
  });

  test.each([
    ['weight', 20],
    ['weight', 400],
    ['waist', 30],
    ['waist', 250],
    ['steps', 0],
    ['steps', 100000],
  ] as const)('accepts bounds: %s %p', async (type, value) => {
    await upsertMeasurement(db, type, '2026-12-01', value);
    expect((await listMeasurements(db, type))[0].value).toBe(value);
  });

  test.each(['2026-13-01', '2026-2-1', '2026-02-30', ''])(
    'rejects invalid dates: %p',
    async (date) => {
      await expect(upsertMeasurement(db, 'weight', date, 82)).rejects.toThrow(RangeError);
      expect(await listMeasurements(db, 'weight')).toEqual([]);
    }
  );
});
