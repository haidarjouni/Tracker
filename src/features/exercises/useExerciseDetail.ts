import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useRef, useState } from 'react';

import { getUnitSystem } from '@/features/body/repository';
import { getExercisePerformance, type WeightPoint } from './performance';
import { getExercise, recordExerciseView } from './repository';
import type { Exercise } from './types';

export function useExerciseDetail(id: string) {
  const db = useSQLiteContext();
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [points, setPoints] = useState<WeightPoint[]>([]);
  const [defaultUnit, setDefaultUnit] = useState<'kg' | 'lb'>('kg');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const generation = useRef(0);
  const currentId = useRef(id);
  const load = useCallback(async () => {
    const token = ++generation.current;
    if (currentId.current !== id) {
      currentId.current = id;
      setExercise(null);
      setPoints([]);
    }
    setLoading(true);
    setError('');
    try {
      const [item, unit, performance] = await Promise.all([
        getExercise(db, id),
        getUnitSystem(db),
        getExercisePerformance(db, id),
      ]);
      if (generation.current !== token) return;
      setExercise(item ?? null);
      setDefaultUnit(unit === 'imperial' ? 'lb' : 'kg');
      setPoints(performance);
      if (item) {
        try {
          await recordExerciseView(db, id);
        } catch {
          if (generation.current === token)
            setError(
              'Exercise loaded, but Recently Viewed could not be updated. Retry to save it.',
            );
        }
      }
    } catch {
      if (generation.current === token)
        setError('Couldn’t load exercise details. Try again.');
    } finally {
      if (generation.current === token) setLoading(false);
    }
  }, [db, id]);
  useFocusEffect(
    useCallback(() => {
      void load();
      return () => {
        generation.current += 1;
      };
    }, [load]),
  );
  return {
    db,
    exercise,
    setExercise,
    points,
    defaultUnit,
    loading,
    error,
    reload: load,
  };
}
