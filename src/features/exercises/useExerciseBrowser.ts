import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';

import { listExercises } from './repository';
import type { Exercise } from './types';

type Row = Exercise & { section: 'recent' | 'custom' | 'library' };
const PAGE_SIZE = 40;

export function useExerciseBrowser() {
  const db = useSQLiteContext();
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [equipment, setEquipment] = useState('');
  const [muscle, setMuscle] = useState('');
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hasMore, setHasMore] = useState(true);
  const request = useRef(0);
  const busy = useRef(false);
  const focused = useRef(false);
  const retained = useRef<Row[]>([]);
  const criteria = useRef('');
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 180);
    return () => clearTimeout(timer);
  }, [query]);
  const load = useCallback(
    async (offset: number, limit = PAGE_SIZE) => {
      const token = ++request.current;
      busy.current = true;
      setLoading(true);
      setError('');
      try {
        const next: Row[] = [];
        // Refresh all already-loaded rows in bounded pages, including after a
        // detail screen updates Recently Viewed ordering.
        while (next.length < limit) {
          const pageLimit = Math.min(PAGE_SIZE, limit - next.length);
          const page = await listExercises(db, {
            query: debouncedQuery,
            equipment: equipment || undefined,
            muscle: muscle || undefined,
            offset: offset + next.length,
            limit: pageLimit,
          });
          if (token !== request.current || !focused.current) return;
          next.push(...page);
          if (page.length < pageLimit) break;
        }
        if (token !== request.current || !focused.current) return;
        const merged =
          offset === 0
            ? next
            : [
                ...retained.current,
                ...next.filter(
                  (row) => !retained.current.some((item) => item.id === row.id),
                ),
              ];
        retained.current = merged;
        setRows(merged);
        setHasMore(next.length === limit);
      } catch {
        if (token === request.current && focused.current)
          setError('Couldn’t load exercises. Try again.');
      } finally {
        if (token === request.current) {
          busy.current = false;
          if (focused.current) setLoading(false);
        }
      }
    },
    [db, debouncedQuery, equipment, muscle],
  );
  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      const nextCriteria = JSON.stringify([debouncedQuery, equipment, muscle]);
      const sameCriteria = criteria.current === nextCriteria;
      criteria.current = nextCriteria;
      const limit = sameCriteria
        ? Math.max(PAGE_SIZE, retained.current.length)
        : PAGE_SIZE;
      if (!sameCriteria) {
        retained.current = [];
        setRows([]);
      }
      void load(0, limit);
      return () => {
        focused.current = false;
        request.current += 1;
        busy.current = false;
      };
    }, [debouncedQuery, equipment, muscle, load]),
  );
  return {
    query,
    setQuery,
    equipment,
    setEquipment,
    muscle,
    setMuscle,
    rows,
    loading,
    error,
    reload: () => load(0, Math.max(PAGE_SIZE, retained.current.length)),
    loadMore: () => {
      if (!busy.current && hasMore && !error) void load(rows.length);
    },
  };
}
