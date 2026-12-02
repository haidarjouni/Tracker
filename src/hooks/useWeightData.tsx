import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { createContext, use, useEffect, useRef, useState, type ReactNode } from 'react';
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

type Value = State & { reload(): Promise<void> };
const Ctx = createContext<Value | null>(null);

// One copy of the weight data for every tab, so a goal set in Settings is already on the Dashboard.
export function WeightDataProvider({ children }: { children: ReactNode }) {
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

  return <Ctx value={{ ...state, reload: load }}>{children}</Ctx>;
}

export function useWeightData(): Value {
  const v = use(Ctx);
  if (!v) throw new Error('useWeightData outside WeightDataProvider');
  return v;
}
