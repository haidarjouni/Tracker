import type { SQLiteDatabase } from 'expo-sqlite';

import { initializeDatabase } from '@/db/client';
import { migrateDatabase } from '@/db/migrations';
import { seedExercises } from '@/features/exercises/catalog/seed';

jest.mock('@/features/exercises/catalog/seed', () => ({
  seedExercises: jest.fn().mockResolvedValue(undefined),
}));

function createDatabase(version: number | null = 0) {
  const methods = {
    execAsync: jest.fn().mockResolvedValue(undefined),
    getFirstAsync: jest
      .fn()
      .mockResolvedValue(version === null ? null : { user_version: version }),
    withTransactionAsync: jest.fn(async (task: () => Promise<void>) => task()),
  };
  return {
    methods,
    database: methods as unknown as SQLiteDatabase,
  };
}

describe('database startup', () => {
  it('enables database settings before checking the schema version', async () => {
    const { database, methods } = createDatabase();

    await initializeDatabase(database);

    expect(methods.execAsync).toHaveBeenCalledWith(
      'PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;',
    );
    expect(methods.getFirstAsync).toHaveBeenCalledWith('PRAGMA user_version;');
    expect(methods.execAsync.mock.invocationCallOrder[0]).toBeLessThan(
      methods.getFirstAsync.mock.invocationCallOrder[0],
    );
  });

  it.each([0, null])('migrates a fresh schema (%s)', async (version) => {
    const { database, methods } = createDatabase(version);

    await expect(migrateDatabase(database)).resolves.toBeUndefined();

    expect(methods.withTransactionAsync).toHaveBeenCalledTimes(3);
    expect(methods.execAsync).toHaveBeenCalledWith(
      expect.stringContaining('CREATE TABLE body_records'),
    );
    expect(methods.execAsync).toHaveBeenLastCalledWith(
      'PRAGMA user_version = 3;',
    );
  });

  it('does not rerun the current schema', async () => {
    const { database, methods } = createDatabase(3);
    await migrateDatabase(database);
    expect(methods.withTransactionAsync).not.toHaveBeenCalled();
  });

  it('does not advance the version after a failed migration and can retry', async () => {
    const { database, methods } = createDatabase(0);
    methods.execAsync.mockRejectedValueOnce(new Error('Disk full'));
    await expect(migrateDatabase(database)).rejects.toThrow('Disk full');
    expect(methods.execAsync).not.toHaveBeenCalledWith(
      'PRAGMA user_version = 3;',
    );
    await expect(migrateDatabase(database)).resolves.toBeUndefined();
    expect(methods.execAsync).toHaveBeenLastCalledWith(
      'PRAGMA user_version = 3;',
    );
  });

  it('rejects a newer schema without changing it', async () => {
    const { database, methods } = createDatabase(4);

    await expect(migrateDatabase(database)).rejects.toThrow(
      'This database requires a newer version of Tracker.',
    );

    expect(methods.withTransactionAsync).not.toHaveBeenCalled();
    expect(methods.execAsync).not.toHaveBeenCalled();
  });

  it('propagates database configuration failures', async () => {
    const { database, methods } = createDatabase();
    const error = new Error('Database unavailable');
    methods.execAsync.mockRejectedValueOnce(error);

    await expect(initializeDatabase(database)).rejects.toBe(error);
    expect(methods.getFirstAsync).not.toHaveBeenCalled();
  });

  it('indexes the bundled catalog only after a successful schema migration', async () => {
    const { database, methods } = createDatabase(3);
    jest.mocked(seedExercises).mockClear();
    await initializeDatabase(database);
    expect(seedExercises).toHaveBeenCalledWith(database);
    methods.getFirstAsync.mockRejectedValueOnce(new Error('Locked'));
    jest.mocked(seedExercises).mockClear();
    await expect(initializeDatabase(database)).rejects.toThrow('Locked');
    expect(seedExercises).not.toHaveBeenCalled();
  });

  it('propagates schema version query failures', async () => {
    const { database, methods } = createDatabase();
    const error = new Error('Cannot read schema');
    methods.getFirstAsync.mockRejectedValueOnce(error);

    await expect(initializeDatabase(database)).rejects.toBe(error);
    expect(methods.withTransactionAsync).not.toHaveBeenCalled();
  });
});
