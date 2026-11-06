import { fireEvent, render, screen } from '@testing-library/react-native';

import { ExerciseImage } from '@/features/exercises/components/ExerciseImage';
import { ExerciseWeightChart } from '@/features/exercises/components/ExerciseWeightChart';
import { loggingHelp } from '@/features/exercises/loggingHelp';
import type { Exercise } from '@/features/exercises/types';
import type { WeightPoint } from '@/features/exercises/performance';

jest.mock('@/features/exercises/catalog/assets', () => ({
  exerciseAssets: { demo: 42 },
}));
jest.mock('@/features/exercises/photos', () => ({
  photoUri: (path: string | null) =>
    path ? `file:///private/${path}` : undefined,
}));
jest.mock('@/theme/AppThemeProvider', () => ({
  useAppTheme: () => ({
    colors: { accent: '#2563EB', border: { default: '#E1E5EA' } },
  }),
}));

const exercise: Exercise = {
  id: 'repdb:curl',
  name: 'Standing Curl',
  equipment: 'dumbbell',
  mode: 'weight_reps',
  primaryMuscle: 'biceps_brachii',
  secondaryMuscles: ['forearms'],
  instructions: ['Curl slowly.'],
  assetKey: 'demo',
  photoPath: null,
  isCustom: false,
  archived: false,
  unit: null,
  isUnilateral: false,
};
const now = new Date(2026, 10, 6, 12).getTime();
const points: WeightPoint[] = [
  {
    sessionId: 'old',
    completedAt: new Date(2025, 0, 1, 12).getTime(),
    weightKg: 10,
  },
  {
    sessionId: 'first',
    completedAt: new Date(2026, 9, 1, 12).getTime(),
    weightKg: 20,
  },
  {
    sessionId: 'last',
    completedAt: new Date(2026, 10, 1, 12).getTime(),
    weightKg: 30,
  },
];

it('shows a truthful graph empty state with range controls and no sample measurements', async () => {
  await render(<ExerciseWeightChart points={[]} unit="kg" now={now} />);
  expect(screen.getByText('No weight history yet')).toBeTruthy();
  expect(screen.getByRole('radio', { name: '3 months' })).toBeChecked();
  expect(screen.queryByRole('image')).toBeNull();
  await fireEvent.press(screen.getByRole('radio', { name: 'All time' }));
  expect(screen.getByRole('radio', { name: 'All time' })).toBeChecked();
  expect(screen.getByText('No weight history yet')).toBeTruthy();
});

it('supports accessible point inspection, range changes, and display-unit conversion', async () => {
  const view = await render(
    <ExerciseWeightChart points={points} unit="kg" now={now} />,
  );
  expect(
    screen.getByRole('image', { name: /2 workouts.*Selected 30.0 kg/ }),
  ).toBeTruthy();
  expect(
    screen.getByRole('button', { name: 'Next workout weight' }),
  ).toBeDisabled();
  await fireEvent.press(
    screen.getByRole('button', { name: 'Previous workout weight' }),
  );
  expect(screen.getByRole('image', { name: /Selected 20.0 kg/ })).toBeTruthy();
  expect(
    screen.getByRole('button', { name: 'Previous workout weight' }),
  ).toBeDisabled();
  await fireEvent.press(screen.getByRole('radio', { name: 'All time' }));
  expect(
    screen.getByRole('image', { name: /3 workouts.*Selected 30.0 kg/ }),
  ).toBeTruthy();
  await view.rerender(
    <ExerciseWeightChart points={points} unit="lb" now={now} />,
  );
  expect(screen.getByRole('image', { name: /Selected 66.1 lb/ })).toBeTruthy();
  expect(points[2].weightKg).toBe(30);
});

it('keeps the exercise readable if a bundled illustration fails to decode', async () => {
  await render(<ExerciseImage exercise={exercise} large />);
  await fireEvent(
    screen.getByLabelText('Standing Curl static illustration'),
    'error',
  );
  expect(screen.getByText('Standing Curl')).toBeTruthy();
  expect(
    screen.getByLabelText('Image unavailable for Standing Curl'),
  ).toBeTruthy();
});

it('uses initials for custom exercises without a photo', async () => {
  await render(
    <ExerciseImage
      exercise={{ ...exercise, assetKey: null, isCustom: true }}
    />,
  );
  expect(screen.getByText('SC')).toBeTruthy();
});

it('explains total barbell load, both dumbbells, and single-dumbbell actual load separately', () => {
  expect(loggingHelp({ ...exercise, equipment: 'barbell' }).body).toMatch(
    /bar and all plates/,
  );
  expect(loggingHelp(exercise).body).toMatch(/left hand.*right hand.*20 kg/);
  expect(loggingHelp({ ...exercise, isUnilateral: true }).body).toMatch(
    /one 10 kg dumbbell, record 10 kg/,
  );
});

it('does not treat bodyweight or assistance as external lifted weight in logging help', () => {
  const bodyweight = loggingHelp({
    ...exercise,
    equipment: 'bodyweight',
    mode: 'bodyweight_reps',
  });
  expect(bodyweight.body).toMatch(/repetitions only/i);
  const assisted = loggingHelp({
    ...exercise,
    equipment: 'machine',
    mode: 'assisted_bodyweight',
  });
  expect(assisted.body).toMatch(/never treated as lifted weight/i);
});
