import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import {
  isDirty,
  isEmptyRecord,
  localDate,
  recordDraft,
  validateDraft,
} from './model';
import {
  getBodyRecord,
  getUnitSystem,
  saveBodyRecord,
  saveUnitSystem,
} from './repository';
import type { BodyDraft, BodyErrors, BodyRecord, UnitSystem } from './types';

function confirmDelete(): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      'Delete this day’s record?',
      'All saved measurements for this date will be removed.',
      [
        {
          text: 'Keep editing',
          style: 'cancel',
          onPress: () => resolve(false),
        },
        {
          text: 'Delete record',
          style: 'destructive',
          onPress: () => resolve(true),
        },
      ],
      { cancelable: false },
    );
  });
}

export function useBodyEditor(initialDate = localDate()) {
  const db = useSQLiteContext();
  const [openingDate] = useState(initialDate);
  const [date, setDate] = useState(initialDate);
  const [unit, setUnit] = useState<UnitSystem>('metric');
  const [record, setRecord] = useState<BodyRecord | null>(null);
  const [draft, setDraft] = useState<BodyDraft>(() =>
    recordDraft(null, 'metric'),
  );
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<BodyErrors>({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [revision, setRevision] = useState(0);
  const operation = useRef(false);
  const prompting = useRef(false);
  const loadId = useRef(0);
  const dirty = !loading && !loadError && isDirty(draft, record, unit);

  const read = useCallback(
    async (nextDate: string, id: number) => {
      try {
        const [nextRecord, nextUnit] = await Promise.all([
          getBodyRecord(db, nextDate),
          getUnitSystem(db),
        ]);
        if (id !== loadId.current) return;
        setRecord(nextRecord);
        setUnit(nextUnit);
        setDraft(recordDraft(nextRecord, nextUnit));
      } catch {
        if (id === loadId.current) setLoadError(true);
      } finally {
        if (id === loadId.current) {
          operation.current = false;
          setLoading(false);
        }
      }
    },
    [db],
  );

  const load = useCallback(
    async (nextDate: string) => {
      const id = ++loadId.current;
      operation.current = true;
      setLoading(true);
      setLoadError(false);
      setDate(nextDate);
      setError('');
      setErrors({});
      setNotice('');
      await read(nextDate, id);
    },
    [read],
  );

  useEffect(() => {
    const requests = loadId;
    operation.current = true;
    void read(openingDate, ++requests.current);
    return () => {
      requests.current++;
    };
  }, [read, openingDate]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  function edit(key: keyof BodyDraft, text: string) {
    if (operation.current || prompting.current) return;
    setDraft((current) => ({ ...current, [key]: text }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setError('');
    setNotice('');
  }

  async function save(): Promise<boolean> {
    if (operation.current || loadError) return false;
    setError('');
    let result: ReturnType<typeof validateDraft>;
    try {
      result = validateDraft(date, draft, record, unit);
    } catch {
      setError('Choose today or a past date.');
      return false;
    }
    setErrors(result.errors);
    if (Object.keys(result.errors).length) return false;
    operation.current = true;
    setSaving(true);
    try {
      const empty = isEmptyRecord(result.record);
      if (empty && record && !(await confirmDelete())) return false;
      await saveBodyRecord(db, result.record);
      const saved = empty ? null : result.record;
      setRecord(saved);
      setDraft(recordDraft(saved, unit));
      setRevision((value) => value + 1);
      setNotice(empty ? 'Record removed.' : 'Measurements saved.');
      return true;
    } catch {
      setError(
        'Couldn’t save your measurements. Your edits are still here. Try again.',
      );
      return false;
    } finally {
      operation.current = false;
      setSaving(false);
    }
  }

  function requestChange(proceed: () => void) {
    if (operation.current || prompting.current) return;
    if (!dirty) {
      proceed();
      return;
    }
    prompting.current = true;
    Alert.alert(
      'Save your changes?',
      'You have unsaved measurements for this date.',
      [
        {
          text: 'Keep editing',
          style: 'cancel',
          onPress: () => {
            prompting.current = false;
          },
        },
        {
          text: 'Discard',
          style: 'destructive',
          onPress: () => {
            prompting.current = false;
            setDraft(recordDraft(record, unit));
            setErrors({});
            setError('');
            proceed();
          },
        },
        {
          text: 'Save',
          onPress: () => {
            void save().then((saved) => {
              prompting.current = false;
              if (saved) proceed();
            });
          },
        },
      ],
      { cancelable: false },
    );
  }

  async function switchUnit(next: UnitSystem) {
    operation.current = true;
    setSaving(true);
    setError('');
    try {
      // Read the committed record: a guard may have just saved the previous draft.
      const saved = await getBodyRecord(db, date);
      await saveUnitSystem(db, next);
      setUnit(next);
      setRecord(saved);
      setDraft(recordDraft(saved, next));
      setErrors({});
    } catch {
      setError('Couldn’t change units. Try again.');
    } finally {
      operation.current = false;
      setSaving(false);
    }
  }

  return {
    date,
    unit,
    record,
    draft,
    dirty,
    loading,
    loadError,
    saving,
    errors,
    error,
    notice,
    revision,
    edit,
    save,
    requestChange,
    load,
    switchUnit,
  };
}
