import { act, renderHook, waitFor } from '@testing-library/react-native';
import Storage from 'expo-sqlite/kv-store';
import { Appearance } from 'react-native';

import {
  AppThemeProvider,
  THEME_STORAGE_KEY,
  useAppTheme,
} from '@/theme/AppThemeProvider';
import palettes from '@/theme/tokens.json';

jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: { getItem: jest.fn(), setItem: jest.fn() },
}));

const storage = jest.mocked(Storage);

beforeEach(() => {
  jest.clearAllMocks();
  storage.getItem.mockResolvedValue(null);
  storage.setItem.mockResolvedValue(undefined);
});

it('defaults to light even when the device prefers dark', async () => {
  const system = jest
    .spyOn(Appearance, 'getColorScheme')
    .mockReturnValue('dark');
  const { result } = await renderHook(useAppTheme, {
    wrapper: AppThemeProvider,
  });
  await waitFor(() => expect(result.current.ready).toBe(true));
  expect(result.current.mode).toBe('light');
  expect(result.current.colors).toEqual(palettes.light);
  system.mockRestore();
});

it('changes the app and native controls, and restores the selected mode after remounting', async () => {
  let preference: string | null = null;
  storage.getItem.mockImplementation(async () => preference);
  storage.setItem.mockImplementation(async (_, value) => {
    preference = typeof value === 'string' ? value : value(preference);
  });
  const native = jest.spyOn(Appearance, 'setColorScheme');
  const first = await renderHook(useAppTheme, { wrapper: AppThemeProvider });
  await act(() => first.result.current.setMode('dark'));
  expect(first.result.current.colors).toEqual(palettes.dark);
  expect(native).toHaveBeenLastCalledWith('dark');
  expect(storage.setItem).toHaveBeenCalledWith(THEME_STORAGE_KEY, 'dark');
  await first.unmount();
  const second = await renderHook(useAppTheme, { wrapper: AppThemeProvider });
  await waitFor(() => expect(second.result.current.ready).toBe(true));
  expect(second.result.current.mode).toBe('dark');
  await act(() => second.result.current.setMode('light'));
  expect(second.result.current.colors).toEqual(palettes.light);
  expect(preference).toBe('light');
  native.mockRestore();
});

it('falls back to light when the saved preference cannot be read', async () => {
  storage.getItem.mockRejectedValue(new Error('Unavailable'));
  const { result } = await renderHook(useAppTheme, {
    wrapper: AppThemeProvider,
  });
  await waitFor(() => expect(result.current.ready).toBe(true));
  expect(result.current.mode).toBe('light');
});

it('still changes appearance if saving fails and explains that the change is temporary', async () => {
  storage.setItem.mockRejectedValue(new Error('Disk full'));
  const { result } = await renderHook(useAppTheme, {
    wrapper: AppThemeProvider,
  });
  await act(() => result.current.setMode('dark'));
  expect(result.current.mode).toBe('dark');
  expect(result.current.error).toContain('Could not save');
  expect(result.current.saving).toBe(false);
});
