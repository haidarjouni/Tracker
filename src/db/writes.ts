import type { SQLiteDatabase } from 'expo-sqlite';

const queues = new WeakMap<SQLiteDatabase, Promise<unknown>>();

// Share one queue so unrelated writes cannot join another feature's transaction.
export function databaseWrite<T>(db: SQLiteDatabase, task: () => Promise<T>) {
  const next = (queues.get(db) ?? Promise.resolve()).then(task, task);
  queues.set(
    db,
    next.catch(() => undefined),
  );
  return next;
}
