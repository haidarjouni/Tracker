import type { SQLiteDatabase } from 'expo-sqlite';

type Migration = (database: SQLiteDatabase) => Promise<void>;

// Append migrations here when features introduce their first tables.
const migrations: Migration[] = [];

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
