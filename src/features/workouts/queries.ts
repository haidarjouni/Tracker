import type { SQLiteDatabase } from 'expo-sqlite';

import { databaseWrite } from '@/db/writes';
import type { Routine, RoutineGroup } from './types';

const columns = 'id, name, folder_id AS folderId, position';

export function readRoutine(db: SQLiteDatabase, id: string) {
  return db.getFirstAsync<Routine>(
    `SELECT ${columns} FROM routines WHERE id = ? AND archived = 0`,
    id,
  );
}

export function getRoutine(db: SQLiteDatabase, id: string) {
  return databaseWrite(db, async () => (await readRoutine(db, id)) ?? null);
}

export function listRoutineGroups(db: SQLiteDatabase) {
  // Queue the whole snapshot behind commits, rather than reading halfway through a move.
  return databaseWrite(db, async (): Promise<RoutineGroup[]> => {
    const folders = await db.getAllAsync<{
      id: string;
      name: string;
      position: number;
      expanded: number;
    }>(
      'SELECT id, name, position, expanded FROM routine_folders ORDER BY position, id',
    );
    const routines = await db.getAllAsync<Routine>(
      `SELECT ${columns} FROM routines WHERE archived = 0 ORDER BY position, id`,
    );
    const preference = await db.getFirstAsync<{ expanded: number }>(
      'SELECT my_routines_expanded AS expanded FROM routine_preferences WHERE id = 1',
    );
    const groups: RoutineGroup[] = [
      {
        id: null,
        name: 'My Routines',
        position: -1,
        expanded: preference?.expanded !== 0,
        routines: [],
      },
      ...folders.map((folder) => ({
        ...folder,
        expanded: folder.expanded === 1,
        routines: [],
      })),
    ];
    const byId = new Map(groups.map((group) => [group.id, group]));
    for (const routine of routines)
      byId.get(routine.folderId)?.routines.push(routine);
    return groups;
  });
}
