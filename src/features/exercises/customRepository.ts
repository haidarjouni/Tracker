import { randomUUID } from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import { validateCustomExercise } from './model';
import { writeExerciseMuscles } from './muscleWrites';
import { getExercise } from './queries';
import type { CustomExerciseInput } from './types';
import { exerciseWrite } from './writes';

async function writeCustom(
  db: SQLiteDatabase,
  raw: CustomExerciseInput,
  existingId?: string,
) {
  const input = validateCustomExercise(raw);
  const id = existingId ?? randomUUID();
  if (existingId) {
    const existing = await getExercise(db, existingId);
    if (!existing?.isCustom || existing.archived)
      throw new Error('This custom exercise is unavailable for editing.');
    if (existing.mode !== input.mode)
      throw new Error(
        'Tracking mode cannot change after first save. Create a new exercise instead.',
      );
  }
  const now = Date.now();
  await db.withTransactionAsync(async () => {
    if (existingId) {
      await db.runAsync(
        `UPDATE exercises SET name = ?, equipment = ?, primary_muscle = ?, instructions = ?,
         photo_path = ?, is_unilateral = ?, updated_at = ? WHERE id = ? AND is_custom = 1 AND archived = 0`,
        input.name,
        input.equipment,
        input.primaryMuscle,
        JSON.stringify(input.instructions),
        input.photoPath,
        input.isUnilateral ? 1 : 0,
        now,
        id,
      );
    } else {
      await db.runAsync(
        `INSERT INTO exercises (id, name, equipment, mode, primary_muscle, instructions,
          photo_path, is_custom, is_unilateral, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`,
        id,
        input.name,
        input.equipment,
        input.mode,
        input.primaryMuscle,
        JSON.stringify(input.instructions),
        input.photoPath,
        input.isUnilateral ? 1 : 0,
        now,
        now,
      );
    }
    await writeExerciseMuscles(
      db,
      id,
      input.primaryMuscle,
      input.secondaryMuscles,
    );
  });
  return id;
}

export function saveCustomExercise(
  db: SQLiteDatabase,
  input: CustomExerciseInput,
  id?: string,
) {
  return exerciseWrite(db, () => writeCustom(db, input, id));
}

export function duplicateCustomExercise(db: SQLiteDatabase, id: string) {
  return exerciseWrite(db, async () => {
    const source = await getExercise(db, id);
    if (!source?.isCustom || source.archived)
      throw new Error('This custom exercise is unavailable for duplication.');
    // A fresh identity has no recent views, unit override, or performance history.
    // Photos are shared until replacement; cleanup checks references before deletion.
    return writeCustom(db, { ...source, name: `${source.name} (copy)` });
  });
}

export function archiveCustomExercise(db: SQLiteDatabase, id: string) {
  return exerciseWrite(db, async () => {
    const existing = await getExercise(db, id);
    if (!existing?.isCustom)
      throw new Error('Only custom exercises can be archived.');
    await db.runAsync(
      'UPDATE exercises SET archived = 1, updated_at = ? WHERE id = ? AND is_custom = 1',
      Date.now(),
      id,
    );
  });
}
