import type { SQLiteDatabase } from 'expo-sqlite';

import { migrateDatabase } from './migrations';
import { seedExercises } from '@/features/exercises/catalog/seed';

export const DATABASE_NAME = 'tracker.db';

export async function initializeDatabase(database: SQLiteDatabase) {
  await database.execAsync(
    'PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;',
  );
  await migrateDatabase(database);
  await seedExercises(database);
}
