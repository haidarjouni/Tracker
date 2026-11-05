import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react-native';
import { Alert } from 'react-native';
import { router } from 'expo-router';

import HomeScreen from '@/features/home/screens/HomeScreen';
import { useHomeData } from '@/features/home/useHomeData';

jest.mock('expo-router', () => ({ router: { navigate: jest.fn() } }));
jest.mock('@/features/home/useHomeData');
jest.mock('@/features/home/components/MeasurementChart', () => ({
  MeasurementChart: () => null,
}));
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);

const records = [
  { date: '2026-10-01', weightKg: 82, waistCm: null, steps: null },
  { date: '2026-11-01', weightKg: 81, waistCm: 91, steps: null },
  { date: '2026-11-02', weightKg: 80, waistCm: 90, steps: null },
  { date: '2026-11-03', weightKg: 79.8, waistCm: null, steps: null },
  { date: '2026-11-04', weightKg: null, waistCm: 89.4, steps: null },
  { date: '2026-11-05', weightKg: 79.6, waistCm: null, steps: null },
];
const loaded = () => ({
  records,
  unit: 'metric' as const,
  today: '2026-11-05',
  loading: false,
  error: false,
  revision: 1,
  reload: jest.fn(),
});
const card = (metric: string) =>
  within(screen.getByLabelText(`${metric} chart card`));

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useHomeData).mockReturnValue(loaded());
});

it('selects latest points independently and keeps weekly averages while inspecting history', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await render(<HomeScreen />);
  expect(card('Weight').getByText('79.6 kg')).toBeTruthy();
  expect(card('Waist').getByText('89.4 cm')).toBeTruthy();
  expect(card('Weight').getByText('79.8 kg')).toBeTruthy();
  expect(card('Waist').getByText('89.7 cm')).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('Previous weight measurement'));
  expect(card('Weight').getByText(/Nov 3, 2026 · Selected/)).toBeTruthy();
  expect(card('Waist').getByText(/Nov 4, 2026 · Latest/)).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('Previous period'));
  expect(card('Weight').getByText('82 kg')).toBeTruthy();
  expect(
    card('Waist').getByText('No waist entries in this period'),
  ).toBeTruthy();
  expect(card('Weight').getByText('79.8 kg')).toBeTruthy();
  expect(card('Waist').getByText('89.7 cm')).toBeTruthy();
  await fireEvent.press(
    screen.getByLabelText("How this week's weight average is calculated"),
  );
  expect(alert).toHaveBeenCalledWith(
    "How this week's average is calculated",
    expect.stringContaining('(80 + 79.8 + 79.6) ÷ 3 = 79.8 kg'),
  );
  await fireEvent.press(screen.getByLabelText('30 days'));
  expect(card('Weight').getByText(/Nov 5, 2026 · Latest/)).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('All history'));
  expect(screen.getByLabelText('Previous period')).toBeDisabled();
  expect(screen.getByLabelText('Next period')).toBeDisabled();
  await fireEvent.press(screen.getByText('Add measurement'));
  expect(router.navigate).toHaveBeenCalledWith('/body');
  alert.mockRestore();
});

it('resets to the latest point after refreshed Body data and units arrive', async () => {
  const view = await render(<HomeScreen />);
  await fireEvent.press(screen.getByLabelText('Previous weight measurement'));
  jest
    .mocked(useHomeData)
    .mockReturnValue({ ...loaded(), revision: 2, unit: 'imperial' });
  await act(() => view.rerender(<HomeScreen />));
  expect(card('Weight').getByText(/Nov 5, 2026 · Latest/)).toBeTruthy();
  expect(card('Weight').getByText('175.49 lb')).toBeTruthy();
});

it('keeps all three cards during loading, read failures, retry, and empty history', async () => {
  const data = loaded();
  jest.mocked(useHomeData).mockReturnValue({ ...data, loading: true });
  const view = await render(<HomeScreen />);
  expect(screen.getByText('Loading weight...')).toBeTruthy();
  expect(screen.getByText('Loading waist...')).toBeTruthy();
  expect(screen.getByText('Loading steps...')).toBeTruthy();
  expect(screen.queryByText('79.6 kg')).toBeNull();
  jest.mocked(useHomeData).mockReturnValue({ ...data, error: true });
  await view.rerender(<HomeScreen />);
  await fireEvent.press(screen.getByText('Try again'));
  expect(data.reload).toHaveBeenCalledTimes(1);
  jest
    .mocked(useHomeData)
    .mockReturnValue({ ...data, records: [], revision: 2 });
  await view.rerender(<HomeScreen />);
  expect(
    screen.getByText('Add a measurement to see your weight chart.'),
  ).toBeTruthy();
  expect(
    screen.getByText('Add a measurement to see your waist chart.'),
  ).toBeTruthy();
  expect(
    screen.getByText('Add a measurement to see your steps chart.'),
  ).toBeTruthy();
  expect(screen.getAllByText('No entries this week')).toHaveLength(3);
});

it('shows one selectable entry without a period change', async () => {
  jest
    .mocked(useHomeData)
    .mockReturnValue({ ...loaded(), records: [records[5]] });
  await render(<HomeScreen />);
  expect(card('Weight').getAllByText('79.6 kg')).toHaveLength(2);
  expect(screen.getByLabelText('Previous weight measurement')).toBeDisabled();
  expect(screen.getByLabelText('Next weight measurement')).toBeDisabled();
  expect(screen.getAllByText('Not enough entries for change')).toHaveLength(3);
});

it('shows independent Steps selection, weekly explanation, history and reloads', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const stepRecords = records.map((record, index) => ({
    ...record,
    steps: [4000, 9000, 0, null, 1000, 2000][index],
  }));
  jest
    .mocked(useHomeData)
    .mockReturnValue({ ...loaded(), records: stepRecords });
  const view = await render(<HomeScreen />);
  expect(card('Steps').getByText('2000 steps')).toBeTruthy();
  expect(card('Steps').getByText('1000 steps')).toBeTruthy();
  expect(card('Steps').getByText('−7000 steps in period')).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('Previous steps measurement'));
  expect(card('Steps').getByText(/Nov 4, 2026 · Selected/)).toBeTruthy();
  expect(card('Weight').getByText(/Nov 5, 2026 · Latest/)).toBeTruthy();
  await fireEvent.press(
    screen.getByLabelText("How this week's steps average is calculated"),
  );
  expect(alert).toHaveBeenCalledWith(
    "How this week's average is calculated",
    expect.stringContaining('(0 + 1000 + 2000) ÷ 3 = 1000 steps'),
  );
  await fireEvent.press(screen.getByLabelText('Previous period'));
  expect(card('Steps').getByText('4000 steps')).toBeTruthy();
  expect(card('Steps').getByText('1000 steps')).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('30 days'));
  expect(card('Steps').getByText(/Nov 5, 2026 · Latest/)).toBeTruthy();
  jest.mocked(useHomeData).mockReturnValue({
    ...loaded(),
    unit: 'imperial',
    revision: 2,
    records: [{ ...records[5], steps: 0 }],
  });
  await view.rerender(<HomeScreen />);
  expect(card('Steps').getAllByText('0 steps')).toHaveLength(2);
  expect(screen.getByLabelText('Previous steps measurement')).toBeDisabled();
  alert.mockRestore();
});
