export const trackingModes = [
  'weight_reps',
  'bodyweight_reps',
  'weighted_bodyweight',
  'assisted_bodyweight',
  'duration',
  'weight_duration',
  'distance_duration',
  'weight_distance',
] as const;

export type TrackingMode = (typeof trackingModes)[number];
export type ExerciseUnit = 'kg' | 'lb';

export type Exercise = {
  id: string;
  name: string;
  equipment: string;
  mode: TrackingMode;
  primaryMuscle: string;
  secondaryMuscles: string[];
  instructions: string[];
  assetKey: string | null;
  photoPath: string | null;
  isCustom: boolean;
  archived: boolean;
  unit: ExerciseUnit | null;
  isUnilateral: boolean;
};

export type CustomExerciseInput = Pick<
  Exercise,
  | 'name'
  | 'equipment'
  | 'mode'
  | 'primaryMuscle'
  | 'secondaryMuscles'
  | 'instructions'
  | 'photoPath'
  | 'isUnilateral'
>;

export type ExerciseListItem = Exercise & {
  section: 'recent' | 'custom' | 'library';
};

export type ExerciseFilters = {
  query?: string;
  equipment?: string;
  muscle?: string;
  offset?: number;
  limit?: number;
};
