import { render, screen } from '@testing-library/react-native';

import MeasurementsRoute from '@/app/measurements';
import TrendsRoute from '@/app/trends';
import { localDate, shiftDate } from '@/features/body/model';

let mockParams: Record<string, unknown> = {};
jest.mock('expo-router', () => ({ useLocalSearchParams: () => mockParams }));
jest.mock('@/features/body/screens/BodyScreen', () => ({
  __esModule: true,
  default: ({ initialDate }: { initialDate: string }) => {
    const { Text } = jest.requireActual('react-native');
    return <Text>{initialDate}</Text>;
  },
}));
jest.mock('@/features/home/screens/TrendsScreen', () => ({
  __esModule: true,
  default: ({ initialMetric }: { initialMetric: string }) => {
    const { Text } = jest.requireActual('react-native');
    return <Text>{initialMetric}</Text>;
  },
}));

it.each([
  undefined,
  'invalid',
  '2026-02-30',
  ['2026-01-01'],
  shiftDate(localDate(), 1),
])('defaults invalid or future editor date %j to today', async (date) => {
  mockParams = { date };
  await render(<MeasurementsRoute />);
  expect(screen.getByText(localDate())).toBeTruthy();
});
it('passes a valid earlier date to the editor', async () => {
  const date = shiftDate(localDate(), -3);
  mockParams = { date };
  await render(<MeasurementsRoute />);
  expect(screen.getByText(date)).toBeTruthy();
});
it.each([
  ['waist', 'waist'],
  ['steps', 'steps'],
  ['unknown', 'weight'],
  [undefined, 'weight'],
  [['steps'], 'weight'],
])('validates the selected trend metric %j', async (metric, expected) => {
  mockParams = { metric };
  await render(<TrendsRoute />);
  expect(screen.getByText(expected as string)).toBeTruthy();
});
