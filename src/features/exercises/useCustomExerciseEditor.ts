import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import { getExercise } from './repository';
import { validateCustomExercise } from './model';
import { pickExercisePhoto } from './photos';
import { saveExerciseWithPhoto, type PhotoChange } from './saveWithPhoto';
import type { CustomExerciseInput } from './types';

function emptyDraft(name: string): CustomExerciseInput {
  return {
    name,
    equipment: '',
    mode: 'weight_reps',
    primaryMuscle: '',
    secondaryMuscles: [],
    instructions: [],
    photoPath: null,
    isUnilateral: false,
  };
}

export function useCustomExerciseEditor(initialId?: string, initialName = '') {
  const db = useSQLiteContext();
  const [id, setId] = useState(initialId);
  const [draft, setDraft] = useState(() => emptyDraft(initialName));
  const [baseline, setBaseline] = useState(() => emptyDraft(initialName));
  const [photo, setPhoto] = useState<PhotoChange>({ kind: 'keep' });
  const [loading, setLoading] = useState(Boolean(initialId));
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [picking, setPicking] = useState(false);
  const [saved, setSaved] = useState(false);
  const busy = useRef(false);
  const prompting = useRef(false);
  const mounted = useRef(true);
  const dirty =
    photo.kind !== 'keep' || JSON.stringify(draft) !== JSON.stringify(baseline);

  const read = useCallback(async () => {
    if (!initialId) return;
    try {
      const exercise = await getExercise(db, initialId);
      if (!exercise?.isCustom || exercise.archived)
        throw new Error('This custom exercise is not available for editing.');
      const value: CustomExerciseInput = {
        name: exercise.name,
        equipment: exercise.equipment,
        mode: exercise.mode,
        primaryMuscle: exercise.primaryMuscle,
        secondaryMuscles: exercise.secondaryMuscles,
        instructions: exercise.instructions,
        photoPath: exercise.photoPath,
        isUnilateral: exercise.isUnilateral,
      };
      if (mounted.current) {
        setId(initialId);
        setDraft(value);
        setBaseline(value);
        setPhoto({ kind: 'keep' });
      }
    } catch {
      if (mounted.current)
        setLoadError('Could not open this custom exercise. Try again.');
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, [db, initialId]);
  const load = useCallback(() => {
    setLoading(true);
    setLoadError('');
    return read();
  }, [read]);
  useEffect(() => {
    mounted.current = true;
    // Hydrate from SQLite asynchronously; initial loading state is set above.
    void Promise.resolve().then(read);
    return () => {
      mounted.current = false;
    };
  }, [read]);

  function edit<K extends keyof CustomExerciseInput>(
    field: K,
    value: CustomExerciseInput[K],
  ) {
    if (busy.current || loading || loadError || prompting.current) return;
    setDraft((current) => ({ ...current, [field]: value }));
    setSaved(false);
    setError('');
  }

  async function pickPhoto() {
    if (busy.current) return;
    busy.current = true;
    setPicking(true);
    setError('');
    try {
      const asset = await pickExercisePhoto();
      if (asset && mounted.current) {
        setPhoto({ kind: 'replace', asset });
        setSaved(false);
      }
    } catch {
      if (mounted.current)
        setError(
          'Could not open that photo. Your exercise is unchanged. Choose another photo or save without it.',
        );
    } finally {
      busy.current = false;
      if (mounted.current) setPicking(false);
    }
  }

  function removePhoto() {
    if (busy.current) return;
    setPhoto(draft.photoPath ? { kind: 'remove' } : { kind: 'keep' });
    setError('');
    setSaved(false);
  }

  async function save(): Promise<boolean> {
    if (busy.current || loading || loadError) return false;
    setError('');
    try {
      validateCustomExercise(draft);
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : 'Check the exercise fields.',
      );
      return false;
    }
    busy.current = true;
    setSaving(true);
    try {
      const result = await saveExerciseWithPhoto(db, draft, id, photo);
      const committed = {
        ...draft,
        name: draft.name.trim(),
        photoPath: result.photoPath,
      };
      setId(result.id);
      setDraft(committed);
      setBaseline(committed);
      if (result.photoSaved) setPhoto({ kind: 'keep' });
      setError(result.photoError);
      setSaved(!result.photoError);
      return !result.photoError;
    } catch {
      setError(
        'Could not save your exercise. Your edits are still here. Try Save again.',
      );
      return false;
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  function requestChange(proceed: () => void) {
    if (busy.current || prompting.current) return;
    if (!dirty) {
      proceed();
      return;
    }
    prompting.current = true;
    Alert.alert(
      'Discard changes?',
      'Your custom exercise has unsaved changes.',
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
            setDraft(baseline);
            setPhoto({ kind: 'keep' });
            proceed();
          },
        },
      ],
      { cancelable: false },
    );
  }

  return {
    id,
    draft,
    photo,
    dirty,
    loading,
    loadError,
    error,
    saving,
    picking,
    saved,
    load,
    edit,
    pickPhoto,
    removePhoto,
    save,
    requestChange,
  };
}
