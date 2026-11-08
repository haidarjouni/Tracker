import Storage from 'expo-sqlite/kv-store';
import { vars } from 'nativewind';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import { Appearance, View } from 'react-native';

import palettes from './tokens.json';

export type ThemeMode = 'light' | 'dark';
export const THEME_STORAGE_KEY = 'tracker.theme';

function colorVariables(
  palette: Record<string, unknown>,
  path: string[] = [],
): Record<string, string> {
  return Object.assign(
    {},
    ...Object.entries(palette).map(([key, value]) => {
      const name = key === 'DEFAULT' ? path : [...path, key];
      if (typeof value !== 'string')
        return colorVariables(value as Record<string, unknown>, name);
      const rgb = value.match(/[a-f\d]{2}/gi)!.map((hex) => parseInt(hex, 16));
      return { [`--color-${name.join('-')}`]: rgb.join(' ') };
    }),
  );
}

const themeStyles = {
  light: vars(colorVariables(palettes.light)),
  dark: vars(colorVariables(palettes.dark)),
};

type AppTheme = {
  mode: ThemeMode;
  colors: typeof palettes.light;
  ready: boolean;
  saving: boolean;
  error: string;
  setMode: (mode: ThemeMode) => Promise<void>;
};

const AppThemeContext = createContext<AppTheme>({
  mode: 'light',
  colors: palettes.light,
  ready: false,
  saving: false,
  error: '',
  setMode: async () => {},
});

export function AppThemeProvider({ children }: PropsWithChildren) {
  const [mode, setCurrentMode] = useState<ThemeMode>('light');
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const writing = useRef(false);

  useEffect(() => {
    Appearance.setColorScheme(mode);
  }, [mode]);

  useEffect(() => {
    let active = true;
    void Storage.getItem(THEME_STORAGE_KEY)
      .then((stored) => {
        if (active && (stored === 'light' || stored === 'dark'))
          setCurrentMode(stored);
      })
      .catch(() => {
        // An unavailable preference must not prevent access to measurements.
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const setMode = useCallback(async (next: ThemeMode) => {
    if (writing.current) return;
    writing.current = true;
    setSaving(true);
    setCurrentMode(next);
    setError('');
    try {
      await Storage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      setError('Theme changed for now. Could not save your preference.');
    } finally {
      writing.current = false;
      setSaving(false);
    }
  }, []);

  const colors = palettes[mode];
  const value = useMemo(
    () => ({ mode, colors, ready, saving, error, setMode }),
    [mode, colors, ready, saving, error, setMode],
  );

  return (
    <AppThemeContext.Provider value={value}>
      <View
        className="motion-colors"
        style={[
          themeStyles[mode],
          { flex: 1, backgroundColor: colors.background },
        ]}
      >
        {children}
      </View>
    </AppThemeContext.Provider>
  );
}

export function useAppTheme() {
  return useContext(AppThemeContext);
}
