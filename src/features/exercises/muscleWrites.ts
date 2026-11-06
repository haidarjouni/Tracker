import type { SQLiteDatabase } from 'expo-sqlite';

export async function writeExerciseMuscles(
  db: SQLiteDatabase,
  id: string,
  primary: string,
  secondary: readonly string[],
) {
  await db.runAsync('DELETE FROM exercise_muscles WHERE exercise_id = ?', id);
  await db.runAsync(
    'INSERT INTO exercise_muscles (exercise_id, muscle, role, position) VALUES (?, ?, ?, ?)',
    id,
    primary,
    'primary',
    0,
  );
  let position = 0;
  for (const muscle of new Set(secondary)) {
    if (muscle === primary) continue;
    await db.runAsync(
      'INSERT INTO exercise_muscles (exercise_id, muscle, role, position) VALUES (?, ?, ?, ?)',
      id,
      muscle,
      'secondary',
      position++,
    );
  }
}
