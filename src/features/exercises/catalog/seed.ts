import type { SQLiteDatabase } from 'expo-sqlite';

import { exerciseWrite } from '../writes';
import { bundledExercises, catalogRevision, catalogVersion } from './index';

export async function seedExercises(db: SQLiteDatabase) {
  return exerciseWrite(db, async () => {
    const installed = await db.getFirstAsync<{ version: number }>(
      'SELECT version FROM exercise_catalog_metadata WHERE id = 1',
    );
    if (installed && installed.version >= catalogVersion) return;
    await db.withTransactionAsync(async () => {
      // Retired IDs stay readable for future historical references.
      await db.runAsync(
        'UPDATE exercises SET archived = 1 WHERE is_custom = 0',
      );
      // Keep batches under SQLite's conservative 999-bind limit and avoid
      // thousands of JS/native round trips during the first offline launch.
      for (let start = 0; start < bundledExercises.length; start += 50) {
        const batch = bundledExercises.slice(start, start + 50);
        await db.runAsync(
          `INSERT INTO exercises (id, name, equipment, mode, primary_muscle, instructions,
            asset_key, is_custom, is_unilateral, archived, catalog_version, created_at, updated_at)
           VALUES ${batch.map(() => '(?, ?, ?, ?, ?, ?, ?, 0, ?, 0, ?, 0, 0)').join(', ')}
           ON CONFLICT(id) DO UPDATE SET name = excluded.name, equipment = excluded.equipment,
            mode = excluded.mode, primary_muscle = excluded.primary_muscle,
            instructions = excluded.instructions, asset_key = excluded.asset_key,
            is_unilateral = excluded.is_unilateral, archived = 0, catalog_version = excluded.catalog_version
           WHERE exercises.is_custom = 0`,
          ...batch.flatMap((exercise) => [
            exercise.id,
            exercise.name,
            exercise.equipment,
            exercise.mode,
            exercise.primaryMuscle,
            JSON.stringify(exercise.instructions),
            exercise.assetKey,
            exercise.isUnilateral ? 1 : 0,
            catalogVersion,
          ]),
        );
        await db.runAsync(
          `DELETE FROM exercise_muscles WHERE exercise_id IN (${batch.map(() => '?').join(', ')})`,
          ...batch.map((exercise) => exercise.id),
        );
      }
      const muscles = bundledExercises.flatMap((exercise) => [
        [exercise.id, exercise.primaryMuscle, 'primary', 0],
        ...exercise.secondaryMuscles.map((muscle, position) => [
          exercise.id,
          muscle,
          'secondary',
          position,
        ]),
      ]);
      for (let start = 0; start < muscles.length; start += 100) {
        const batch = muscles.slice(start, start + 100);
        await db.runAsync(
          `INSERT INTO exercise_muscles (exercise_id, muscle, role, position) VALUES ${batch.map(() => '(?, ?, ?, ?)').join(', ')}`,
          ...batch.flat(),
        );
      }
      await db.runAsync(
        `INSERT INTO exercise_catalog_metadata (id, version, revision) VALUES (1, ?, ?)
         ON CONFLICT(id) DO UPDATE SET version = excluded.version, revision = excluded.revision`,
        catalogVersion,
        catalogRevision,
      );
    });
  });
}
