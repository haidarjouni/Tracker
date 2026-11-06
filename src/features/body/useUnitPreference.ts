import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useRef, useState } from 'react';

import { getUnitSystem, saveUnitSystem } from './repository';
import type { UnitSystem } from './types';

export function useUnitPreference() {
  const db = useSQLiteContext();
  const [unit, setUnit] = useState<UnitSystem>('metric');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const active = useRef(false);
  const writing = useRef(false);
  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const next = await getUnitSystem(db);
      if (active.current) {
        setUnit(next);
        setRevision((value) => value + 1);
      }
    } catch {
      if (active.current) setError('Couldn’t load measurement units.');
    } finally {
      if (active.current) setLoading(false);
    }
  }, [db]);
  useFocusEffect(
    useCallback(() => {
      active.current = true;
      void reload();
      return () => {
        active.current = false;
      };
    }, [reload]),
  );

  async function save(next: UnitSystem) {
    if (loading || writing.current || next === unit) return;
    writing.current = true;
    setSaving(true);
    setError('');
    try {
      await saveUnitSystem(db, next);
      if (active.current) {
        setUnit(next);
        setRevision((value) => value + 1);
      }
    } catch {
      if (active.current) setError('Couldn’t change units. Try again.');
    } finally {
      writing.current = false;
      if (active.current) setSaving(false);
    }
  }
  return { unit, loading, saving, error, revision, reload, save };
}
