import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useRef, useState } from 'react';

import {
  deleteRoutine,
  duplicateRoutine,
  getRoutine,
  renameRoutine,
} from './repository';
import type { Routine } from './types';

export function useRoutine(id: string) {
  const db = useSQLiteContext();
  const [routine, setRoutine] = useState<Routine | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const active = useRef(false);
  const generation = useRef(0);
  const writing = useRef(false);

  const reload = useCallback(async () => {
    const token = ++generation.current;
    if (active.current) {
      setLoading(true);
      setError('');
    }
    try {
      const next = await getRoutine(db, id);
      if (active.current && generation.current === token) setRoutine(next);
    } catch {
      if (active.current && generation.current === token)
        setError('Couldn’t load this routine. Try again.');
    } finally {
      if (active.current && generation.current === token) setLoading(false);
    }
  }, [db, id]);

  useFocusEffect(
    useCallback(() => {
      active.current = true;
      setRoutine(null);
      void reload();
      return () => {
        active.current = false;
        generation.current += 1;
      };
    }, [reload]),
  );

  async function perform<T>(operation: () => Promise<T>) {
    if (writing.current) throw new Error('A change is already being saved.');
    writing.current = true;
    const token = ++generation.current;
    if (active.current) {
      setSaving(true);
      setLoading(false);
      setError('');
    }
    try {
      const result = await operation();
      if (active.current && token === generation.current) await reload();
      return result;
    } catch (cause) {
      if (active.current && token === generation.current)
        setError('Couldn’t save this change. Try again.');
      throw cause;
    } finally {
      writing.current = false;
      if (active.current) setSaving(false);
    }
  }

  return {
    routine,
    loading,
    saving,
    error,
    reload,
    rename: (name: string) => perform(() => renameRoutine(db, id, name)),
    duplicate: () => perform(() => duplicateRoutine(db, id)),
    remove: () => perform(() => deleteRoutine(db, id)),
  };
}
