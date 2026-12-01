import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { toISODate } from '@/lib/dates';

// Local calendar day, recomputed when the app returns to the foreground (midnight rollover).
export function useToday(): string {
  const [today, setToday] = useState(() => toISODate(new Date()));
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') setToday(toISODate(new Date()));
    });
    return () => sub.remove();
  }, []);
  return today;
}
