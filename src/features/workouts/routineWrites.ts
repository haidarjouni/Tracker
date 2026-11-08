import { randomUUID } from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import { databaseWrite } from '@/db/writes';
import { readRoutine } from './queries';

export function validName(raw: string) {
  if (typeof raw !== 'string' || !raw.trim()) throw new Error('Enter a name.');
  return raw.trim();
}

export function routineWrite<T>(db: SQLiteDatabase, task: () => Promise<T>) {
  return databaseWrite(db, async () => {
    let result!: T;
    await db.withTransactionAsync(async () => {
      result = await task();
    });
    return result;
  });
}

export async function requireRoutine(db: SQLiteDatabase, id: string) {
  const routine = await readRoutine(db, id);
  if (!routine) throw new Error('This routine is no longer available.');
  return routine;
}

export async function requireFolder(db: SQLiteDatabase, id: string | null) {
  if (id === null) return;
  const folder = await db.getFirstAsync<{ id: string }>(
    'SELECT id FROM routine_folders WHERE id = ?',
    id,
  );
  if (!folder) throw new Error('This folder is no longer available.');
}

export async function expandGroup(
  db: SQLiteDatabase,
  id: string | null,
  expanded: boolean,
) {
  if (id === null) {
    await db.runAsync(
      'UPDATE routine_preferences SET my_routines_expanded = ? WHERE id = 1',
      expanded ? 1 : 0,
    );
  } else {
    await db.runAsync(
      'UPDATE routine_folders SET expanded = ?, updated_at = ? WHERE id = ?',
      expanded ? 1 : 0,
      Date.now(),
      id,
    );
  }
}

export function createRoutine(db: SQLiteDatabase, name: string) {
  return routineWrite(db, async () => {
    const clean = validName(name);
    const row = await db.getFirstAsync<{ position: number }>(
      'SELECT COUNT(*) AS position FROM routines WHERE folder_id IS NULL AND archived = 0',
    );
    const id = randomUUID();
    const now = Date.now();
    await db.runAsync(
      'INSERT INTO routines (id, name, position, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
      id,
      clean,
      row?.position ?? 0,
      now,
      now,
    );
    await expandGroup(db, null, true);
    return id;
  });
}

export function renameRoutine(db: SQLiteDatabase, id: string, name: string) {
  return routineWrite(db, async () => {
    const clean = validName(name);
    const source = await requireRoutine(db, id);
    if (source.name === clean) return;
    await db.runAsync(
      'UPDATE routines SET name = ?, revision = revision + 1, updated_at = ? WHERE id = ?',
      clean,
      Date.now(),
      id,
    );
  });
}

export function duplicateRoutine(db: SQLiteDatabase, sourceId: string) {
  return routineWrite(db, async () => {
    const source = await requireRoutine(db, sourceId);
    const id = randomUUID();
    const now = Date.now();
    await db.runAsync(
      'UPDATE routines SET position = position + 1 WHERE folder_id IS ? AND archived = 0 AND position > ?',
      source.folderId,
      source.position,
    );
    await db.runAsync(
      'INSERT INTO routines (id, name, folder_id, position, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
      id,
      `${source.name} (Copy)`,
      source.folderId,
      source.position + 1,
      now,
      now,
    );
    return id;
  });
}

export function deleteRoutine(db: SQLiteDatabase, id: string) {
  return routineWrite(db, async () => {
    const source = await requireRoutine(db, id);
    await db.runAsync(
      'UPDATE routines SET archived = 1, revision = revision + 1, updated_at = ? WHERE id = ?',
      Date.now(),
      id,
    );
    await db.runAsync(
      'UPDATE routines SET position = position - 1 WHERE folder_id IS ? AND archived = 0 AND position > ?',
      source.folderId,
      source.position,
    );
  });
}

export function moveRoutine(
  db: SQLiteDatabase,
  id: string,
  folderId: string | null,
  index: number,
) {
  return routineWrite(db, async () => {
    if (!Number.isSafeInteger(index) || index < 0)
      throw new Error('Choose a valid position.');
    const source = await requireRoutine(db, id);
    await requireFolder(db, folderId);
    const destination = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM routines WHERE folder_id IS ? AND archived = 0 AND id != ?',
      folderId,
      id,
    );
    if (index > (destination?.count ?? 0))
      throw new Error('Choose a valid position.');
    if (source.folderId === folderId && source.position === index) return;
    await db.runAsync(
      'UPDATE routines SET position = position - 1 WHERE folder_id IS ? AND archived = 0 AND position > ? AND id != ?',
      source.folderId,
      source.position,
      id,
    );
    await db.runAsync(
      'UPDATE routines SET position = position + 1 WHERE folder_id IS ? AND archived = 0 AND position >= ? AND id != ?',
      folderId,
      index,
      id,
    );
    await db.runAsync(
      'UPDATE routines SET folder_id = ?, position = ?, revision = revision + 1, updated_at = ? WHERE id = ?',
      folderId,
      index,
      Date.now(),
      id,
    );
    await expandGroup(db, folderId, true);
  });
}
