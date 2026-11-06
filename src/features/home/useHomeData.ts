import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { getUnitSystem } from '@/features/body/repository';
import type { BodyRecord, UnitSystem } from '@/features/body/types';
import { useLocalToday } from '@/features/body/useLocalToday';

import { getHomeMeasurements } from './repository';

type HomeData = {
  records: BodyRecord[];
  unit: UnitSystem;
  loading: boolean;
  error: boolean;
  revision: number;
};

export function useHomeData() {
  const db = useSQLiteContext();
  const today = useLocalToday();
  const request = useRef(0);
  const focused = useRef(false);
  const [data, setData] = useState<HomeData>({
    records: [],
    unit: 'metric',
    loading: true,
    error: false,
    revision: 0,
  });

  const reload = useCallback(async () => {
    if (!focused.current) return;
    const id = ++request.current;
    setData((current) => ({ ...current, loading: true, error: false }));
    try {
      const [records, unit] = await Promise.all([
        getHomeMeasurements(db, today),
        getUnitSystem(db),
      ]);
      if (id !== request.current) return;
      setData((current) => ({
        records,
        unit,
        loading: false,
        error: false,
        revision: current.revision + 1,
      }));
    } catch {
      if (id === request.current) {
        setData((current) => ({ ...current, loading: false, error: true }));
      }
    }
  }, [db, today]);

  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      void reload();
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') void reload();
      });
      return () => {
        focused.current = false;
        request.current++;
        subscription.remove();
      };
    }, [reload]),
  );

  return { ...data, today, reload };
}
