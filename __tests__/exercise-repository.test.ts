import { initializeDatabase } from '@/db/client';
import {
  saveBodyRecord,
  getBodyRecord,
  saveUnitSystem,
  getUnitSystem,
} from '@/features/body/repository';
import {
  archiveCustomExercise,
  countPhotoReferences,
  duplicateCustomExercise,
  getExercise,
  listExercises,
  recordExerciseView,
  saveCustomExercise,
  setExerciseUnit,
} from '@/features/exercises/repository';
import type { CustomExerciseInput } from '@/features/exercises/types';

import { testDatabase } from './helpers/sqlite';

let mockNextId = 0;
jest.mock('expo-crypto', () => ({
  randomUUID: () => `exercise-test-${++mockNextId}`,
}));

const input = (name = 'Test Curl'): CustomExerciseInput => ({
  name,
  equipment: 'dumbbell',
  mode: 'weight_reps',
  primaryMuscle: 'biceps_brachii',
  secondaryMuscles: ['forearms'],
  instructions: ['Stand tall.', 'Curl with control.'],
  photoPath: null,
  isUnilateral: false,
});

describe('exercise persistence using real SQLite', () => {
  let connection: ReturnType<typeof testDatabase>;
  beforeEach(async () => {
    mockNextId = 0;
    connection = testDatabase();
    await initializeDatabase(connection.db);
  });
  afterEach(() => connection.native.close());

  it('keeps Body records and preferences across catalog initialization', async () => {
    const { db } = connection;
    await saveBodyRecord(db, {
      date: '2026-01-02',
      weightKg: 83,
      waistCm: 92,
      steps: 0,
    });
    await saveUnitSystem(db, 'imperial');
    const id = await saveCustomExercise(db, input());
    await setExerciseUnit(db, id, 'lb');
    await initializeDatabase(db);
    expect(await getBodyRecord(db, '2026-01-02')).toEqual({
      date: '2026-01-02',
      weightKg: 83,
      waistCm: 92,
      steps: 0,
    });
    expect(await getUnitSystem(db)).toBe('imperial');
    expect(await getExercise(db, id)).toMatchObject({
      name: 'Test Curl',
      unit: 'lb',
      isCustom: true,
    });
  });

  it('creates, edits, and duplicates a custom definition with fresh identity', async () => {
    const { db } = connection;
    const id = await saveCustomExercise(db, input());
    expect(await getExercise(db, id)).toMatchObject({
      ...input(),
      id,
      isCustom: true,
      archived: false,
    });
    const updated = {
      ...input('Test Renamed Curl'),
      secondaryMuscles: [],
      instructions: [],
      photoPath: 'exercise-photos/example.jpg',
    };
    expect(await saveCustomExercise(db, updated, id)).toBe(id);
    const duplicateId = await duplicateCustomExercise(db, id);
    expect(duplicateId).not.toBe(id);
    expect(await getExercise(db, duplicateId)).toMatchObject({
      isCustom: true,
      archived: false,
      mode: 'weight_reps',
      secondaryMuscles: [],
      instructions: [],
    });
    expect(await getExercise(db, id)).toMatchObject(updated);
  });

  it('rejects tracking-mode changes after first save without changing the exercise', async () => {
    const { db } = connection;
    const id = await saveCustomExercise(db, input());
    await expect(
      saveCustomExercise(
        db,
        { ...input('Should not replace name'), mode: 'duration' },
        id,
      ),
    ).rejects.toThrow();
    expect(await getExercise(db, id)).toMatchObject({
      name: 'Test Curl',
      mode: 'weight_reps',
    });
  });

  it.each([
    { name: '   ' },
    { primaryMuscle: '' },
    { equipment: '' },
    { secondaryMuscles: ['forearms', 'forearms'] },
    { secondaryMuscles: ['biceps_brachii'] },
  ])('rejects invalid custom data %j before committing', async (patch) => {
    await expect(
      saveCustomExercise(connection.db, { ...input(), ...patch }),
    ).rejects.toThrow();
    expect(await listExercises(connection.db, { query: 'Test Curl' })).toEqual(
      [],
    );
  });

  it('archives rather than deletes and keeps shared photo reference accounting', async () => {
    const { db } = connection;
    const photoPath = 'exercise-photos/shared.jpg';
    const id = await saveCustomExercise(db, { ...input(), photoPath });
    const duplicateId = await duplicateCustomExercise(db, id);
    expect(await countPhotoReferences(db, photoPath)).toBe(2);
    await recordExerciseView(db, id);
    await archiveCustomExercise(db, id);
    expect(await getExercise(db, id)).toMatchObject({
      archived: true,
      photoPath,
    });
    expect(
      (await listExercises(db, { query: 'Test Curl' })).map(
        (entry) => entry.id,
      ),
    ).toEqual([duplicateId]);
    expect(await countPhotoReferences(db, photoPath)).toBe(2);
  });

  it('stores a unit override without rewriting exercise values and can clear it', async () => {
    const { db } = connection;
    const id = await saveCustomExercise(db, input());
    await setExerciseUnit(db, id, 'lb');
    expect(await getExercise(db, id)).toMatchObject({
      unit: 'lb',
      mode: 'weight_reps',
    });
    await setExerciseUnit(db, id, null);
    expect(await getExercise(db, id)).toMatchObject({ unit: null });
  });

  it('combines case-insensitive search, equipment, and secondary-muscle filters', async () => {
    const { db } = connection;
    const curl = await saveCustomExercise(db, input('Testing Needle Curl'));
    await saveCustomExercise(db, {
      ...input('Testing Needle Barbell'),
      equipment: 'barbell',
    });
    await saveCustomExercise(db, {
      ...input('Testing Other Curl'),
      secondaryMuscles: [],
    });
    const matches = await listExercises(db, {
      query: 'testing needle',
      equipment: 'dumbbell',
      muscle: 'forearms',
    });
    expect(matches.map((entry) => entry.id)).toEqual([curl]);
    expect(
      await listExercises(db, {
        query: 'testing needle',
        equipment: 'dumbbell',
        muscle: 'quadriceps',
      }),
    ).toEqual([]);
  });

  it('treats SQL wildcard text as literal search text', async () => {
    const { db } = connection;
    const id = await saveCustomExercise(db, input('Testing 50%_curl'));
    await saveCustomExercise(db, input('Testing 50XXcurl'));
    expect(
      (await listExercises(db, { query: '50%_' })).map((entry) => entry.id),
    ).toEqual([id]);
  });

  it('keeps recent/custom/library groups disjoint and latest views first', async () => {
    const { db } = connection;
    const first = await saveCustomExercise(db, input('Testing A'));
    const second = await saveCustomExercise(db, input('Testing B'));
    await recordExerciseView(db, first);
    await recordExerciseView(db, second);
    await recordExerciseView(db, first);
    const rows = await listExercises(db, { query: 'Testing', limit: 50 });
    expect(rows.map((entry) => entry.id)).toEqual([first, second]);
    expect(rows.every((entry) => entry.section === 'recent')).toBe(true);
  });

  it('pages deterministically without repeated or missing matching exercises', async () => {
    const { db } = connection;
    const ids: string[] = [];
    for (let i = 0; i < 7; i++)
      ids.push(await saveCustomExercise(db, input('Testing Same Name')));
    const all = await listExercises(db, {
      query: 'Testing Same Name',
      limit: 50,
    });
    const pages = [];
    for (let offset = 0; offset < 7; offset += 3)
      pages.push(
        ...(await listExercises(db, {
          query: 'Testing Same Name',
          offset,
          limit: 3,
        })),
      );
    expect(pages.map((entry) => entry.id)).toEqual(
      all.map((entry) => entry.id),
    );
    expect(new Set(pages.map((entry) => entry.id))).toEqual(new Set(ids));
  });

  it('protects built-in definitions from custom edit, duplicate, and archive commands', async () => {
    const { db } = connection;
    const builtIn = (await listExercises(db, { limit: 1 }))[0];
    expect(builtIn.isCustom).toBe(false);
    await expect(saveCustomExercise(db, input(), builtIn.id)).rejects.toThrow();
    await expect(duplicateCustomExercise(db, builtIn.id)).rejects.toThrow();
    await expect(archiveCustomExercise(db, builtIn.id)).rejects.toThrow();
    expect(await getExercise(db, builtIn.id)).toMatchObject({
      name: builtIn.name,
      archived: false,
    });
  });

  it('rolls back a failed transaction and permits a later retry', async () => {
    const { db, native } = connection;
    const execute = native.exec.bind(native);
    const failCommit = jest.spyOn(native, 'exec').mockImplementation((sql) => {
      if (sql === 'COMMIT') throw new Error('Commit failed');
      execute(sql);
    });
    await expect(
      saveCustomExercise(db, input('Testing Rollback')),
    ).rejects.toThrow('Commit failed');
    failCommit.mockRestore();
    expect(await listExercises(db, { query: 'Testing Rollback' })).toEqual([]);
    const id = await saveCustomExercise(db, input('Testing Rollback'));
    expect(await getExercise(db, id)).toMatchObject({
      name: 'Testing Rollback',
    });
    expect(native.prepare('PRAGMA integrity_check').get()).toEqual({
      integrity_check: 'ok',
    });
  });

  it('serializes rapid local writes so the last edit is preserved', async () => {
    const { db } = connection;
    const id = await saveCustomExercise(db, input('Testing Initial'));
    await Promise.all([
      saveCustomExercise(db, input('Testing First Edit'), id),
      saveCustomExercise(db, input('Testing Final Edit'), id),
      setExerciseUnit(db, id, 'lb'),
    ]);
    expect(await getExercise(db, id)).toMatchObject({
      name: 'Testing Final Edit',
      unit: 'lb',
    });
  });
});
