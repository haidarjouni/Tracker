import type { SQLiteDatabase } from 'expo-sqlite';

import {
  filterWeightPoints,
  getExercisePerformance,
  heaviestWeightPoints,
  supportsWeightTrend,
  weightValue,
  type CompletedExerciseSet,
  type WeightPoint,
} from '@/features/exercises/performance';

it('takes one maximum entered external load per completed workout and sorts by date', () => {
  const sets: CompletedExerciseSet[] = [
    { sessionId: 'later', completedAt: 2000, weightKg: 15, completed: true },
    { sessionId: 'earlier', completedAt: 1000, weightKg: 20, completed: true },
    { sessionId: 'later', completedAt: 2000, weightKg: 35, completed: true },
    { sessionId: 'earlier', completedAt: 1000, weightKg: 90, completed: false },
    {
      sessionId: 'missing',
      completedAt: 3000,
      weightKg: null,
      completed: true,
    },
  ];
  expect(heaviestWeightPoints(sets)).toEqual([
    { sessionId: 'earlier', completedAt: 1000, weightKg: 20 },
    { sessionId: 'later', completedAt: 2000, weightKg: 35 },
  ]);
  expect(sets[0].sessionId).toBe('later');
});

it('accepts zero external load and ignores invalid weight/time values', () => {
  expect(
    heaviestWeightPoints([
      { sessionId: 'zero', completedAt: 1000, weightKg: 0, completed: true },
      {
        sessionId: 'negative',
        completedAt: 1000,
        weightKg: -1,
        completed: true,
      },
      {
        sessionId: 'infinite',
        completedAt: 1000,
        weightKg: Infinity,
        completed: true,
      },
      { sessionId: 'invalid', completedAt: NaN, weightKg: 30, completed: true },
    ]),
  ).toEqual([{ sessionId: 'zero', completedAt: 1000, weightKg: 0 }]);
});

it.each([
  'weight_reps',
  'weighted_bodyweight',
  'weight_duration',
  'weight_distance',
] as const)('permits the heaviest-external-weight graph for %s', (mode) =>
  expect(supportsWeightTrend(mode)).toBe(true),
);
it.each([
  'bodyweight_reps',
  'assisted_bodyweight',
  'duration',
  'distance_duration',
] as const)('does not fabricate lifted weight for %s', (mode) =>
  expect(supportsWeightTrend(mode)).toBe(false),
);

it('filters by calendar range, excludes future records, and keeps chronological order', () => {
  const now = new Date(2026, 10, 6, 12).getTime();
  const point = (
    id: string,
    year: number,
    month: number,
    day: number,
  ): WeightPoint => ({
    sessionId: id,
    completedAt: new Date(year, month, day, 12).getTime(),
    weightKg: 40,
  });
  const points = [
    point('new', 2026, 10, 1),
    point('old', 2025, 8, 1),
    point('boundary', 2026, 7, 6),
    point('future', 2026, 10, 7),
  ];
  expect(filterWeightPoints(points, '3m', now).map((p) => p.sessionId)).toEqual(
    ['boundary', 'new'],
  );
  expect(
    filterWeightPoints(points, 'year', now).map((p) => p.sessionId),
  ).toEqual(['boundary', 'new']);
  expect(
    filterWeightPoints(points, 'all', now).map((p) => p.sessionId),
  ).toEqual(['old', 'boundary', 'new']);
});

it('clamps a three-month cutoff when the target month has fewer days', () => {
  const now = new Date(2026, 4, 31, 12).getTime();
  const points: WeightPoint[] = [
    {
      sessionId: 'boundary',
      completedAt: new Date(2026, 1, 28, 12).getTime(),
      weightKg: 20,
    },
    {
      sessionId: 'before',
      completedAt: new Date(2026, 1, 27, 12).getTime(),
      weightKg: 20,
    },
  ];
  expect(filterWeightPoints(points, '3m', now).map((p) => p.sessionId)).toEqual(
    ['boundary'],
  );
});

it('converts display units without changing stored kilograms', () => {
  expect(weightValue(25, 'kg')).toBe(25);
  expect(weightValue(25, 'lb')).toBeCloseTo(55.1155655, 5);
  expect(weightValue(0, 'lb')).toBe(0);
});

it('supplies no fabricated workout data before logging is implemented', async () => {
  await expect(
    getExercisePerformance({} as SQLiteDatabase, 'repdb:bench-press'),
  ).resolves.toEqual([]);
});
