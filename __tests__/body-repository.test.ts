import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { initializeDatabase } from '@/db/client';
import { migrateDatabase } from '@/db/migrations';
import {
  getBodyRange,
  getBodyRecord,
  getEarliestBodyDate,
  getUnitSystem,
  saveBodyRecord,
  saveUnitSystem,
} from '@/features/body/repository';

import { testDatabase } from './helpers/sqlite';

describe('body repository with SQLite', () => {
  let connection: ReturnType<typeof testDatabase>;
  beforeEach(async () => {
    connection = testDatabase();
    await initializeDatabase(connection.db);
  });
  afterEach(() => connection.native.close());

  it('upserts a date, queries ranges, and removes empty records', async () => {
    const { db } = connection;
    const original = {
      date: '2026-01-01',
      weightKg: 80.1234,
      waistCm: null,
      steps: null,
    };
    await saveBodyRecord(db, original);
    await saveBodyRecord(db, { ...original, steps: 0 });
    await saveBodyRecord(db, {
      ...original,
      date: '2026-01-03',
      weightKg: null,
      steps: 5000,
    });
    expect(await getBodyRecord(db, original.date)).toEqual({
      ...original,
      steps: 0,
    });
    expect(await getBodyRecord(db, '2026-01-02')).toBeNull();
    expect(await getBodyRange(db, '2026-01-02', '2026-01-03')).toHaveLength(1);
    expect(await getEarliestBodyDate(db)).toBe(original.date);
    await saveBodyRecord(db, { ...original, weightKg: null });
    expect(await getBodyRecord(db, original.date)).toBeNull();
    expect(await getEarliestBodyDate(db)).toBe('2026-01-03');
  });

  it('enforces constraints and rejects invalid dates before writing', async () => {
    const { db, native } = connection;
    expect(() =>
      native.exec("INSERT INTO body_records (date) VALUES ('2026-01-01')"),
    ).toThrow();
    expect(() =>
      native.exec(
        "INSERT INTO body_records (date, steps) VALUES ('2026-01-01', 1.5)",
      ),
    ).toThrow();
    await expect(
      saveBodyRecord(db, {
        date: '2026-02-30',
        weightKg: 80,
        waistCm: null,
        steps: null,
      }),
    ).rejects.toThrow();
    await expect(
      saveBodyRecord(db, {
        date: '9999-01-01',
        weightKg: 80,
        waistCm: null,
        steps: null,
      }),
    ).rejects.toThrow();
  });

  it('preserves records and unit preference when migrations run again', async () => {
    const { db } = connection;
    expect(await getUnitSystem(db)).toBe('metric');
    await saveUnitSystem(db, 'imperial');
    await saveBodyRecord(db, {
      date: '2026-01-01',
      weightKg: 80,
      waistCm: 90,
      steps: 123,
    });
    await migrateDatabase(db);
    expect(await getUnitSystem(db)).toBe('imperial');
    expect((await getBodyRecord(db, '2026-01-01'))?.steps).toBe(123);
  });

  it('persists data after closing and reopening the database file', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'tracker-body-'));
    let disk = testDatabase(join(directory, 'tracker.db'));
    try {
      await initializeDatabase(disk.db);
      await saveBodyRecord(disk.db, {
        date: '2026-01-01',
        weightKg: 80,
        waistCm: null,
        steps: 0,
      });
      await saveUnitSystem(disk.db, 'imperial');
      disk.native.close();
      disk = testDatabase(join(directory, 'tracker.db'));
      await initializeDatabase(disk.db);
      expect((await getBodyRecord(disk.db, '2026-01-01'))?.steps).toBe(0);
      expect(await getUnitSystem(disk.db)).toBe('imperial');
    } finally {
      disk.native.close();
      rmSync(directory, { recursive: true });
    }
  });
});
