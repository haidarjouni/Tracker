import { randomUUID } from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import {
  expandGroup,
  requireFolder,
  routineWrite,
  validName,
} from './routineWrites';

export function createFolder(db: SQLiteDatabase, name: string) {
  return routineWrite(db, async () => {
    const clean = validName(name);
    const row = await db.getFirstAsync<{ position: number }>(
      'SELECT COUNT(*) AS position FROM routine_folders',
    );
    const id = randomUUID();
    const now = Date.now();
    await db.runAsync(
      'INSERT INTO routine_folders (id, name, position, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
      id,
      clean,
      row?.position ?? 0,
      now,
      now,
    );
    return id;
  });
}

export function renameFolder(db: SQLiteDatabase, id: string, name: string) {
  return routineWrite(db, async () => {
    const clean = validName(name);
    if (id === null) throw new Error('My Routines cannot be renamed.');
    await requireFolder(db, id);
    await db.runAsync(
      'UPDATE routine_folders SET name = ?, updated_at = ? WHERE id = ?',
      clean,
      Date.now(),
      id,
    );
  });
}

export function deleteFolder(db: SQLiteDatabase, id: string) {
  return routineWrite(db, async () => {
    if (id === null) throw new Error('My Routines cannot be deleted.');
    await requireFolder(db, id);
    const folder = await db.getFirstAsync<{ position: number }>(
      'SELECT position FROM routine_folders WHERE id = ?',
      id,
    );
    const destination = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM routines WHERE folder_id IS NULL AND archived = 0',
    );
    await db.runAsync(
      'UPDATE routines SET folder_id = NULL, position = position + ?, revision = revision + 1, updated_at = ? WHERE folder_id = ? AND archived = 0',
      destination?.count ?? 0,
      Date.now(),
      id,
    );
    await db.runAsync('DELETE FROM routine_folders WHERE id = ?', id);
    await db.runAsync(
      'UPDATE routine_folders SET position = position - 1 WHERE position > ?',
      folder!.position,
    );
    await expandGroup(db, null, true);
  });
}

export function setExpanded(
  db: SQLiteDatabase,
  id: string | null,
  expanded: boolean,
) {
  return routineWrite(db, async () => {
    if (typeof expanded !== 'boolean')
      throw new Error('Choose a valid expansion state.');
    await requireFolder(db, id);
    await expandGroup(db, id, expanded);
  });
}
