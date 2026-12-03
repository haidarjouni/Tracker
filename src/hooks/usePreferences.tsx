import { useSQLiteContext } from 'expo-sqlite';
import { createContext, use, useEffect, useRef, useState, type ReactNode } from 'react';
import { Appearance } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { loadPreferences, setTheme as writeTheme, setUnits as writeUnits, type ThemePreference } from '@/db/settings';
import type { Units } from '@/lib/units';
import { revealTheme, type Point } from '@/ui/themeReveal';

type Prefs = { theme: ThemePreference; units: Units };
type Value = Prefs & {
  // Both apply at once and reject (after restoring the old value) if the write fails.
  setTheme(theme: ThemePreference, origin: Point): Promise<void>;
  setUnits(units: Units): Promise<void>;
  // Re-reads both from the database and applies them at once, no reveal (after a backup import).
  reload(): Promise<void>;
};

const Ctx = createContext<Value | null>(null);
const DEFAULTS: Prefs = { theme: 'system', units: 'metric' };
const mode = (t: ThemePreference) => (t === 'system' ? 'auto' : t);

// One source of truth for theme and units. Renders nothing until the stored choice is applied, so the
// first frame is already in the chosen theme (the splash covers the wait).
export function PreferencesProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const reduced = useReducedMotion();
  const [prefs, setPrefs] = useState<Prefs | null>(null);
  // One theme change at a time: a second tap during the snapshot would apply out of order (UI and DB disagree).
  const changingTheme = useRef(false);

  useEffect(() => {
    loadPreferences(db)
      .catch(() => DEFAULTS)
      .then((p) => {
        Appearance.setColorScheme(mode(p.theme));
        setPrefs(p);
      });
  }, [db]);

  if (!prefs) return null;

  const setTheme = async (theme: ThemePreference, origin: Point) => {
    const prev = prefs.theme;
    if (theme === prev || changingTheme.current) return;
    changingTheme.current = true;
    const apply = (t: ThemePreference) => {
      Appearance.setColorScheme(mode(t));
      setPrefs((p) => p && { ...p, theme: t });
    };
    try {
      const written = writeTheme(db, theme);
      // Light or Dark that is already showing changes nothing visible; System may or may not.
      if (reduced || theme === Appearance.getColorScheme()) apply(theme);
      else await revealTheme(origin, () => apply(theme), theme !== 'system');
      try {
        await written;
      } catch (e) {
        apply(prev);
        throw e;
      }
    } finally {
      changingTheme.current = false;
    }
  };

  const setUnits = async (units: Units) => {
    const prev = prefs.units;
    setPrefs((p) => p && { ...p, units });
    try {
      await writeUnits(db, units);
    } catch (e) {
      setPrefs((p) => p && { ...p, units: prev });
      throw e;
    }
  };

  const reload = () =>
    loadPreferences(db).then((p) => {
      Appearance.setColorScheme(mode(p.theme));
      setPrefs(p);
    });

  return <Ctx value={{ ...prefs, setTheme, setUnits, reload }}>{children}</Ctx>;
}

export function usePreferences(): Value {
  const v = use(Ctx);
  if (!v) throw new Error('usePreferences outside PreferencesProvider');
  return v;
}

// Most screens only need the unit.
export const useUnits = (): Units => usePreferences().units;
