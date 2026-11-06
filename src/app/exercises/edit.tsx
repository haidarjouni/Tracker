import { useLocalSearchParams } from 'expo-router';

import CustomExerciseScreen from '@/features/exercises/screens/CustomExerciseScreen';

export default function EditExerciseRoute() {
  const { id, name } = useLocalSearchParams<{ id?: string; name?: string }>();
  const exerciseId = typeof id === 'string' ? id : undefined;
  return (
    <CustomExerciseScreen
      key={exerciseId ?? 'new'}
      id={exerciseId}
      initialName={typeof name === 'string' ? name : ''}
    />
  );
}
