import type { SQLiteDatabase } from 'expo-sqlite';

import { exerciseSchema } from '@/features/exercises/schema';
import { routineSchema } from '@/features/workouts/schema';

type Migration = (database: SQLiteDatabase) => Promise<void>;

// Append migrations; never change a released migration.
const migrations: Migration[] = [
  async (database) => {
    await database.execAsync(`
      CREATE TABLE body_records (
        date TEXT PRIMARY KEY NOT NULL,
        weight_kg REAL CHECK (weight_kg IS NULL OR weight_kg > 0),
        waist_cm REAL CHECK (waist_cm IS NULL OR waist_cm > 0),
        steps INTEGER CHECK (steps IS NULL OR (typeof(steps) = 'integer' AND steps >= 0)),
        CHECK (weight_kg IS NOT NULL OR waist_cm IS NOT NULL OR steps IS NOT NULL)
      );
      CREATE TABLE body_preferences (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        unit_system TEXT NOT NULL CHECK (unit_system IN ('metric', 'imperial'))
      );
    `);
  },
  async (database) => {
    await database.execAsync(exerciseSchema);
  },
  async (database) => {
    await database.execAsync(routineSchema);
  },
];

export async function migrateDatabase(database: SQLiteDatabase) {
  const result = await database.getFirstAsync<{ user_version: number }>(
    'PRAGMA user_version;',
  );
  const version = result?.user_version ?? 0;

  if (version > migrations.length) {
    throw new Error('This database requires a newer version of Tracker.');
  }

  for (let index = version; index < migrations.length; index += 1) {
    // Startup runs before screens can issue queries on this connection.
    await database.withTransactionAsync(async () => {
      await migrations[index](database);
      await database.execAsync(`PRAGMA user_version = ${index + 1};`);
    });
  }
}
