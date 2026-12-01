import type { SQLiteDatabase } from 'expo-sqlite';

export const DATABASE_NAME = 'tracker.db';
export const DATABASE_VERSION = 1;

export async function migrateDbIfNeeded(db: SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  if (current >= DATABASE_VERSION) return;

  await db.execAsync("PRAGMA journal_mode = 'wal'");
  // Schema and version bump in one transaction so a crash cannot leave a half-migrated db.
  await db.withTransactionAsync(async () => {
    if (current === 0) {
      await db.execAsync(`
        CREATE TABLE measurements (
          id INTEGER PRIMARY KEY,
          type TEXT NOT NULL CHECK (type IN ('weight','waist','steps')),
          date TEXT NOT NULL,
          value REAL NOT NULL,
          created_at TEXT NOT NULL,
          UNIQUE (type, date)
        );
        CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
      `);
    }
    await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
  });
}
