import type { SQLiteDatabase } from 'expo-sqlite';

import type {
  Exercise,
  ExerciseFilters,
  ExerciseListItem,
  TrackingMode,
} from './types';

type ExerciseRow = {
  id: string;
  name: string;
  equipment: string;
  mode: TrackingMode;
  primary_muscle: string;
  secondary_muscles: string;
  instructions: string;
  asset_key: string | null;
  photo_path: string | null;
  is_custom: number;
  is_unilateral: number;
  archived: number;
  unit: 'kg' | 'lb' | null;
  section?: ExerciseListItem['section'];
};

const columns = `e.*, p.unit,
  (SELECT json_group_array(muscle) FROM
    (SELECT muscle FROM exercise_muscles WHERE exercise_id = e.id AND role = 'secondary' ORDER BY position)) AS secondary_muscles`;

function fromRow(row: ExerciseRow): Exercise {
  return {
    id: row.id,
    name: row.name,
    equipment: row.equipment,
    mode: row.mode,
    primaryMuscle: row.primary_muscle,
    secondaryMuscles: JSON.parse(row.secondary_muscles),
    instructions: JSON.parse(row.instructions),
    assetKey: row.asset_key,
    photoPath: row.photo_path,
    isCustom: row.is_custom === 1,
    isUnilateral: row.is_unilateral === 1,
    archived: row.archived === 1,
    unit: row.unit,
  };
}

export async function getExercise(
  db: SQLiteDatabase,
  id: string,
): Promise<Exercise | null> {
  const row = await db.getFirstAsync<ExerciseRow>(
    `SELECT ${columns} FROM exercises e LEFT JOIN exercise_preferences p ON p.exercise_id = e.id WHERE e.id = ?`,
    id,
  );
  return row ? fromRow(row) : null;
}

export async function listExercises(
  db: SQLiteDatabase,
  filters: ExerciseFilters = {},
): Promise<ExerciseListItem[]> {
  const conditions = ['e.archived = 0'];
  const params: (string | number)[] = [];
  const query = filters.query?.trim();
  if (query) {
    conditions.push("e.name LIKE ? ESCAPE '\\'");
    params.push(`%${query.replace(/[\\%_]/g, '\\$&')}%`);
  }
  if (filters.equipment) {
    conditions.push('e.equipment = ?');
    params.push(filters.equipment);
  }
  if (filters.muscle) {
    conditions.push(
      'EXISTS (SELECT 1 FROM exercise_muscles m WHERE m.exercise_id = e.id AND m.muscle = ?)',
    );
    params.push(filters.muscle);
  }
  const limit = Number.isFinite(filters.limit)
    ? Math.max(1, Math.min(1000, Math.floor(filters.limit!)))
    : 40;
  const offset = Number.isFinite(filters.offset)
    ? Math.max(0, Math.floor(filters.offset!))
    : 0;
  const rows = await db.getAllAsync<ExerciseRow>(
    `WITH recent AS (
      SELECT rv.exercise_id, rv.viewed_at FROM exercise_recent_views rv
      JOIN exercises x ON x.id = rv.exercise_id WHERE x.archived = 0
      ORDER BY rv.viewed_at DESC, rv.exercise_id LIMIT 10
    )
    SELECT ${columns},
      CASE WHEN r.exercise_id IS NOT NULL THEN 'recent' WHEN e.is_custom = 1 THEN 'custom' ELSE 'library' END AS section
    FROM exercises e LEFT JOIN exercise_preferences p ON p.exercise_id = e.id
    LEFT JOIN recent r ON r.exercise_id = e.id
    WHERE ${conditions.join(' AND ')}
    ORDER BY CASE WHEN r.exercise_id IS NOT NULL THEN 0 WHEN e.is_custom = 1 THEN 1 ELSE 2 END,
      r.viewed_at DESC, e.name COLLATE NOCASE, e.id
    LIMIT ? OFFSET ?`,
    ...params,
    limit,
    offset,
  );
  return rows.map((row) => ({ ...fromRow(row), section: row.section! }));
}

export async function countPhotoReferences(db: SQLiteDatabase, path: string) {
  const result = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM exercises WHERE photo_path = ?',
    path,
  );
  return result?.count ?? 0;
}
