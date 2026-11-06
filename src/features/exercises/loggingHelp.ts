import type { Exercise } from './types';

export function loggingHelp(exercise: Exercise) {
  const equipment = exercise.equipment.toLowerCase();
  if (exercise.mode === 'bodyweight_reps')
    return {
      title: 'How to log bodyweight exercises',
      body: 'Record repetitions only. Your body measurement is never copied into exercise load or workout volume.',
    };
  if (exercise.mode === 'assisted_bodyweight')
    return {
      title: 'How to log assistance',
      body: 'Record the assistance amount and completed repetitions. Assistance is tracked separately and is never treated as lifted weight.',
    };
  if (exercise.mode === 'duration' || exercise.mode === 'distance_duration')
    return {
      title: 'How to log this exercise',
      body:
        exercise.mode === 'duration'
          ? 'Record the time you actually perform this exercise. This movement does not require an exercise weight.'
          : 'Record the distance you actually cover and the duration. This movement does not require an exercise weight.',
    };
  if (equipment.includes('barbell') || equipment === 'ez_bar')
    return {
      title: 'How to log barbell exercises',
      body: 'Log the total weight being lifted, including the bar and all plates. A 20 kg bar with a 10 kg plate on each side is 40 kg logged.',
    };
  if (equipment.includes('dumbbell'))
    return {
      title: 'How to log dumbbell exercises',
      body: 'Add together the dumbbells lifted during each repetition. A 10 kg dumbbell in the left hand plus a 10 kg dumbbell in the right hand is 20 kg logged. For a movement using just one 10 kg dumbbell, record 10 kg. The app never doubles your entered weight automatically.',
    };
  if (exercise.mode === 'weighted_bodyweight')
    return {
      title: 'How to log added weight',
      body: 'Log only the external weight you add, together with your repetitions. Do not include your body weight.',
    };
  return {
    title: 'How to log this exercise',
    body: 'Record the actual values for this exercise’s tracking mode. Enter the external load shown by your equipment where weight is required. Duration and distance are recorded separately; body weight is never inferred.',
  };
}
