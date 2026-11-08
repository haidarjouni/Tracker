import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { initializeDatabase } from '@/db/client';
import { migrateDatabase } from '@/db/migrations';
import {
  getBodyRecord,
  saveBodyRecord,
  saveUnitSystem,
  getUnitSystem,
} from '@/features/body/repository';
import {
  getExercise,
  saveCustomExercise,
} from '@/features/exercises/repository';
import { exerciseSchema } from '@/features/exercises/schema';
import {
  createFolder,
  createRoutine,
  deleteFolder,
  deleteRoutine,
  duplicateRoutine,
  getRoutine,
  listRoutineGroups,
  moveRoutine,
  renameFolder,
  renameRoutine,
  setExpanded,
} from '@/features/workouts/repository';

import { testDatabase } from './helpers/sqlite';

let mockNextId = 0;
jest.mock('expo-crypto', () => ({
  randomUUID: () => `routine-test-${++mockNextId}`,
}));

describe('routine organization using real SQLite', () => {
  let connection: ReturnType<typeof testDatabase>;
  beforeEach(async () => {
    mockNextId = 0;
    connection = testDatabase();
    await initializeDatabase(connection.db);
  });
  afterEach(() => connection.native.close());

  const names = async (folderId: string | null = null) =>
    (await listRoutineGroups(connection.db))
      .find((group) => group.id === folderId)!
      .routines.map((routine) => routine.name);

  it('starts with one permanent empty My Routines group', async () => {
    expect(await listRoutineGroups(connection.db)).toEqual([
      {
        id: null,
        name: 'My Routines',
        position: -1,
        expanded: true,
        routines: [],
      },
    ]);
  });

  it('saves empty routines immediately, trims names, permits equal names, and expands My Routines', async () => {
    const { db } = connection;
    await setExpanded(db, null, false);
    const first = await createRoutine(db, '  Tuesday Pull  ');
    const second = await createRoutine(db, 'Tuesday Pull');
    expect(first).not.toBe(second);
    expect(await getRoutine(db, first)).toMatchObject({
      id: first,
      name: 'Tuesday Pull',
      folderId: null,
      position: 0,
    });
    const [group] = await listRoutineGroups(db);
    expect(group.expanded).toBe(true);
    expect(group.routines.map((routine) => routine.id)).toEqual([
      first,
      second,
    ]);
  });

  it.each(['', '   ', '\n\t'])(
    'rejects blank routine and folder names (%j) without creating records',
    async (name) => {
      const { db } = connection;
      await expect(createRoutine(db, name)).rejects.toThrow();
      await expect(createFolder(db, name)).rejects.toThrow();
      expect(await names()).toEqual([]);
      expect(await listRoutineGroups(db)).toHaveLength(1);
    },
  );

  it('renames without changing identity, membership or order, and rejects a blank rename', async () => {
    const { db } = connection;
    const id = await createRoutine(db, 'Original');
    const folder = await createFolder(db, 'PPL');
    await moveRoutine(db, id, folder, 0);
    const before = await getRoutine(db, id);
    await renameRoutine(db, id, '  Pull A  ');
    expect(await getRoutine(db, id)).toEqual({ ...before, name: 'Pull A' });
    await expect(renameRoutine(db, id, ' ')).rejects.toThrow();
    expect(await names(folder)).toEqual(['Pull A']);
  });

  it('duplicates directly below its source in the same group with independent identity', async () => {
    const { db } = connection;
    const source = await createRoutine(db, 'Pull');
    await createRoutine(db, 'Legs');
    const copy = await duplicateRoutine(db, source);
    expect(copy).not.toBe(source);
    expect(await names()).toEqual(['Pull', 'Pull (Copy)', 'Legs']);
    await renameRoutine(db, copy, 'Pull B');
    expect(await getRoutine(db, source)).toMatchObject({ name: 'Pull' });
    await deleteRoutine(db, source);
    expect(await getRoutine(db, source)).toBeNull();
    expect(await getRoutine(db, copy)).toMatchObject({
      name: 'Pull B',
      position: 0,
    });
  });

  it('keeps new empty folders visible and ordered after My Routines', async () => {
    const { db } = connection;
    const first = await createFolder(db, '  PPL  ');
    const second = await createFolder(db, 'PPL');
    expect(
      (await listRoutineGroups(db)).map((group) => ({
        id: group.id,
        name: group.name,
        expanded: group.expanded,
        count: group.routines.length,
      })),
    ).toEqual([
      { id: null, name: 'My Routines', expanded: true, count: 0 },
      { id: first, name: 'PPL', expanded: true, count: 0 },
      { id: second, name: 'PPL', expanded: true, count: 0 },
    ]);
    await renameFolder(db, first, '  Upper / Lower  ');
    await expect(renameFolder(db, first, ' ')).rejects.toThrow();
    expect((await listRoutineGroups(db))[1].name).toBe('Upper / Lower');
  });

  it('reorders at first and last positions and preserves order on a no-op', async () => {
    const { db } = connection;
    const first = await createRoutine(db, 'Push');
    const second = await createRoutine(db, 'Pull');
    const third = await createRoutine(db, 'Legs');
    await moveRoutine(db, third, null, 0);
    expect(await names()).toEqual(['Legs', 'Push', 'Pull']);
    await moveRoutine(db, third, null, 0);
    expect(await names()).toEqual(['Legs', 'Push', 'Pull']);
    await moveRoutine(db, first, null, 2);
    expect(await names()).toEqual(['Legs', 'Pull', 'Push']);
    expect(
      (await listRoutineGroups(db))[0].routines.map(
        (routine) => routine.position,
      ),
    ).toEqual([0, 1, 2]);
    expect(await getRoutine(db, second)).toMatchObject({ position: 1 });
  });

  it('moves across populated and empty groups and expands the successful destination', async () => {
    const { db } = connection;
    const push = await createRoutine(db, 'Push');
    const pull = await createRoutine(db, 'Pull');
    const legs = await createRoutine(db, 'Legs');
    const folder = await createFolder(db, 'PPL');
    await setExpanded(db, folder, false);
    await moveRoutine(db, pull, folder, 0);
    await moveRoutine(db, legs, folder, 0);
    await moveRoutine(db, push, folder, 1);
    expect(await names()).toEqual([]);
    expect(await names(folder)).toEqual(['Legs', 'Push', 'Pull']);
    expect((await listRoutineGroups(db))[1].expanded).toBe(true);
    await moveRoutine(db, push, null, 0);
    expect(await names()).toEqual(['Push']);
    expect(await names(folder)).toEqual(['Legs', 'Pull']);
  });

  it('deletes a routine and compacts positions without deleting the group', async () => {
    const { db } = connection;
    const folder = await createFolder(db, 'PPL');
    const first = await createRoutine(db, 'Push');
    const second = await createRoutine(db, 'Pull');
    await moveRoutine(db, first, folder, 0);
    await moveRoutine(db, second, folder, 1);
    await deleteRoutine(db, first);
    expect(await getRoutine(db, first)).toBeNull();
    expect(await getRoutine(db, second)).toMatchObject({ position: 0 });
    await deleteRoutine(db, second);
    expect((await listRoutineGroups(db))[1]).toMatchObject({
      id: folder,
      routines: [],
    });
    await expect(duplicateRoutine(db, first)).rejects.toThrow();
    await expect(renameRoutine(db, first, 'Revived')).rejects.toThrow();
  });

  it('deletes a folder without losing routines and appends its children in their relative order', async () => {
    const { db } = connection;
    await createRoutine(db, 'Existing');
    const folder = await createFolder(db, 'PPL');
    const remaining = await createFolder(db, 'Other');
    const first = await createRoutine(db, 'Push');
    const second = await createRoutine(db, 'Pull');
    await moveRoutine(db, first, folder, 0);
    await moveRoutine(db, second, folder, 1);
    await setExpanded(db, null, false);
    await deleteFolder(db, folder);
    expect(await names()).toEqual(['Existing', 'Push', 'Pull']);
    const groups = await listRoutineGroups(db);
    expect(groups.map((group) => group.id)).toEqual([null, remaining]);
    expect(groups[0].expanded).toBe(true);
    expect(groups[1].position).toBe(0);
    expect(groups[0].routines.map((routine) => routine.position)).toEqual([
      0, 1, 2,
    ]);
  });

  it('rejects unavailable destinations and invalid insertion positions without changing organization', async () => {
    const { db } = connection;
    const id = await createRoutine(db, 'Pull');
    const folder = await createFolder(db, 'PPL');
    const before = await listRoutineGroups(db);
    for (const index of [-1, 1, 1.5, Number.NaN]) {
      await expect(moveRoutine(db, id, folder, index)).rejects.toThrow();
    }
    await expect(moveRoutine(db, id, 'missing', 0)).rejects.toThrow();
    await expect(moveRoutine(db, 'missing', folder, 0)).rejects.toThrow();
    expect(await listRoutineGroups(db)).toEqual(before);
  });

  it('rolls back both groups and expansion after a failed move, then permits retry', async () => {
    const { db, native } = connection;
    const id = await createRoutine(db, 'Pull');
    const folder = await createFolder(db, 'PPL');
    await setExpanded(db, folder, false);
    const before = await listRoutineGroups(db);
    const execute = native.exec.bind(native);
    const failure = jest.spyOn(native, 'exec').mockImplementation((sql) => {
      if (sql === 'COMMIT') throw new Error('Disk full');
      execute(sql);
    });
    await expect(moveRoutine(db, id, folder, 0)).rejects.toThrow('Disk full');
    failure.mockRestore();
    expect(await listRoutineGroups(db)).toEqual(before);
    await moveRoutine(db, id, folder, 0);
    expect(await names(folder)).toEqual(['Pull']);
    expect(native.prepare('PRAGMA integrity_check').get()).toEqual({
      integrity_check: 'ok',
    });
  });

  it('serializes rapid creates, renames, duplicates and moves without stale order', async () => {
    const { db } = connection;
    const ids = await Promise.all(
      ['Push', 'Pull', 'Legs'].map((name) => createRoutine(db, name)),
    );
    const folder = await createFolder(db, 'PPL');
    await Promise.all([
      renameRoutine(db, ids[1], 'Pull first'),
      renameRoutine(db, ids[1], 'Pull final'),
      moveRoutine(db, ids[0], folder, 0),
      moveRoutine(db, ids[2], folder, 1),
    ]);
    await Promise.all([
      duplicateRoutine(db, ids[1]),
      duplicateRoutine(db, ids[1]),
    ]);
    expect(await names()).toEqual([
      'Pull final',
      'Pull final (Copy)',
      'Pull final (Copy)',
    ]);
    expect(await names(folder)).toEqual(['Push', 'Legs']);
    expect(
      new Set(
        (await listRoutineGroups(db)).flatMap((group) =>
          group.routines.map((routine) => routine.id),
        ),
      ).size,
    ).toBe(5);
  });

  it('keeps a queued Body save outside a failed routine transaction', async () => {
    const { db, native } = connection;
    const execute = native.exec.bind(native);
    let failCommit = true;
    const failure = jest.spyOn(native, 'exec').mockImplementation((sql) => {
      if (sql === 'COMMIT' && failCommit) {
        failCommit = false;
        throw new Error('Routine commit failed');
      }
      execute(sql);
    });
    const results = await Promise.allSettled([
      createRoutine(db, 'Must roll back'),
      saveBodyRecord(db, {
        date: '2020-01-02',
        weightKg: 80,
        waistCm: null,
        steps: 100,
      }),
      saveUnitSystem(db, 'imperial'),
    ]);
    failure.mockRestore();
    expect(results.map((result) => result.status)).toEqual([
      'rejected',
      'fulfilled',
      'fulfilled',
    ]);
    expect(await names()).toEqual([]);
    expect(await getBodyRecord(db, '2020-01-02')).toMatchObject({
      weightKg: 80,
      steps: 100,
    });
    expect(await getUnitSystem(db)).toBe('imperial');
  });
});

it('persists organization and collapsed states after closing and reopening the database', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'tracker-routine-'));
  const path = join(directory, 'tracker.db');
  let connection = testDatabase(path);
  try {
    await initializeDatabase(connection.db);
    const folder = await createFolder(connection.db, 'PPL');
    const routine = await createRoutine(connection.db, 'Tuesday Pull');
    await moveRoutine(connection.db, routine, folder, 0);
    await renameRoutine(connection.db, routine, 'Pull A');
    await setExpanded(connection.db, folder, false);
    await setExpanded(connection.db, null, false);
    const before = await listRoutineGroups(connection.db);
    connection.native.close();
    connection = testDatabase(path);
    await initializeDatabase(connection.db);
    expect(await listRoutineGroups(connection.db)).toEqual(before);
  } finally {
    connection.native.close();
    rmSync(directory, { recursive: true, force: true });
  }
});

it('upgrades an existing v2 database without changing Body records, units or custom exercises', async () => {
  const { db, native } = testDatabase();
  try {
    await db.execAsync(`
      PRAGMA foreign_keys = ON;
      CREATE TABLE body_records (date TEXT PRIMARY KEY NOT NULL, weight_kg REAL, waist_cm REAL, steps INTEGER);
      CREATE TABLE body_preferences (id INTEGER PRIMARY KEY, unit_system TEXT NOT NULL);
      ${exerciseSchema}
      PRAGMA user_version = 2;
    `);
    await saveBodyRecord(db, {
      date: '2020-01-02',
      weightKg: 83,
      waistCm: 92,
      steps: 0,
    });
    await saveUnitSystem(db, 'imperial');
    const id = await saveCustomExercise(db, {
      name: 'My Curl',
      equipment: 'dumbbell',
      mode: 'weight_reps',
      primaryMuscle: 'biceps_brachii',
      secondaryMuscles: [],
      instructions: [],
      photoPath: null,
      isUnilateral: false,
    });
    const exercise = await getExercise(db, id);
    await migrateDatabase(db);
    expect(native.prepare('PRAGMA user_version').get()).toEqual({
      user_version: 3,
    });
    expect(await getBodyRecord(db, '2020-01-02')).toEqual({
      date: '2020-01-02',
      weightKg: 83,
      waistCm: 92,
      steps: 0,
    });
    expect(await getUnitSystem(db)).toBe('imperial');
    expect(await getExercise(db, id)).toEqual(exercise);
    expect(await listRoutineGroups(db)).toHaveLength(1);
    expect(native.prepare('PRAGMA foreign_key_check').all()).toEqual([]);
  } finally {
    native.close();
  }
});
