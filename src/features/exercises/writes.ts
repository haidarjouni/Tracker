import type { SQLiteDatabase } from 'expo-sqlite';

const queues = new WeakMap<SQLiteDatabase, Promise<unknown>>();

// One transaction at a time on this connection, including quick repeated actions.
export function exerciseWrite<T>(db: SQLiteDatabase, task: () => Promise<T>) {
  const next = (queues.get(db) ?? Promise.resolve()).then(task, task);
  queues.set(
    db,
    next.catch(() => undefined),
  );
  return next;
}
