import type { SQLiteDatabase } from 'expo-sqlite';

import type { Exercise } from './types';

export type WeightPoint = {
  sessionId: string;
  completedAt: number;
  weightKg: number;
};
export type WeightRange = '3m' | 'year' | 'all';
// completedAt is the containing workout's completion instant for every set.
export type CompletedExerciseSet = {
  sessionId: string;
  completedAt: number;
  weightKg: number | null;
  completed: boolean;
};

export function supportsWeightTrend(mode: Exercise['mode']) {
  return [
    'weight_reps',
    'weighted_bodyweight',
    'weight_duration',
    'weight_distance',
  ].includes(mode);
}

export function heaviestWeightPoints(
  sets: readonly CompletedExerciseSet[],
): WeightPoint[] {
  const sessions = new Map<string, WeightPoint>();
  for (const set of sets) {
    if (
      !set.completed ||
      set.weightKg === null ||
      !Number.isFinite(set.weightKg) ||
      set.weightKg < 0 ||
      !Number.isFinite(set.completedAt)
    )
      continue;
    const previous = sessions.get(set.sessionId);
    if (!previous || set.weightKg > previous.weightKg)
      sessions.set(set.sessionId, {
        sessionId: set.sessionId,
        completedAt: set.completedAt,
        weightKg: set.weightKg,
      });
  }
  return [...sessions.values()].sort(
    (a, b) =>
      a.completedAt - b.completedAt || a.sessionId.localeCompare(b.sessionId),
  );
}

export function filterWeightPoints(
  points: readonly WeightPoint[],
  range: WeightRange,
  now: number,
): WeightPoint[] {
  const cutoff = new Date(now);
  if (range !== 'all') {
    const day = cutoff.getDate();
    cutoff.setDate(1);
    if (range === '3m') cutoff.setMonth(cutoff.getMonth() - 3);
    else cutoff.setFullYear(cutoff.getFullYear() - 1);
    const lastDay = new Date(
      cutoff.getFullYear(),
      cutoff.getMonth() + 1,
      0,
    ).getDate();
    cutoff.setDate(Math.min(day, lastDay));
  }
  return points
    .filter(
      (point) =>
        Number.isFinite(point.completedAt) &&
        Number.isFinite(point.weightKg) &&
        point.weightKg >= 0 &&
        point.completedAt <= now &&
        (range === 'all' || point.completedAt >= cutoff.getTime()),
    )
    .sort(
      (a, b) =>
        a.completedAt - b.completedAt || a.sessionId.localeCompare(b.sessionId),
    );
}

export function weightValue(weightKg: number, unit: 'kg' | 'lb') {
  return unit === 'lb' ? weightKg * 2.2046226218 : weightKg;
}

// Workout persistence is a later phase. This boundary deliberately returns no
// records until completed sessions can supply real, explicitly completed sets.
export async function getExercisePerformance(
  _db: SQLiteDatabase,
  _exerciseId: string,
): Promise<WeightPoint[]> {
  return [];
}
