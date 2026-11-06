import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react-native';
import { router } from 'expo-router';
import { Alert } from 'react-native';

import HomeScreen from '@/features/home/screens/HomeScreen';
import TrendsScreen from '@/features/home/screens/TrendsScreen';
import { useHomeData } from '@/features/home/useHomeData';

jest.mock('expo-router', () => ({
  router: {
    navigate: jest.fn(),
    push: jest.fn(),
    canGoBack: () => true,
    back: jest.fn(),
  },
  useFocusEffect: (effect: () => void | (() => void)) =>
    jest
      .requireActual<typeof import('react')>('react')
      .useEffect(effect, [effect]),
}));
jest.mock('@/features/home/useHomeData');
jest.mock('@/features/home/components/MeasurementChart', () => ({
  MeasurementChart: () => null,
}));
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);

const records = [
  { date: '2026-10-01', weightKg: 82, waistCm: null, steps: 4000 },
  { date: '2026-11-02', weightKg: 80, waistCm: 90, steps: 0 },
  { date: '2026-11-03', weightKg: 79.8, waistCm: null, steps: null },
  { date: '2026-11-04', weightKg: null, waistCm: 89.4, steps: 1000 },
  { date: '2026-11-05', weightKg: 79.6, waistCm: null, steps: 2000 },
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

it('leads with today only, a single edit action, and one quiet trend preview', async () => {
  await render(<HomeScreen />);
  const summary = within(screen.getByLabelText("Today's measurements"));
  expect(summary.getByText('79.6 kg')).toBeTruthy();
  expect(summary.getByText('Not logged')).toBeTruthy();
  expect(summary.queryByText('89.4 cm')).toBeNull();
  expect(card('Weight').getByText(/Nov 5, 2026 · Latest/)).toBeTruthy();
  expect(screen.queryByLabelText('Previous period')).toBeNull();
  expect(screen.queryByLabelText('Previous weight measurement')).toBeNull();
  await fireEvent.press(screen.getByText('Edit today'));
  expect(router.push).toHaveBeenCalledWith({
    pathname: '/measurements',
    params: { date: '2026-11-05' },
  });
  await fireEvent.press(screen.getByRole('radio', { name: 'Waist' }));
  expect(card('Waist').getByText('89.4 cm')).toBeTruthy();
  expect(card('Waist').getByText(/Nov 4, 2026 · Latest/)).toBeTruthy();
  await fireEvent.press(screen.getByText('View trends'));
  expect(router.push).toHaveBeenLastCalledWith({
    pathname: '/trends',
    params: { metric: 'waist' },
  });
  const rows = screen
    .getAllByRole('button')
    .filter((row) => String(row.props.accessibilityLabel).startsWith('Edit '));
  expect(rows).toHaveLength(4); // Edit today and three recent rows.
  await fireEvent.press(screen.getByText('View history'));
  expect(router.navigate).toHaveBeenCalledWith('/history');
});

it('offers logging without carrying yesterday into today, including after midnight', async () => {
  const view = await render(<HomeScreen />);
  jest
    .mocked(useHomeData)
    .mockReturnValue({ ...loaded(), today: '2026-11-06', revision: 2 });
  await view.rerender(<HomeScreen />);
  expect(
    within(screen.getByLabelText("Today's measurements")).getAllByText(
      'Not logged',
    ),
  ).toHaveLength(3);
  await fireEvent.press(screen.getByText('Log measurements'));
  expect(router.push).toHaveBeenCalledWith({
    pathname: '/measurements',
    params: { date: '2026-11-06' },
  });
});

it('keeps loading and failures local, supports retry, and guides an empty first use', async () => {
  const data = loaded();
  jest.mocked(useHomeData).mockReturnValue({ ...data, loading: true });
  const view = await render(<HomeScreen />);
  expect(screen.getByLabelText('Loading measurements')).toBeTruthy();
  expect(screen.queryByText('Edit today')).toBeNull();
  jest.mocked(useHomeData).mockReturnValue({ ...data, error: true });
  await view.rerender(<HomeScreen />);
  await fireEvent.press(screen.getByText('Try again'));
  expect(data.reload).toHaveBeenCalledTimes(1);
  jest.mocked(useHomeData).mockReturnValue({ ...data, records: [] });
  await view.rerender(<HomeScreen />);
  expect(screen.getByText('Log measurements')).toBeTruthy();
  expect(
    screen.getByText('Add a measurement to see your weight chart.'),
  ).toBeTruthy();
});

it('preserves detailed point selection, period navigation, and average explanations', async () => {
  const popup = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await render(<TrendsScreen />);
  await fireEvent.press(screen.getByLabelText('Previous weight measurement'));
  expect(card('Weight').getByText(/Nov 3, 2026 · Selected/)).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('Previous period'));
  expect(card('Weight').getByText('82 kg')).toBeTruthy();
  await fireEvent.press(
    screen.getByLabelText("How this week's weight average is calculated"),
  );
  expect(popup).toHaveBeenCalledWith(
    "How this week's average is calculated",
    expect.stringContaining('(80 + 79.8 + 79.6) ÷ 3 = 79.8 kg'),
  );
  await fireEvent.press(screen.getByRole('radio', { name: 'All' }));
  expect(screen.getByLabelText('Previous period')).toBeDisabled();
  expect(screen.getByLabelText('Next period')).toBeDisabled();
  popup.mockRestore();
});

it('resets inspection when units refresh or another metric is selected', async () => {
  const view = await render(<TrendsScreen />);
  await fireEvent.press(screen.getByLabelText('Previous weight measurement'));
  jest
    .mocked(useHomeData)
    .mockReturnValue({ ...loaded(), revision: 2, unit: 'imperial' });
  await act(() => view.rerender(<TrendsScreen />));
  expect(card('Weight').getByText(/Nov 5, 2026 · Latest/)).toBeTruthy();
  expect(card('Weight').getByText('175.49 lb')).toBeTruthy();
  await fireEvent.press(screen.getByRole('radio', { name: 'Steps' }));
  expect(card('Steps').getByText('2000 steps')).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('Previous steps measurement'));
  expect(card('Steps').getByText(/Nov 4, 2026 · Selected/)).toBeTruthy();
});

it('supports a single point and a selected metric without entries', async () => {
  jest.mocked(useHomeData).mockReturnValue({
    ...loaded(),
    records: [{ ...records[4], steps: null }],
  });
  await render(<TrendsScreen />);
  expect(screen.getByLabelText('Previous weight measurement')).toBeDisabled();
  expect(screen.getByLabelText('Next weight measurement')).toBeDisabled();
  expect(screen.getByText('Not enough entries for change')).toBeTruthy();
  await fireEvent.press(screen.getByRole('radio', { name: 'Steps' }));
  expect(screen.getByText('No steps entries in this period')).toBeTruthy();
});
