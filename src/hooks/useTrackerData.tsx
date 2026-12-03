import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { createContext, use, useEffect, useRef, useState, type ReactNode } from 'react';
import { listAllMeasurements, type Measurement, type MetricType } from '@/db/measurements';
import { DEFAULT_TARGET_STEPS, getGoal, getTargets, getWaistGoal } from '@/db/settings';
import type { Goal, WaistGoal } from '@/lib/goal';
import { hideSplashOnce } from '@/ui/splash';

type State = {
  status: 'loading' | 'ready' | 'error';
  entries: Record<MetricType, Measurement[]>;
  goal: Goal | null;
  waistGoal: WaistGoal | null;
  targetSteps: number;
};

const empty = (): Record<MetricType, Measurement[]> => ({ weight: [], waist: [], steps: [] });

async function read(db: SQLiteDatabase): Promise<State> {
  const rows = await listAllMeasurements(db);
  const goal = await getGoal(db);
  const waistGoal = await getWaistGoal(db);
  const { targetSteps } = await getTargets(db);
  // Rows come ordered by date, so each type's list stays date ASC.
  const entries = empty();
  for (const row of rows) entries[row.type].push(row);
  return { status: 'ready', entries, goal, waistGoal, targetSteps };
}

type Value = State & { reload(): Promise<void> };
const Ctx = createContext<Value | null>(null);

// One copy of all tracker data for every tab, so a goal set in Settings is already on the Dashboard.
export function TrackerDataProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [state, setState] = useState<State>({
    status: 'loading',
    entries: empty(),
    goal: null,
    waistGoal: null,
    targetSteps: DEFAULT_TARGET_STEPS,
  });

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

export function useTrackerData(): Value {
  const v = use(Ctx);
  if (!v) throw new Error('useTrackerData outside TrackerDataProvider');
  return v;
}
