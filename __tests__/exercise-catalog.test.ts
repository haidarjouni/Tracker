import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import {
  bundledExercises,
  catalogRevision,
} from '@/features/exercises/catalog';
import manifest from '@/features/exercises/catalog/manifest.json';
import mappings from '@/features/exercises/catalog/tracking-modes.json';
import { trackingModes } from '@/features/exercises/types';

it('ships at least 400 complete uniquely identified exercises from a pinned source', () => {
  expect(bundledExercises.length).toBeGreaterThanOrEqual(400);
  expect(bundledExercises).toHaveLength(manifest.includedCount);
  expect(catalogRevision).toMatch(/^[0-9a-f]{40}$/);
  expect(new Set(bundledExercises.map((exercise) => exercise.id)).size).toBe(
    bundledExercises.length,
  );
  for (const exercise of bundledExercises) {
    expect(exercise.id).toMatch(/^repdb:/);
    expect(exercise.name.trim()).not.toBe('');
    expect(exercise.equipment).toBeTruthy();
    expect(exercise.primaryMuscle).toBeTruthy();
    expect(exercise.instructions.length).toBeGreaterThan(0);
    expect(exercise.instructions.every((step) => step.trim().length > 0)).toBe(
      true,
    );
    expect(exercise.assetKey).toBeTruthy();
  }
});

it('has one primary and no repeated or primary-as-secondary muscle', () => {
  for (const exercise of bundledExercises) {
    expect(typeof exercise.primaryMuscle).toBe('string');
    expect(exercise.secondaryMuscles).not.toContain(exercise.primaryMuscle);
    expect(new Set(exercise.secondaryMuscles).size).toBe(
      exercise.secondaryMuscles.length,
    );
  }
  expect(
    bundledExercises.some((exercise) => exercise.secondaryMuscles.length === 0),
  ).toBe(true);
});

it('records an explicit tracking mode for every bundled identity with all eight modes represented', () => {
  const mapping = mappings as Record<string, string>;
  expect(new Set(bundledExercises.map((exercise) => exercise.mode))).toEqual(
    new Set(trackingModes),
  );
  for (const exercise of bundledExercises) {
    expect(trackingModes).toContain(exercise.mode);
    expect(mapping[exercise.id.replace(/^repdb:/, '')]).toBe(exercise.mode);
  }
});

it('ships genuine local static WebP images and thumbnails matching the pinned manifest', () => {
  const imageHashes = manifest.images as Record<string, string>;
  for (const exercise of bundledExercises) {
    const key = exercise.assetKey!;
    const full = readFileSync(
      resolve(__dirname, '../assets/exercises', `${key}.webp`),
    );
    const thumbnail = readFileSync(
      resolve(__dirname, '../assets/exercises/thumbs', `${key}.webp`),
    );
    expect(full.subarray(0, 4).toString()).toBe('RIFF');
    expect(full.subarray(8, 12).toString()).toBe('WEBP');
    expect(thumbnail.subarray(0, 4).toString()).toBe('RIFF');
    expect(createHash('sha256').update(full).digest('hex')).toBe(
      imageHashes[key],
    );
    expect(full.includes(Buffer.from('ANIM'))).toBe(false);
  }
});

it('bundles source licensing and attribution alongside the app assets', () => {
  expect(existsSync(resolve(__dirname, '../assets/exercises/LICENSE.md'))).toBe(
    true,
  );
  const readme = readFileSync(resolve(__dirname, '../README.md'), 'utf8');
  expect(readme).toMatch(/Exercise data by \[?RepDB/);
});
