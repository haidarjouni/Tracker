import type { SQLiteDatabase } from 'expo-sqlite';

import { getExercise } from './queries';
import type { ExerciseUnit } from './types';
import { exerciseWrite } from './writes';

export function recordExerciseView(db: SQLiteDatabase, id: string) {
  return exerciseWrite(db, async () => {
    const existing = await getExercise(db, id);
    if (!existing || existing.archived) return;
    await db.runAsync(
      `INSERT INTO exercise_recent_views (exercise_id, viewed_at)
       VALUES (?, MAX(?, COALESCE((SELECT MAX(viewed_at) + 1 FROM exercise_recent_views), ?)))
       ON CONFLICT(exercise_id) DO UPDATE SET viewed_at = excluded.viewed_at`,
      id,
      Date.now(),
      Date.now(),
    );
  });
}

export function setExerciseUnit(
  db: SQLiteDatabase,
  id: string,
  unit: ExerciseUnit | null,
) {
  return exerciseWrite(db, async () => {
    if (unit !== null && unit !== 'kg' && unit !== 'lb')
      throw new Error('Choose kg or lb.');
    if (!(await getExercise(db, id))) throw new Error('Exercise not found.');
    await db.runAsync(
      `INSERT INTO exercise_preferences (exercise_id, unit) VALUES (?, ?)
       ON CONFLICT(exercise_id) DO UPDATE SET unit = excluded.unit`,
      id,
      unit,
    );
  });
}
