import type { Routine, RoutineGroup } from './types';

export type RoutineRow =
  | { key: string; type: 'group'; group: RoutineGroup }
  | { key: string; type: 'empty'; group: RoutineGroup }
  | { key: string; type: 'routine'; group: RoutineGroup; routine: Routine };

export type RowFrame = { key: string; y: number; height: number };

export function routineRows(groups: RoutineGroup[]): RoutineRow[] {
  return groups.flatMap((group) => {
    const key = group.id ?? 'default';
    const header: RoutineRow = { key: `group:${key}`, type: 'group', group };
    if (!group.expanded) return [header];
    return [
      header,
      ...group.routines.map((routine): RoutineRow => ({
        key: `routine:${routine.id}`,
        type: 'routine',
        group,
        routine,
      })),
      ...(group.routines.length
        ? []
        : [
            {
              key: `empty:${key}`,
              type: 'empty' as const,
              group,
            },
          ]),
    ];
  });
}

export function hitTest(frames: RowFrame[], y: number) {
  'worklet';
  let closest: RowFrame | null = null;
  let distance = Infinity;
  for (const frame of frames) {
    const next = Math.max(frame.y - y, y - frame.y - frame.height, 0);
    if (next < distance) {
      closest = frame;
      distance = next;
    }
  }
  if (!closest) return null;
  const after = y >= closest.y + closest.height / 2;
  return {
    key: closest.key,
    after,
    lineY: closest.y + (after ? closest.height : 0),
  };
}

export function moveDestination(
  rows: RoutineRow[],
  key: string,
  after: boolean,
  sourceId: string,
) {
  const row = rows.find((item) => item.key === key);
  if (!row) return null;
  if (row.type !== 'routine') return { folderId: row.group.id, index: 0 };
  if (row.routine.id === sourceId)
    return { folderId: row.group.id, index: row.routine.position };
  const remaining = row.group.routines.filter(
    (routine) => routine.id !== sourceId,
  );
  const index = remaining.findIndex((routine) => routine.id === row.routine.id);
  return { folderId: row.group.id, index: index + (after ? 1 : 0) };
}

export function edgeScrollStep(
  pointerY: number,
  height: number,
  offset: number,
  maximum: number,
  elapsedMs: number,
) {
  'worklet';
  const edge = Math.min(48, height / 4);
  const direction = pointerY < edge ? -1 : pointerY > height - edge ? 1 : 0;
  return Math.max(
    0,
    Math.min(
      maximum,
      offset + (direction * 420 * Math.min(elapsedMs, 32)) / 1000,
    ),
  );
}
