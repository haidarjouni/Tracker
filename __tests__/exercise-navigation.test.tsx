import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import TabsLayout from '@/app/(tabs)/_layout';
import WorkoutsScreen from '@/features/workouts/screens/WorkoutsScreen';

jest.mock('expo-router', () => {
  const { Text, View } =
    jest.requireActual<typeof import('react-native')>('react-native');
  return {
    router: { push: jest.fn() },
    useFocusEffect: jest.fn(),
    Tabs: Object.assign(
      ({ children }: { children: import('react').ReactNode }) => (
        <View>{children}</View>
      ),
      {
        Screen: ({ options }: { options: { title?: string; href?: null } }) =>
          options.href === null ? null : (
            <Text accessibilityLabel={`Tab ${options.title}`}>
              {options.title}
            </Text>
          ),
      },
    ),
  };
});
jest.mock('@/features/workouts/useRoutines', () => ({
  useRoutines: () => ({ groups: [], loading: false, saving: false, error: '' }),
}));
jest.mock('@/features/workouts/components/RoutineList', () => ({
  RoutineList: ({ header }: { header: import('react').ReactNode }) => header,
}));
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);
jest.mock('@/theme/AppThemeProvider', () => ({
  useAppTheme: () => ({
    colors: jest.requireActual('@/theme/tokens.json').light,
  }),
}));

beforeEach(() => jest.clearAllMocks());

it('exposes only Today, Workout, and History in the approved order', async () => {
  await render(<TabsLayout />);
  expect(
    screen
      .getAllByLabelText(/^Tab /)
      .map((tab) => tab.props.accessibilityLabel),
  ).toEqual(['Tab Today', 'Tab Workout', 'Tab History']);
});

it('opens exercises from Explore, enables routine creation, and keeps workout logging disabled', async () => {
  await render(<WorkoutsScreen />);
  for (const label of ['Start Empty Workout']) {
    const control = screen.getByRole('button', { name: label });
    expect(control).toBeDisabled();
    await fireEvent.press(control);
  }
  expect(screen.getByRole('button', { name: 'New Routine' })).toBeEnabled();
  expect(
    screen.getByRole('button', { name: 'Create routine folder' }),
  ).toBeEnabled();
  expect(router.push).not.toHaveBeenCalled();
  expect(
    screen.queryByRole('button', { name: 'Switch workout view' }),
  ).toBeNull();
  expect(screen.getByText(/coming later/i)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Explore' }));
  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/exercises');
});

it('keeps organization accessible from the workout header and restores creation on Done', async () => {
  await render(<WorkoutsScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Organize' }));
  expect(
    screen.getByRole('button', { name: 'Done' }).props.accessibilityState,
  ).toMatchObject({ selected: true });
  expect(screen.getByRole('button', { name: 'New Routine' })).toBeDisabled();
  expect(
    screen.getByRole('button', { name: 'Create routine folder' }),
  ).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Explore' })).toBeEnabled();
  await fireEvent.press(screen.getByRole('button', { name: 'Done' }));
  expect(
    screen.getByRole('button', { name: 'Organize' }).props.accessibilityState,
  ).toMatchObject({ selected: false });
  expect(screen.getByRole('button', { name: 'New Routine' })).toBeEnabled();
  expect(
    screen.getByRole('button', { name: 'Create routine folder' }),
  ).toBeEnabled();
});
