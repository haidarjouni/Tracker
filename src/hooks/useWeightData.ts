import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';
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
  // Only the latest request lands; a failed reload keeps data that is already shown.
  const latest = useRef(0);
  const load = () => {
    const id = ++latest.current;
    return read(db)
      .then(
        (next) => id === latest.current && setState(next),
        () => id === latest.current && setState((s) => (s.status === 'ready' ? s : { ...s, status: 'error' })),
      )
      .then(hideSplashOnce);
  };

  useEffect(() => {
    // first read only; later reads come from saves and undo through reload()
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { ...state, reload: load };
}
