import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useRef, useState } from 'react';

import * as repository from './repository';
import type { RoutineGroup } from './types';

export function useRoutines() {
  const db = useSQLiteContext();
  const [groups, setGroups] = useState<RoutineGroup[]>([]);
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
      const next = await repository.listRoutineGroups(db);
      if (active.current && token === generation.current) setGroups(next);
    } catch {
      if (active.current && token === generation.current)
        setError('Couldn’t load routines. Try again.');
    } finally {
      if (active.current && token === generation.current) setLoading(false);
    }
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      active.current = true;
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
      // A failed refresh must not turn a committed create into a retry/duplicate.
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
    groups,
    loading,
    saving,
    error,
    reload,
    createRoutine: (name: string) =>
      perform(() => repository.createRoutine(db, name)),
    createFolder: (name: string) =>
      perform(async () => {
        await repository.createFolder(db, name);
      }),
    renameRoutine: (id: string, name: string) =>
      perform(() => repository.renameRoutine(db, id, name)),
    duplicateRoutine: (id: string) =>
      perform(() => repository.duplicateRoutine(db, id)),
    deleteRoutine: (id: string) =>
      perform(() => repository.deleteRoutine(db, id)),
    renameFolder: (id: string, name: string) =>
      perform(() => repository.renameFolder(db, id, name)),
    deleteFolder: (id: string) =>
      perform(() => repository.deleteFolder(db, id)),
    setExpanded: (id: string | null, expanded: boolean) =>
      perform(() => repository.setExpanded(db, id, expanded)),
    moveRoutine: (id: string, folderId: string | null, index: number) =>
      perform(() => repository.moveRoutine(db, id, folderId, index)),
  };
}
