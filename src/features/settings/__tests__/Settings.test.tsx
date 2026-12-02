import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { makeImageFromView, type SkImage } from '@shopify/react-native-skia';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { SQLiteDatabase } from 'expo-sqlite';
import { Appearance, Text } from 'react-native';
import { upsertMeasurement } from '@/db/measurements';
import { migrateDbIfNeeded } from '@/db/migrations';
import { getGoal, getTheme, getUnits, saveGoal, setTheme } from '@/db/settings';
import { createTestDb } from '@/db/test-db';
import { PreferencesProvider } from '@/hooks/usePreferences';
import { renderApp } from '@/test-utils/renderApp';

let mockDb: SQLiteDatabase;
jest.mock('expo-sqlite', () => ({
  useSQLiteContext: () => mockDb,
  SQLiteProvider: ({ children }: { children: unknown }) => children,
}));

beforeEach(async () => {
  mockDb = createTestDb();
  await migrateDbIfNeeded(mockDb);
});
afterEach(() => {
  jest.restoreAllMocks();
});

const radio = (name: string) => screen.findByRole('radio', { name });
const checked = async (name: string) => (await radio(name)).props.accessibilityState?.checked;
// renderRouter turns on fake timers: run them (reveal frames, write callbacks, snackbar delay) inside act.
const settle = () => act(async () => {
  jest.advanceTimersByTime(1000);
});

describe('Settings', () => {
  test('renders the three sections with defaults', async () => {
    await renderApp('settings');
    expect(await screen.findByRole('header', { name: 'Appearance' })).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Units' })).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Goal' })).toBeTruthy();
    expect((await radio('System, matches your phone')).props.accessibilityState).toMatchObject({ checked: true });
    expect((await radio('kg, cm. Kilograms and centimetres')).props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByRole('button', { name: 'Weight goal, not set' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Settings' }).props.accessibilityState).toMatchObject({ selected: true });
  });

  test('choosing units saves them and the goal row follows', async () => {
    await saveGoal(mockDb, { direction: 'lose', targetKg: 78 });
    await renderApp('settings');
    expect(await screen.findByText('Lose to 78.0 kg')).toBeTruthy();
    await fireEvent.press(await radio('lb, in. Pounds and inches'));
    expect(await screen.findByText('Lose to 172.0 lb')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Weight goal, lose to 172.0 pounds' })).toBeTruthy();
    expect(await getUnits(mockDb)).toBe('imperial');
  });

  test('the Weight row opens the goal sheet', async () => {
    await renderApp('settings');
    await fireEvent.press(await screen.findByRole('button', { name: 'Weight goal, not set' }));
    expect(await screen.findByText('Set a goal')).toBeTruthy();
    expect(screen.getByText('No weight logged yet.')).toBeTruthy();
  });

  test('a goal set in Settings is on the Dashboard', async () => {
    await upsertMeasurement(mockDb, 'weight', '2026-12-01', 82.4);
    await renderApp('settings');
    await fireEvent.press(await screen.findByRole('button', { name: 'Weight goal, not set' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Lose weight' }));
    await fireEvent.changeText(screen.getByLabelText('Target weight in kilograms'), '78');
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Lose to 78.0 kg')).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: 'Dashboard' }));
    expect(await screen.findByText('Goal: lose to 78.0 kg')).toBeTruthy();
  });

  test('clear goal offers Undo, which survives a tab switch', async () => {
    await saveGoal(mockDb, { direction: 'maintain', targetKg: 80 });
    await renderApp('settings');
    await fireEvent.press(await screen.findByRole('button', { name: 'Weight goal, maintain 80.0 kilograms' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Clear goal' }));
    expect(await screen.findByText('Not set')).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: 'Dashboard' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Undo clear goal' }));
    await settle();
    expect(await getGoal(mockDb)).toEqual({ direction: 'maintain', targetKg: 80 });
  });
});

describe('Settings theme', () => {
  test('the stored theme is applied before anything renders', async () => {
    await setTheme(mockDb, 'dark');
    const scheme = jest.spyOn(Appearance, 'setColorScheme');
    const atFirstRender: unknown[] = [];
    function Probe() {
      if (!atFirstRender.length) atFirstRender.push(...scheme.mock.calls);
      return <Text>screen</Text>;
    }
    await render(
      <PreferencesProvider>
        <Probe />
      </PreferencesProvider>,
    );
    expect(await screen.findByText('screen')).toBeTruthy();
    expect(atFirstRender).toEqual([['dark']]);
  });

  test('choosing a theme saves and applies it', async () => {
    const scheme = jest.spyOn(Appearance, 'setColorScheme');
    await renderApp('settings');
    await fireEvent.press(await radio('Dark'));
    await settle();
    expect(await checked('Dark')).toBe(true);
    expect(await getTheme(mockDb)).toBe('dark');
    expect(scheme).toHaveBeenLastCalledWith('dark');
  });

  test('a failed theme write restores the old choice', async () => {
    const scheme = jest.spyOn(Appearance, 'setColorScheme');
    jest.spyOn(mockDb, 'runAsync').mockRejectedValue(new Error('disk'));
    await renderApp('settings');
    await fireEvent.press(await radio('Dark'));
    expect(await screen.findByText("Couldn't save the theme. Try again.")).toBeTruthy();
    expect(await checked('System, matches your phone')).toBe(true);
    expect(scheme.mock.calls.slice(-2)).toEqual([['dark'], ['auto']]);
  });

  test('a second pick during the snapshot is ignored, so screen, choice and storage agree', async () => {
    const scheme = jest.spyOn(Appearance, 'setColorScheme');
    let snapshot: (image: SkImage) => void = () => {};
    jest.mocked(makeImageFromView).mockReturnValueOnce(new Promise((r) => (snapshot = r)));
    await renderApp('settings');
    // The theme root needs a size before it reveals.
    const root = screen.container.queryAll((i) => i.props.collapsable === false && !!i.props.onLayout)[0];
    await fireEvent(root, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 400, height: 800 } } });
    await fireEvent.press(await radio('Dark'));
    await fireEvent.press(await radio('Light'));
    await act(async () => snapshot({ dispose: jest.fn() } as unknown as SkImage));
    await waitFor(async () => expect(await checked('Dark')).toBe(true));
    await settle();
    expect(await getTheme(mockDb)).toBe('dark');
    expect(scheme).toHaveBeenLastCalledWith('dark');
    expect(scheme).not.toHaveBeenCalledWith('light');
  });
});
