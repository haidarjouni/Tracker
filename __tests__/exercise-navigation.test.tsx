import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import TabsLayout from '@/app/(tabs)/_layout';
import WorkoutsScreen from '@/features/workouts/screens/WorkoutsScreen';

jest.mock('expo-router', () => {
  const { Text, View } =
    jest.requireActual<typeof import('react-native')>('react-native');
  return {
    router: { push: jest.fn() },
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

it('opens exercises from Explore and clearly disables future workout actions', async () => {
  await render(<WorkoutsScreen />);
  for (const label of [
    'Start Empty Workout',
    'New Routine',
    'Create routine folder',
  ]) {
    const control = screen.getByRole('button', { name: label });
    expect(control).toBeDisabled();
    await fireEvent.press(control);
  }
  expect(router.push).not.toHaveBeenCalled();
  expect(
    screen.queryByRole('button', { name: 'Switch workout view' }),
  ).toBeNull();
  expect(screen.getByText(/coming later/i)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Explore' }));
  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/exercises');
});
