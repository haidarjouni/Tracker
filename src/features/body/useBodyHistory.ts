import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useMemo, useState } from 'react';

import { historyDates, shiftDate } from './model';
import { getBodyRange, getEarliestBodyDate } from './repository';
import type { BodyRecord } from './types';

export function useBodyHistory(today: string, revision: number) {
  const db = useSQLiteContext();
  const [count, setCount] = useState(30);
  const [retry, setRetry] = useState(0);
  const [result, setResult] = useState({
    records: [] as BodyRecord[],
    earliest: null as string | null,
    key: '',
    error: false,
  });
  const key = `${today}-${revision}-${count}-${retry}`;
  const loading = result.key !== key;
  const error = !loading && result.error;

  useEffect(() => {
    let active = true;
    void Promise.all([
      getEarliestBodyDate(db),
      getBodyRange(db, shiftDate(today, -(count - 1)), today),
    ])
      .then(([earliest, records]) => {
        if (active) setResult({ earliest, records, key, error: false });
      })
      .catch(() => {
        if (active) setResult((current) => ({ ...current, key, error: true }));
      });
    return () => {
      active = false;
    };
  }, [db, today, count, key]);

  const dates = useMemo(
    () => historyDates(today, result.earliest, count),
    [today, result.earliest, count],
  );
  const byDate = useMemo(
    () => new Map(result.records.map((record) => [record.date, record])),
    [result.records],
  );
  const hasMore =
    !!result.earliest &&
    dates.length > 0 &&
    dates[dates.length - 1] > result.earliest;
  return {
    dates,
    byDate,
    loading,
    error,
    hasMore,
    loadMore: () => {
      if (!loading && !error && hasMore) setCount((value) => value + 30);
    },
    retry: () => setRetry((value) => value + 1),
  };
}
