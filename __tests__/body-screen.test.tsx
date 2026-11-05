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
import { SaveNotice, SaveNoticeProvider } from '@/components/ui/SaveNotice';
import { localDate, shiftDate } from '@/features/body/model';
import * as repository from '@/features/body/repository';
import BodyScreen from '@/features/body/screens/BodyScreen';
import type { BodyRecord } from '@/features/body/types';

// Allow React Native's first cold module initialization on Windows.
jest.setTimeout(20_000);

const mockNavigation = { canGoBack: jest.fn(() => true), goBack: jest.fn() };
const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
  router: { replace: (...args: unknown[]) => mockReplace(...args) },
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
let popup: jest.SpyInstance;
beforeEach(() => {
  jest.clearAllMocks();
  mockNavigation.canGoBack.mockReturnValue(true);
  saved = null;
  jest.mocked(useSQLiteContext).mockReturnValue(db);
  repo.getBodyRecord.mockImplementation(async () => saved);
  repo.getUnitSystem.mockResolvedValue('metric');
  repo.saveBodyRecord.mockImplementation(async (_, record) => {
    saved = record;
  });
  popup = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});
afterEach(() => popup.mockRestore());
async function mount(initialDate?: string) {
  return render(
    <NavigationGuardProvider>
      <SaveNoticeProvider>
        <BodyScreen initialDate={initialDate} />
        <SaveNotice />
      </SaveNoticeProvider>
    </NavigationGuardProvider>,
  );
}
function choose(text: string) {
  popup.mock.lastCall[2]
    .find((button: { text: string }) => button.text === text)
    .onPress();
}

it.each([
  ['2', 2000, '2k'],
  ['20', 20000, '20k'],
  ['800', 800, '0.8k'],
  ['0', 0, '0k'],
])(
  'previews and saves %s as %i steps, then returns once with feedback',
  async (input, total, shorthand) => {
    await mount();
    await fireEvent.changeText(
      screen.getByLabelText('Daily steps (steps)'),
      input,
    );
    expect(
      screen.getByText(
        `${shorthand} steps (${total.toLocaleString('en-US')} total)`,
      ),
    ).toBeTruthy();
    await fireEvent.press(screen.getByText('Save measurements'));
    await waitFor(() => expect(saved?.steps).toBe(total));
    expect(mockNavigation.goBack).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Measurements saved.')).toBeTruthy();
  },
);

it('shows shorthand guidance only while the steps field is focused', async () => {
  await mount();
  expect(screen.queryByText('2 = 2k; 20 = 20k; 800 = 0.8k')).toBeNull();
  await fireEvent(screen.getByLabelText('Daily steps (steps)'), 'focus');
  expect(screen.getByText('2 = 2k; 20 = 20k; 800 = 0.8k')).toBeTruthy();
  await fireEvent(screen.getByLabelText('Daily steps (steps)'), 'blur');
  expect(screen.queryByText('2 = 2k; 20 = 20k; 800 = 0.8k')).toBeNull();
});

it('opens the requested history date and retains edits when saving fails', async () => {
  const date = shiftDate(localDate(), -2);
  await mount(date);
  expect(repo.getBodyRecord).toHaveBeenCalledWith(db, date);
  repo.saveBodyRecord.mockRejectedValueOnce(new Error('Disk full'));
  await fireEvent.changeText(screen.getByLabelText('Weight (kg)'), '80');
  await fireEvent.press(screen.getByText('Save measurements'));
  expect(screen.getByText(/edits are still here/)).toBeTruthy();
  expect(screen.getByLabelText('Weight (kg)').props.value).toBe('80');
  expect(mockNavigation.goBack).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText('Save measurements'));
  expect(saved?.date).toBe(date);
  expect(mockNavigation.goBack).toHaveBeenCalledTimes(1);
});

it('keeps the selected date when canceling an unsaved date change', async () => {
  await mount();
  await fireEvent.changeText(screen.getByLabelText('Waist (cm)'), '90');
  await fireEvent.press(screen.getByLabelText('Previous day'));
  await act(() => choose('Keep editing'));
  expect(screen.getByLabelText(`Choose date, ${localDate()}`)).toBeTruthy();
  expect(screen.getByLabelText('Waist (cm)').props.value).toBe('90');
});

it('can save before changing date without also closing the editor', async () => {
  await mount();
  await fireEvent.changeText(screen.getByLabelText('Weight (kg)'), '80');
  await fireEvent.press(screen.getByLabelText('Previous day'));
  await act(() => choose('Save'));
  expect(
    screen.getByLabelText(`Choose date, ${shiftDate(localDate(), -1)}`),
  ).toBeTruthy();
  expect(mockNavigation.goBack).not.toHaveBeenCalled();
});

it('resumes a blocked stack Back only after saving and clearing the dirty draft', async () => {
  await mount();
  await fireEvent.changeText(screen.getByLabelText('Weight (kg)'), '80');
  const prevention = jest.mocked(usePreventRemove).mock.lastCall;
  expect(prevention?.[0]).toBe(true);
  const repeat = jest.fn();
  await act(() =>
    prevention?.[1]?.({ data: { action: { type: 'GO_BACK' } }, repeat }),
  );
  expect(repeat).not.toHaveBeenCalled();
  await act(() => choose('Save'));
  expect(repeat).toHaveBeenCalledTimes(1);
  expect(saved?.weightKg).toBe(80);
  expect(jest.mocked(usePreventRemove).mock.lastCall?.[0]).toBe(false);
  expect(mockNavigation.goBack).not.toHaveBeenCalled();
});

it('confirms deleting the last measurement and returns only after confirmation', async () => {
  saved = { date: localDate(), weightKg: 80, waistCm: null, steps: null };
  await mount();
  await fireEvent.changeText(screen.getByLabelText('Weight (kg)'), '');
  await fireEvent.press(screen.getByText('Save measurements'));
  expect(popup.mock.lastCall[0]).toBe('Delete this day’s record?');
  expect(mockNavigation.goBack).not.toHaveBeenCalled();
  await act(() => choose('Delete record'));
  expect(screen.getByText('Record removed.')).toBeTruthy();
  expect(mockNavigation.goBack).toHaveBeenCalledTimes(1);
});

it('guards a direct-link Back and returns to Today without exiting the app', async () => {
  mockNavigation.canGoBack.mockReturnValue(false);
  await mount();
  await fireEvent.changeText(screen.getByLabelText('Weight (kg)'), '80');
  await fireEvent.press(screen.getByLabelText('Back'));
  expect(mockReplace).toHaveBeenCalledWith('/');
  const repeat = jest.fn();
  await act(() =>
    jest
      .mocked(usePreventRemove)
      .mock.lastCall?.[1]?.({ data: { action: { type: 'REPLACE' } }, repeat }),
  );
  expect(repeat).not.toHaveBeenCalled();
  await act(() => choose('Discard'));
  expect(repeat).toHaveBeenCalledTimes(1);
});

it('continues protecting external navigation actions', async () => {
  function Probe() {
    const guard = useNavigationGuard();
    return <Button title="Leave" onPress={() => guard.leave(jest.fn())} />;
  }
  await render(
    <NavigationGuardProvider>
      <BodyScreen />
      <Probe />
    </NavigationGuardProvider>,
  );
  await fireEvent.changeText(screen.getByLabelText('Weight (kg)'), '80');
  await fireEvent.press(screen.getByText('Leave'));
  expect(popup.mock.lastCall[0]).toBe('Save your changes?');
});
