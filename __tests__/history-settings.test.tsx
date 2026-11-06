import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { router } from 'expo-router';
import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import Storage from 'expo-sqlite/kv-store';

import HistoryScreen from '@/features/body/screens/HistoryScreen';
import SettingsScreen from '@/features/settings/screens/SettingsScreen';
import { localDate, shiftDate } from '@/features/body/model';
import * as repository from '@/features/body/repository';
import { AppThemeProvider } from '@/theme/AppThemeProvider';

let mockFocused = true;
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useFocusEffect: (effect: () => void | (() => void)) => {
    const React = jest.requireActual<typeof import('react')>('react');
    React.useEffect(() => {
      if (mockFocused) return effect();
    }, [effect, mockFocused]);
  },
}));
jest.mock('expo-sqlite', () => ({ useSQLiteContext: jest.fn() }));
jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: { getItem: jest.fn(), setItem: jest.fn() },
}));
jest.mock('@/features/body/repository');
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);
const repo = jest.mocked(repository);
const db = {} as SQLiteDatabase;
const today = localDate();
beforeEach(() => {
  jest.clearAllMocks();
  mockFocused = true;
  jest.mocked(useSQLiteContext).mockReturnValue(db);
  jest.mocked(Storage.getItem).mockResolvedValue(null);
  jest.mocked(Storage.setItem).mockResolvedValue(undefined);
  repo.getUnitSystem.mockResolvedValue('metric');
  repo.saveUnitSystem.mockResolvedValue(undefined);
  repo.getEarliestBodyDate.mockResolvedValue(shiftDate(today, -60));
  repo.getBodyRange.mockResolvedValue([
    { date: today, weightKg: 80, waistCm: null, steps: null },
  ]);
});

it('opens saved or unlogged dates and loads history beyond the first month', async () => {
  await render(<HistoryScreen />);
  await fireEvent.press(
    screen.getByRole('button', { name: new RegExp('Edit Today,') }),
  );
  expect(router.push).toHaveBeenCalledWith({
    pathname: '/measurements',
    params: { date: today },
  });
  await fireEvent.press(
    screen.getByRole('button', { name: /Edit Yesterday,/ }),
  );
  expect(router.push).toHaveBeenLastCalledWith({
    pathname: '/measurements',
    params: { date: shiftDate(today, -1) },
  });
  await fireEvent(screen.getByLabelText('Daily history'), 'endReached');
  await waitFor(() =>
    expect(repo.getBodyRange).toHaveBeenCalledWith(
      db,
      shiftDate(today, -59),
      today,
    ),
  );
});

it('refreshes history and persisted units after returning from another screen', async () => {
  const view = await render(<HistoryScreen />);
  expect(screen.getByText('80 kg')).toBeTruthy();
  mockFocused = false;
  await view.rerender(<HistoryScreen />);
  repo.getUnitSystem.mockResolvedValue('imperial');
  repo.getBodyRange.mockResolvedValue([
    { date: today, weightKg: 79, waistCm: null, steps: null },
  ]);
  mockFocused = true;
  await view.rerender(<HistoryScreen />);
  await waitFor(() => expect(screen.getByText('174.17 lb')).toBeTruthy());
  expect(screen.queryByText('80 kg')).toBeNull();
});

it('offers logging for empty history and a retry after read failure', async () => {
  repo.getEarliestBodyDate.mockResolvedValue(null);
  repo.getBodyRange.mockResolvedValue([]);
  await render(<HistoryScreen />);
  expect(screen.getByText(/No measurements yet/)).toBeTruthy();
  await fireEvent.press(screen.getByText('Log measurements'));
  expect(router.push).toHaveBeenCalledWith({
    pathname: '/measurements',
    params: { date: today },
  });
});

it('changes appearance and units through their existing persistence', async () => {
  await render(
    <AppThemeProvider>
      <SettingsScreen />
    </AppThemeProvider>,
  );
  await fireEvent.press(screen.getByRole('radio', { name: 'Dark' }));
  expect(Storage.setItem).toHaveBeenCalledWith('tracker.theme', 'dark');
  await fireEvent.press(
    screen.getByRole('radio', { name: 'Imperial · lb, in' }),
  );
  expect(repo.saveUnitSystem).toHaveBeenCalledWith(db, 'imperial');
  expect(
    screen.getByRole('radio', { name: 'Imperial · lb, in' }),
  ).toBeChecked();
});

it('retains committed units after save failure and supports retry', async () => {
  repo.saveUnitSystem.mockRejectedValueOnce(new Error('Disk full'));
  await render(
    <AppThemeProvider>
      <SettingsScreen />
    </AppThemeProvider>,
  );
  await fireEvent.press(
    screen.getByRole('radio', { name: 'Imperial · lb, in' }),
  );
  expect(screen.getByText('Couldn’t change units. Try again.')).toBeTruthy();
  expect(screen.getByRole('radio', { name: 'Metric · kg, cm' })).toBeChecked();
  await fireEvent.press(screen.getByText('Retry units'));
  await fireEvent.press(
    screen.getByRole('radio', { name: 'Imperial · lb, in' }),
  );
  expect(
    screen.getByRole('radio', { name: 'Imperial · lb, in' }),
  ).toBeChecked();
});

it('does not show history in guessed units when their preference cannot be read', async () => {
  repo.getUnitSystem.mockRejectedValueOnce(new Error('Locked'));
  await render(<HistoryScreen />);
  expect(screen.getByText('Couldn’t load measurement units.')).toBeTruthy();
  expect(screen.queryByText('80 kg')).toBeNull();
  await fireEvent.press(screen.getByText('Retry units'));
  expect(screen.getByText('80 kg')).toBeTruthy();
});
