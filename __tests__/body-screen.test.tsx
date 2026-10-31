import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { Alert, Button } from 'react-native';
import { usePreventRemove } from 'expo-router';
import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';

import {
  NavigationGuardProvider,
  useNavigationGuard,
} from '@/components/ui/NavigationGuard';
import { localDate, shiftDate } from '@/features/body/model';
import * as repository from '@/features/body/repository';
import BodyScreen from '@/features/body/screens/BodyScreen';
import type { BodyRecord } from '@/features/body/types';
import { AppThemeProvider } from '@/theme/AppThemeProvider';
import Storage from 'expo-sqlite/kv-store';

jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: { getItem: jest.fn(), setItem: jest.fn() },
}));

// The first screen render initializes React Native's virtualized list modules.
jest.setTimeout(20_000);

const mockNavigation = {
  canGoBack: () => true,
  goBack: jest.fn(),
  dispatch: jest.fn(),
};
jest.mock('expo-router', () => ({
  useNavigation: () => mockNavigation,
  useFocusEffect: (effect: () => void | (() => void)) =>
    jest
      .requireActual<typeof import('react')>('react')
      .useEffect(effect, [effect]),
  usePreventRemove: jest.fn(),
}));
jest.mock('@expo/ui/community/datetime-picker', () => ({
  DateTimePicker: () => null,
}));
jest.mock('expo-sqlite', () => ({ useSQLiteContext: jest.fn() }));
jest.mock('@/features/body/repository');
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);

const repo = jest.mocked(repository);
const db = {} as SQLiteDatabase;
let saved: BodyRecord | null;
let alert: jest.SpyInstance;

function NavigationProbe({ leave }: { leave: () => void }) {
  const guard = useNavigationGuard();
  return <Button title="Switch tab" onPress={() => guard.leave(leave)} />;
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(Storage.getItem).mockResolvedValue(null);
  jest.mocked(Storage.setItem).mockResolvedValue(undefined);
  saved = null;
  jest.mocked(useSQLiteContext).mockReturnValue(db);
  repo.getBodyRecord.mockImplementation(async () => saved);
  repo.getUnitSystem.mockResolvedValue('metric');
  repo.getEarliestBodyDate.mockResolvedValue(shiftDate(localDate(), -2));
  repo.getBodyRange.mockResolvedValue([]);
  repo.saveBodyRecord.mockImplementation(async (_, record) => {
    saved = record;
  });
  alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});

it.each([
  ['2', 2000, '2k'],
  ['20', 20000, '20k'],
  ['800', 800, '0.8k'],
  ['1000', 1000, '1k'],
])('previews and saves %s as %i steps', async (input, total, shorthand) => {
  await render(
    <NavigationGuardProvider>
      <BodyScreen />
    </NavigationGuardProvider>,
  );
  await fireEvent.changeText(
    screen.getByLabelText('Daily steps (steps)'),
    input,
  );
  expect(
    screen.getByText(
      `${shorthand} steps (${total.toLocaleString('en-US')} total)`,
    ),
  ).toBeTruthy();
  await fireEvent.press(
    screen.getByRole('button', { name: 'Save measurements' }),
  );
  await waitFor(() => expect(saved?.steps).toBe(total));
});

it('switches light and dark mode without discarding a measurement draft', async () => {
  await render(
    <AppThemeProvider>
      <NavigationGuardProvider>
        <BodyScreen />
      </NavigationGuardProvider>
    </AppThemeProvider>,
  );
  const toggle = screen.getByRole('switch', { name: 'Dark mode' });
  expect(toggle.props.accessibilityState.checked).toBe(false);
  await fireEvent.changeText(screen.getByLabelText('Weight (kg)'), '80');
  await fireEvent.press(toggle);
  await waitFor(() =>
    expect(
      screen.getByRole('switch', { name: 'Dark mode' }).props.accessibilityState
        .checked,
    ).toBe(true),
  );
  expect(screen.getByLabelText('Weight (kg)').props.value).toBe('80');
  expect(Storage.setItem).toHaveBeenCalledWith('tracker.theme', 'dark');
  expect(alert).not.toHaveBeenCalled();
});
afterEach(() => alert.mockRestore());

it('renders optional inputs, empty history days, and saves a steps-only record', async () => {
  await render(
    <NavigationGuardProvider>
      <BodyScreen />
    </NavigationGuardProvider>,
  );
  expect(screen.getByLabelText('Weight (kg)')).toBeTruthy();
  expect(screen.getByLabelText('Waist (cm)')).toBeTruthy();
  expect(screen.getAllByText('No entry')).toHaveLength(3);
  await fireEvent.changeText(screen.getByLabelText('Daily steps (steps)'), '0');
  await fireEvent.press(
    screen.getByRole('button', { name: 'Save measurements' }),
  );
  await waitFor(() =>
    expect(saved).toEqual({
      date: localDate(),
      weightKg: null,
      waistCm: null,
      steps: 0,
    }),
  );
  expect(screen.getByText('Measurements saved.')).toBeTruthy();
});

it('routes a tab change through the editor popup and saves before leaving', async () => {
  const leave = jest.fn();
  await render(
    <NavigationGuardProvider>
      <BodyScreen />
      <NavigationProbe leave={leave} />
    </NavigationGuardProvider>,
  );
  await fireEvent.changeText(screen.getByLabelText('Weight (kg)'), '80');
  await fireEvent.press(screen.getByRole('button', { name: 'Switch tab' }));
  expect(leave).not.toHaveBeenCalled();
  expect(alert.mock.calls[0][0]).toBe('Save your changes?');
  const save = alert.mock.calls[0][2].find(
    (button: { text: string }) => button.text === 'Save',
  );
  await act(() => save.onPress());
  await waitFor(() => expect(leave).toHaveBeenCalledTimes(1));
  expect(saved?.weightKg).toBe(80);
});

it('keeps the selected date when canceling an unsaved-date change', async () => {
  await render(
    <NavigationGuardProvider>
      <BodyScreen />
    </NavigationGuardProvider>,
  );
  await fireEvent.changeText(screen.getByLabelText('Waist (cm)'), '90');
  await fireEvent.press(screen.getByRole('button', { name: 'Previous day' }));
  const keep = alert.mock.calls[0][2].find(
    (button: { text: string }) => button.text === 'Keep editing',
  );
  await act(() => keep.onPress());
  expect(screen.getByLabelText(`Choose date, ${localDate()}`)).toBeTruthy();
  expect(screen.getByLabelText('Waist (cm)').props.value).toBe('90');
  expect(repo.saveBodyRecord).not.toHaveBeenCalled();
});

it('loads earlier days from the history scroller without replacing a measurement draft', async () => {
  const today = localDate();
  repo.getEarliestBodyDate.mockResolvedValue(shiftDate(today, -60));
  await render(
    <NavigationGuardProvider>
      <BodyScreen />
    </NavigationGuardProvider>,
  );
  await fireEvent.changeText(screen.getByLabelText('Weight (kg)'), '80');
  await fireEvent(screen.getByLabelText('Daily history'), 'endReached');
  await waitFor(() =>
    expect(repo.getBodyRange).toHaveBeenCalledWith(
      db,
      shiftDate(today, -59),
      today,
    ),
  );
  expect(screen.getByLabelText('Weight (kg)').props.value).toBe('80');
  expect(repo.saveBodyRecord).not.toHaveBeenCalled();
});

it('resumes a blocked SDK 58 navigation action only after saving', async () => {
  await render(
    <NavigationGuardProvider>
      <BodyScreen />
    </NavigationGuardProvider>,
  );
  await fireEvent.changeText(screen.getByLabelText('Weight (kg)'), '80');
  const prevention = jest.mocked(usePreventRemove).mock.lastCall;
  expect(prevention?.[0]).toBe(true);
  const repeat = jest.fn();
  await act(() =>
    prevention?.[1]?.({ data: { action: { type: 'GO_BACK' } }, repeat }),
  );
  expect(repeat).not.toHaveBeenCalled();
  const save = alert.mock.calls[0][2].find(
    (button: { text: string }) => button.text === 'Save',
  );
  await act(() => save.onPress());
  await waitFor(() => expect(repeat).toHaveBeenCalledTimes(1));
  expect(saved?.weightKg).toBe(80);
  expect(jest.mocked(usePreventRemove).mock.lastCall?.[0]).toBe(false);
});
