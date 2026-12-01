// Test-only: wraps node:sqlite in the slice of the expo-sqlite async API the db layer uses.
/// <reference types="node" />
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import type { SQLiteDatabase } from 'expo-sqlite';

// shortcut: positional params only (array or variadic), no named params; add if a query needs them.
const bind = (params: unknown[]) =>
  (params.length === 1 && Array.isArray(params[0]) ? params[0] : params) as SQLInputValue[];

export function createTestDb(): SQLiteDatabase {
  const db = new DatabaseSync(':memory:');
  const shim = {
    async execAsync(sql: string) {
      db.exec(sql);
    },
    async runAsync(sql: string, ...params: unknown[]) {
      const r = db.prepare(sql).run(...bind(params));
      return { changes: Number(r.changes), lastInsertRowId: Number(r.lastInsertRowid) };
    },
    async getFirstAsync(sql: string, ...params: unknown[]) {
      return db.prepare(sql).get(...bind(params)) ?? null;
    },
    async getAllAsync(sql: string, ...params: unknown[]) {
      return db.prepare(sql).all(...bind(params));
    },
    async withTransactionAsync(task: () => Promise<void>) {
      db.exec('BEGIN');
      try {
        await task();
        db.exec('COMMIT');
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
  };
  return shim as unknown as SQLiteDatabase;
}
