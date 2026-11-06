import data from './exercises.json';
import manifest from './manifest.json';
import type { Exercise } from '../types';

export type BundledExercise = Omit<
  Exercise,
  'isCustom' | 'archived' | 'unit' | 'photoPath'
>;

export const bundledExercises = data as BundledExercise[];
export const catalogVersion = manifest.catalogVersion;
export const catalogRevision = manifest.revision;
