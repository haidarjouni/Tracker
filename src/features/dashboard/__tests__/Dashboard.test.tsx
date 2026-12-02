import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import type { SQLiteDatabase } from 'expo-sqlite';
import { upsertMeasurement } from '@/db/measurements';
import { migrateDbIfNeeded } from '@/db/migrations';
import { saveGoal, setUnits } from '@/db/settings';
import { createTestDb } from '@/db/test-db';
import { renderApp } from '@/test-utils/renderApp';

let mockDb: SQLiteDatabase;
jest.mock('expo-sqlite', () => ({
  useSQLiteContext: () => mockDb,
  SQLiteProvider: ({ children }: { children: unknown }) => children,
}));

// Records the motion each odometer gets: testID "odo:<animate>:<delay>".
jest.mock('@/components/Odometer', () => {
  const { Text, View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    Odometer: (p: { text: string; animate: boolean; delay: number; accessibilityLabel: string }) => (
      <View accessible accessibilityLabel={p.accessibilityLabel} testID={`odo:${p.animate}:${p.delay}`}>
        <Text>{p.text}</Text>
      </View>
    ),
  };
});

const avgMotion = () => screen.getByLabelText(/^7-day average/).props.testID;

beforeEach(async () => {
  jest.useFakeTimers({ now: new Date(2026, 11, 1, 10, 0), doNotFake: ['setTimeout', 'setInterval', 'setImmediate', 'queueMicrotask', 'nextTick', 'clearTimeout', 'clearInterval', 'clearImmediate'] });
  mockDb = createTestDb();
  await migrateDbIfNeeded(mockDb);
});
afterEach(() => {
  jest.useRealTimers();
});

describe('Dashboard', () => {
  test('first run', async () => {
    await renderApp();
    expect(await screen.findByText('Log your first weight')).toBeTruthy();
    expect(screen.getByText('Weight is in kg.')).toBeTruthy();
    expect(screen.queryByText('Weight')).toBeNull();
  });

  test('not logged today', async () => {
    await upsertMeasurement(mockDb, 'weight', '2026-11-30', 82.6);
    await renderApp();
    expect(await screen.findByText('Last: 82.6 kg, yesterday')).toBeTruthy();
    expect(screen.getByRole('button', { name: "Log today's weight" })).toBeTruthy();
    expect(screen.getByText('Weight')).toBeTruthy();
  });

  test('logged today', async () => {
    await upsertMeasurement(mockDb, 'weight', '2026-12-01', 82.4);
    await renderApp();
    expect(await screen.findByLabelText("Edit today's weight, 82.4 kilograms")).toBeTruthy();
    expect(screen.queryByRole('button', { name: "Log today's weight" })).toBeNull();
  });

  test('no goal', async () => {
    await upsertMeasurement(mockDb, 'weight', '2026-12-01', 82.4);
    await renderApp();
    expect(await screen.findByText('Set a goal')).toBeTruthy();
    expect(screen.queryByText(/^Goal:/)).toBeNull();
  });

  test('goal reached', async () => {
    await upsertMeasurement(mockDb, 'weight', '2026-12-01', 82.4);
    await saveGoal(mockDb, { direction: 'lose', targetKg: 90 });
    await renderApp();
    expect(await screen.findByLabelText('To target, reached.')).toBeTruthy();
    expect(screen.getByText('Goal: lose to 90.0 kg')).toBeTruthy();
  });

  test('database error', async () => {
    mockDb = { getAllAsync: () => Promise.reject(new Error('boom')), getFirstAsync: () => Promise.reject(new Error('boom')) } as unknown as SQLiteDatabase;
    await renderApp();
    expect(await screen.findByText("Couldn't open your data")).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
  });

  test('no motion on first load', async () => {
    await upsertMeasurement(mockDb, 'weight', '2026-11-30', 82.6);
    await renderApp();
    await screen.findByText('Weight');
    expect(avgMotion()).toBe('odo:false:0');
  });

  test('save sets sheet motion', async () => {
    await upsertMeasurement(mockDb, 'weight', '2026-11-30', 82.6);
    await renderApp();
    await fireEvent.press(await screen.findByRole('button', { name: "Log today's weight" }));
    await fireEvent.changeText(screen.getByLabelText('Weight in kilograms'), '82.4');
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(avgMotion()).toBe('odo:true:160'));
  });

  test('backdated save sets follow delay', async () => {
    await upsertMeasurement(mockDb, 'weight', '2026-11-29', 82.6);
    await renderApp();
    await fireEvent.press(await screen.findByRole('button', { name: "Log today's weight" }));
    await fireEvent.changeText(screen.getByLabelText('Weight in kilograms'), '82.4');
    await fireEvent.press(screen.getByText('Yesterday'));
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Weight saved: 82.4 kg for yesterday')).toBeTruthy();
    expect(avgMotion()).toBe('odo:true:100');
  });

  test('undo motion', async () => {
    await upsertMeasurement(mockDb, 'weight', '2026-11-30', 82.6);
    await upsertMeasurement(mockDb, 'weight', '2026-12-01', 82.4);
    await renderApp();
    await fireEvent.press(await screen.findByLabelText("Edit today's weight, 82.4 kilograms"));
    await fireEvent.press(screen.getByRole('button', { name: 'Delete this weight entry' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Delete' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Undo delete' }));
    expect(await screen.findByLabelText("Edit today's weight, 82.4 kilograms")).toBeTruthy();
    expect(avgMotion()).toBe('odo:true:60');
  });
  test('shows lb after switching units in Settings', async () => {
    await upsertMeasurement(mockDb, 'weight', '2026-11-30', 82.6);
    await renderApp();
    expect(await screen.findByText('Last: 82.6 kg, yesterday')).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: 'Settings' }));
    await fireEvent.press(await screen.findByRole('radio', { name: 'lb, in. Pounds and inches' }));
    await fireEvent.press(screen.getByRole('tab', { name: 'Dashboard' }));
    expect(await screen.findByText('Last: 182.1 lb, yesterday')).toBeTruthy();
    expect(avgMotion()).toBe('odo:false:0'); // no motion on a unit change
  });

  test('logs a weight in lb that reads back exactly', async () => {
    await setUnits(mockDb, 'imperial');
    await renderApp();
    expect(await screen.findByText('Weight is in lb.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: "Log today's weight" }));
    await fireEvent.changeText(screen.getByLabelText('Weight in pounds'), '180.0');
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByLabelText("Edit today's weight, 180.0 pounds")).toBeTruthy();
  });
});
