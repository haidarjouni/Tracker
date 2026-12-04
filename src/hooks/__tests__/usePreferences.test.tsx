import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { Appearance } from 'react-native';
import * as settings from '@/db/settings';
import { revealTheme } from '@/ui/themeReveal';
import { PreferencesProvider, usePreferences } from '../usePreferences';
import { useScheme } from '../useScheme';

jest.mock('expo-sqlite', () => {
  const db = {};
  return { useSQLiteContext: () => db };
});
jest.mock('@/db/settings');
jest.mock('@/ui/themeReveal');

type Change = Parameters<typeof Appearance.addChangeListener>[0];
let emit: Change = () => {};

const load = (theme: settings.ThemePreference) =>
  jest.mocked(settings.loadPreferences).mockResolvedValue({ theme, units: 'metric' });

async function mount() {
  const hook = await renderHook(() => ({ scheme: useScheme(), prefs: usePreferences() }), { wrapper: PreferencesProvider });
  await waitFor(() => expect(hook.result.current).not.toBeNull());
  return hook;
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(revealTheme).mockImplementation(async (_o, apply) => apply());
  jest.mocked(settings.setTheme).mockResolvedValue(undefined);
  jest.spyOn(Appearance, 'setColorScheme').mockImplementation(() => {});
  jest.spyOn(Appearance, 'getColorScheme').mockReturnValue('dark');
  jest.spyOn(Appearance, 'addChangeListener').mockImplementation((l) => {
    emit = l;
    return { remove() {} };
  });
});
afterEach(() => {
  jest.restoreAllMocks();
});

describe('useScheme', () => {
  test('Light and Dark are what was chosen, whatever the phone says', async () => {
    load('light');
    const { result } = await mount();
    expect(result.current.scheme).toBe('light');
    await act(async () => emit({ colorScheme: 'dark' }));
    expect(result.current.scheme).toBe('light');
  });

  test('System follows the phone, and its changes', async () => {
    load('system');
    const { result } = await mount();
    expect(result.current.scheme).toBe('dark');
    await act(async () => emit({ colorScheme: 'light' }));
    expect(result.current.scheme).toBe('light');
  });
});

describe('setTheme', () => {
  test('applies before the write resolves, and rejects (keeping the theme) when the write fails', async () => {
    load('light');
    let fail!: (e: Error) => void;
    jest.mocked(settings.setTheme).mockReturnValue(new Promise<void>((_, reject) => (fail = reject)));
    const { result } = await mount();
    let done!: Promise<void>;
    await act(async () => {
      done = result.current.prefs.setTheme('dark', { x: 0, y: 0 });
    });
    expect(result.current.scheme).toBe('dark');
    expect(Appearance.setColorScheme).toHaveBeenCalledWith('dark');
    fail(new Error('disk full'));
    await expect(done).rejects.toThrow('disk full');
    expect(result.current.scheme).toBe('dark');
    expect(result.current.prefs.theme).toBe('dark');
  });

  test('a second tap is ignored while a reveal runs, and the lock releases after', async () => {
    load('light');
    let finish!: () => void;
    jest.mocked(revealTheme).mockImplementation(
      (_o, apply) =>
        new Promise<void>((resolve) => {
          apply();
          finish = resolve;
        }),
    );
    const { result } = await mount();
    await act(async () => {
      void result.current.prefs.setTheme('dark', { x: 0, y: 0 });
    });
    await act(async () => {
      await result.current.prefs.setTheme('light', { x: 0, y: 0 });
    });
    expect(result.current.scheme).toBe('dark');
    expect(settings.setTheme).toHaveBeenCalledTimes(1);
    await act(async () => finish());
    jest.mocked(revealTheme).mockImplementation(async (_o, apply) => apply());
    await act(async () => {
      await result.current.prefs.setTheme('light', { x: 0, y: 0 });
    });
    expect(result.current.scheme).toBe('light');
  });

  test('System hands native "auto"', async () => {
    load('light');
    const { result } = await mount();
    await act(async () => {
      await result.current.prefs.setTheme('system', { x: 0, y: 0 });
    });
    expect(Appearance.setColorScheme).toHaveBeenCalledWith('auto');
  });

  test('System re-reads the phone: forced Light, phone went dark meanwhile, then System shows dark', async () => {
    load('light');
    jest.spyOn(Appearance, 'getColorScheme').mockReturnValue('light');
    const { result } = await mount();
    await act(async () => emit({ colorScheme: 'dark' })); // forced: ignored
    expect(result.current.scheme).toBe('light');
    jest.spyOn(Appearance, 'getColorScheme').mockReturnValue('dark'); // what native reports after 'auto'
    await act(async () => {
      await result.current.prefs.setTheme('system', { x: 0, y: 0 });
    });
    await waitFor(() => expect(result.current.scheme).toBe('dark'));
  });

  test('after a failed write, picking the same theme writes again', async () => {
    load('light');
    jest.mocked(settings.setTheme).mockRejectedValueOnce(new Error('disk full'));
    const { result } = await mount();
    await act(async () => {
      await expect(result.current.prefs.setTheme('dark', { x: 0, y: 0 })).rejects.toThrow('disk full');
    });
    await act(async () => {
      await result.current.prefs.setTheme('dark', { x: 0, y: 0 });
    });
    expect(settings.setTheme).toHaveBeenCalledTimes(2);
    await act(async () => {
      await result.current.prefs.setTheme('dark', { x: 0, y: 0 });
    });
    expect(settings.setTheme).toHaveBeenCalledTimes(2); // saved now: same pick does nothing
  });
});
