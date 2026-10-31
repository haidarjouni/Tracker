import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useMemo, useState } from 'react';

import { historyDates, shiftDate } from './model';
import { getBodyRange, getEarliestBodyDate } from './repository';
import type { BodyRecord } from './types';

export function useBodyHistory(today: string, revision: number) {
  const db = useSQLiteContext();
  const [count, setCount] = useState(30);
  const [earliest, setEarliest] = useState<string | null>(null);
  const [records, setRecords] = useState<BodyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    void Promise.all([
      getEarliestBodyDate(db),
      getBodyRange(db, shiftDate(today, -(count - 1)), today),
    ])
      .then(([start, rows]) => {
        if (active) {
          setEarliest(start);
          setRecords(rows);
          setError(false);
        }
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [db, today, revision, count, retry]);

  const dates = useMemo(
    () => historyDates(today, earliest, count),
    [today, earliest, count],
  );
  const byDate = useMemo(
    () => new Map(records.map((record) => [record.date, record])),
    [records],
  );
  const hasMore =
    !!earliest && dates.length > 0 && dates[dates.length - 1] > earliest;
  return {
    dates,
    byDate,
    loading,
    error,
    hasMore,
    loadMore: () => {
      if (!loading && !error && hasMore) {
        setLoading(true);
        setCount((value) => value + 30);
      }
    },
    retry: () => {
      setLoading(true);
      setError(false);
      setRetry((value) => value + 1);
    },
  };
}
