import {
  edgeScrollStep,
  hitTest,
  moveDestination,
  routineRows,
} from '@/features/workouts/dragGeometry';
import type { RoutineGroup } from '@/features/workouts/types';

const groups: RoutineGroup[] = [
  {
    id: null,
    name: 'My Routines',
    expanded: true,
    position: -1,
    routines: ['Push', 'Pull', 'Legs'].map((name, position) => ({
      id: name.toLowerCase(),
      name,
      folderId: null,
      position,
    })),
  },
  { id: 'empty', name: 'Empty', expanded: true, position: 0, routines: [] },
  {
    id: 'closed',
    name: 'Closed',
    expanded: false,
    position: 1,
    routines: [{ id: 'other', name: 'Other', folderId: 'closed', position: 0 }],
  },
];

it('flattens one list with stable group/card/empty keys and retains collapsed headers', () => {
  expect(routineRows(groups).map((row) => [row.key, row.type])).toEqual([
    ['group:default', 'group'],
    ['routine:push', 'routine'],
    ['routine:pull', 'routine'],
    ['routine:legs', 'routine'],
    ['group:empty', 'group'],
    ['empty:empty', 'empty'],
    ['group:closed', 'group'],
  ]);
  expect(
    routineRows(groups).find((row) => row.key === 'group:closed')?.group
      .routines,
  ).toHaveLength(1);
});

it('hit-tests row halves and nearby gaps without requiring fixed row heights', () => {
  const frames = [
    { key: 'short', y: 20, height: 40 },
    { key: 'large', y: 80, height: 200 },
  ];
  expect(hitTest([], 30)).toBeNull();
  expect(hitTest(frames, 0)).toEqual({ key: 'short', after: false, lineY: 20 });
  expect(hitTest(frames, 39)).toEqual({
    key: 'short',
    after: false,
    lineY: 20,
  });
  expect(hitTest(frames, 40)).toEqual({ key: 'short', after: true, lineY: 60 });
  expect(hitTest(frames, 76)).toEqual({
    key: 'large',
    after: false,
    lineY: 80,
  });
  expect(hitTest(frames, 300)).toEqual({
    key: 'large',
    after: true,
    lineY: 280,
  });
});

it('calculates before/after positions after removing the moving card', () => {
  const rows = routineRows(groups);
  expect(moveDestination(rows, 'routine:push', false, 'legs')).toEqual({
    folderId: null,
    index: 0,
  });
  expect(moveDestination(rows, 'routine:push', true, 'legs')).toEqual({
    folderId: null,
    index: 1,
  });
  expect(moveDestination(rows, 'routine:legs', false, 'push')).toEqual({
    folderId: null,
    index: 1,
  });
  expect(moveDestination(rows, 'routine:legs', true, 'push')).toEqual({
    folderId: null,
    index: 2,
  });
  expect(moveDestination(rows, 'routine:pull', false, 'pull')).toEqual({
    folderId: null,
    index: 1,
  });
});

it('accepts empty/collapsed group targets and rejects stale target keys', () => {
  const rows = routineRows(groups);
  expect(moveDestination(rows, 'empty:empty', false, 'pull')).toEqual({
    folderId: 'empty',
    index: 0,
  });
  expect(moveDestination(rows, 'group:closed', true, 'pull')).toEqual({
    folderId: 'closed',
    index: 0,
  });
  expect(moveDestination(rows, 'missing', true, 'pull')).toBeNull();
  const expanded = routineRows(
    groups.map((group) => ({ ...group, expanded: true })),
  );
  expect(moveDestination(expanded, 'routine:other', true, 'pull')).toEqual({
    folderId: 'closed',
    index: 1,
  });
});

it('scrolls only at viewport edges and clamps to content bounds after long frames', () => {
  expect(edgeScrollStep(250, 500, 100, 1000, 16)).toBe(100);
  expect(edgeScrollStep(0, 500, 100, 1000, 16)).toBeLessThan(100);
  expect(edgeScrollStep(500, 500, 100, 1000, 16)).toBeGreaterThan(100);
  expect(edgeScrollStep(0, 500, 2, 1000, 16)).toBe(0);
  expect(edgeScrollStep(500, 500, 998, 1000, 16)).toBe(1000);
  expect(edgeScrollStep(500, 500, 100, 1000, 10000)).toBeCloseTo(113.44);
  expect(edgeScrollStep(50, 100, 100, 1000, 16)).toBe(100);
});
