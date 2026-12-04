import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { toISODate } from '@/lib/dates';

// Local calendar day, recomputed when the app returns to the foreground (midnight rollover).
export function useToday(): string {
  const [today, setToday] = useState(() => toISODate(new Date()));
  useEffect(() => {
    // Re-runs when a hidden tab shows again: the app may have resumed while the listener was off.
    const sync = () => setToday(toISODate(new Date()));
    sync();
    const sub = AppState.addEventListener('change', (state) => state === 'active' && sync());
    return () => sub.remove();
  }, []);
  return today;
}
