import { bundledExercises } from './catalog';
import { trackingModes, type CustomExerciseInput } from './types';

const labels: Record<string, string> = {
  bodyweight: 'Bodyweight',
  pectoralis_major: 'Chest',
  latissimus_dorsi: 'Lats',
  biceps_brachii: 'Biceps',
  triceps_brachii: 'Triceps',
  rectus_abdominis: 'Abdominals',
  transverse_abdominis: 'Deep abdominals',
  erector_spinae: 'Lower back',
  rhomboids: 'Upper back',
  trapezius: 'Traps',
  gluteus_maximus: 'Glutes',
  gluteus_medius: 'Side glutes',
  gastrocnemius: 'Calves',
  soleus: 'Soleus',
  anterior_deltoid: 'Front shoulders',
  lateral_deltoid: 'Side shoulders',
  posterior_deltoid: 'Rear shoulders',
  infraspinatus_teres_minor: 'Rear rotator cuff',
  pull_up_bar: 'Pull-up bar',
  ez_bar: 'EZ bar',
  bosu_ball: 'Balance dome',
};

export function labelFor(code: string) {
  return (
    labels[code] ??
    code.replace(/_/g, ' ').replace(/^./, (letter) => letter.toUpperCase())
  );
}

function options(codes: string[]) {
  return [...new Set(codes)]
    .map((value) => ({ value, label: labelFor(value) }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

export const equipmentOptions = options(
  bundledExercises.map((e) => e.equipment),
);
export const muscleOptions = options(
  bundledExercises.flatMap((e) => [e.primaryMuscle, ...e.secondaryMuscles]),
);
export const trackingModeOptions = [
  { value: 'weight_reps', label: 'Weight + reps' },
  { value: 'bodyweight_reps', label: 'Bodyweight reps' },
  { value: 'weighted_bodyweight', label: 'Weighted bodyweight' },
  { value: 'assisted_bodyweight', label: 'Assisted bodyweight' },
  { value: 'duration', label: 'Duration' },
  { value: 'weight_duration', label: 'Weight + duration' },
  { value: 'distance_duration', label: 'Distance + duration' },
  { value: 'weight_distance', label: 'Weight + distance' },
] as const;

export function validateCustomExercise(
  input: CustomExerciseInput,
): CustomExerciseInput {
  if (!input.name.trim()) throw new Error('Enter an exercise name.');
  if (!equipmentOptions.some((option) => option.value === input.equipment))
    throw new Error('Choose equipment.');
  if (!trackingModes.includes(input.mode))
    throw new Error('Choose a tracking mode.');
  if (!muscleOptions.some((option) => option.value === input.primaryMuscle))
    throw new Error('Choose one primary muscle.');
  if (new Set(input.secondaryMuscles).size !== input.secondaryMuscles.length)
    throw new Error('Choose each secondary muscle only once.');
  if (input.secondaryMuscles.includes(input.primaryMuscle))
    throw new Error('The primary muscle cannot also be a secondary muscle.');
  if (
    input.secondaryMuscles.some(
      (muscle) => !muscleOptions.some((option) => option.value === muscle),
    )
  )
    throw new Error('Choose valid secondary muscles.');
  if (
    input.photoPath !== null &&
    !/^exercise-photos\/[\w-]+\.jpg$/.test(input.photoPath)
  )
    throw new Error('Choose a valid exercise photo.');
  return {
    ...input,
    name: input.name.trim(),
    instructions: input.instructions.map((step) => step.trim()).filter(Boolean),
    secondaryMuscles: [...input.secondaryMuscles],
  };
}
