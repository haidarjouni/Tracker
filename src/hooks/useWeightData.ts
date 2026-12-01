import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { listMeasurements, type Measurement } from '@/db/measurements';
import { getGoal } from '@/db/settings';
import type { Goal } from '@/lib/goal';
import { hideSplashOnce } from '@/ui/splash';

type State = { status: 'loading' | 'ready' | 'error'; entries: Measurement[]; goal: Goal | null };

async function read(db: SQLiteDatabase): Promise<State> {
  const entries = await listMeasurements(db, 'weight');
  const goal = await getGoal(db);
  return { status: 'ready', entries, goal };
}

export function useWeightData(): State & { reload(): Promise<void> } {
  const db = useSQLiteContext();
  const [state, setState] = useState<State>({ status: 'loading', entries: [], goal: null });

  // The splash waits for the first dashboard read (success or error), capped in the root layout.
  const load = () => {
    const t0 = Date.now();
    console.log('TIMING load start', t0);
    return read(db).finally(() => console.log('TIMING load end', Date.now() - t0))
      .then(setState, () => setState((s) => ({ ...s, status: 'error' })))
      .finally(hideSplashOnce);
  };

  useEffect(() => {
    // first read only; later reads come from saves and undo through reload()
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { ...state, reload: load };
}
