import { DatabaseSync } from 'node:sqlite';
import type { SQLiteDatabase } from 'expo-sqlite';

// Execute production SQL against real SQLite, without mocking its constraints or UPSERT behavior.
export function testDatabase(path = ':memory:') {
  const native = new DatabaseSync(path);
  const adapter = {
    execAsync: async (sql: string) => {
      native.exec(sql);
    },
    runAsync: async (sql: string, ...params: (string | number | null)[]) =>
      native.prepare(sql).run(...params),
    getFirstAsync: async (sql: string, ...params: (string | number | null)[]) =>
      native.prepare(sql).get(...params) ?? null,
    getAllAsync: async (sql: string, ...params: (string | number | null)[]) =>
      native.prepare(sql).all(...params),
    withTransactionAsync: async (task: () => Promise<void>) => {
      native.exec('BEGIN');
      try {
        await task();
        native.exec('COMMIT');
      } catch (error) {
        native.exec('ROLLBACK');
        throw error;
      }
    },
  };
  return { db: adapter as unknown as SQLiteDatabase, native };
}
