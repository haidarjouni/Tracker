import { useSQLiteContext } from 'expo-sqlite';
import { createContext, use, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Appearance } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { loadPreferences, setTheme as writeTheme, setUnits as writeUnits, type ThemePreference } from '@/db/settings';
import { SchemeCtx, schemeValue, type Scheme } from '@/hooks/useScheme';
import type { Units } from '@/lib/units';
import { revealTheme, type Point } from '@/ui/themeReveal';

type Prefs = { theme: ThemePreference; units: Units };
type Value = Prefs & {
  // The theme applies at once and stays applied; the promise rejects if the write fails.
  // Units apply at once and reject (after restoring the old value) if the write fails.
  setTheme(theme: ThemePreference, origin: Point): Promise<void>;
  setUnits(units: Units): Promise<void>;
  // Re-reads both from the database and applies them at once, no reveal (after a backup import).
  reload(): Promise<void>;
};

const Ctx = createContext<Value | null>(null);
// Units alone: the full value is a new object on every render (a theme change), which would re-render every screen.
const UnitsCtx = createContext<Units | null>(null);
const DEFAULTS: Prefs = { theme: 'system', units: 'metric' };
const mode = (t: ThemePreference) => (t === 'system' ? 'auto' : t);
const toScheme = (s: string | null | undefined): Scheme => (s === 'light' ? 'light' : 'dark');

// Hands the theme to native. System also re-reads the phone's real scheme one frame later: the first read is
// stale (Android applies the night mode on its UI thread), and no event comes when the real scheme equals
// the last one native emitted (e.g. phone turned dark while the app was forced Dark).
function applyNative(theme: ThemePreference, setOs: (s: Scheme) => void) {
  Appearance.setColorScheme(mode(theme));
  if (theme !== 'system') return;
  requestAnimationFrame(() => {
    Appearance.setColorScheme('auto'); // re-reads native into Appearance's cache
    setOs(toScheme(Appearance.getColorScheme()));
  });
}

// One source of truth for theme and units. Renders nothing until the stored choice is applied, so the
// first frame is already in the chosen theme (the splash covers the wait).
export function PreferencesProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const reduced = useReducedMotion();
  const [prefs, setPrefs] = useState<Prefs | null>(null);
  // The phone's own scheme, as last known. Android cannot report it synchronously while the app forces
  // Light or Dark, so a switch to System uses this guess and a re-read one frame later corrects it.
  const [os, setOs] = useState(() => toScheme(Appearance.getColorScheme()));
  // The theme in force, readable from the native listener without re-subscribing.
  const applied = useRef<ThemePreference>('system');
  // One reveal at a time: a tap during it is ignored.
  const changingTheme = useRef(false);
  // The theme whose last write failed (or is running): picking it again writes it again.
  const unsaved = useRef<ThemePreference | null>(null);

  useEffect(() => {
    // Forced Light/Dark events report the forced scheme, not the phone's: only System follows them.
    const sub = Appearance.addChangeListener(({ colorScheme }) => {
      if (applied.current === 'system') setOs(toScheme(colorScheme));
    });
    // Back from the background the phone may have changed scheme unseen.
    const app = AppState.addEventListener('change', (state) => {
      if (state === 'active' && applied.current === 'system') setOs(toScheme(Appearance.getColorScheme()));
    });
    return () => {
      sub.remove();
      app.remove();
    };
  }, []);

  useEffect(() => {
    loadPreferences(db)
      .catch(() => DEFAULTS)
      .then((p) => {
        applied.current = p.theme;
        // Worklet colours are right before anything renders (ThemeRoot keeps them in step afterwards).
        schemeValue.set(p.theme === 'system' ? toScheme(Appearance.getColorScheme()) : p.theme);
        applyNative(p.theme, setOs);
        setPrefs(p);
      });
  }, [db]);

  if (!prefs) return null;

  const scheme = prefs.theme === 'system' ? os : prefs.theme;

  const save = (theme: ThemePreference) => {
    unsaved.current = theme;
    return writeTheme(db, theme).then(() => {
      if (unsaved.current === theme) unsaved.current = null;
    });
  };

  const setTheme = (theme: ThemePreference, origin: Point) => {
    if (changingTheme.current) return Promise.resolve();
    if (theme === prefs.theme) return unsaved.current === theme ? save(theme) : Promise.resolve();
    changingTheme.current = true;
    // Optimistic: the switch never waits for the write; a failure reaches the caller and the theme stays.
    const written = save(theme);
    const apply = () => {
      applied.current = theme;
      setPrefs((p) => p && { ...p, theme });
      applyNative(theme, setOs); // native parts only; nothing waits on its event
    };
    const next = theme === 'system' ? os : theme;
    // A scheme that is already showing changes nothing visible. (.finally, not try/finally: the compiler skips those.)
    const done = (async () => (reduced || next === scheme ? apply() : revealTheme(origin, apply)))().finally(() => {
      changingTheme.current = false;
    });
    return Promise.all([done, written]).then(() => {});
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
      applied.current = p.theme;
      applyNative(p.theme, setOs);
      setPrefs(p);
    });

  return (
    <SchemeCtx value={scheme}>
      <Ctx value={{ ...prefs, setTheme, setUnits, reload }}>
        <UnitsCtx value={prefs.units}>{children}</UnitsCtx>
      </Ctx>
    </SchemeCtx>
  );
}

export function usePreferences(): Value {
  const v = use(Ctx);
  if (!v) throw new Error('usePreferences outside PreferencesProvider');
  return v;
}

// Most screens only need the unit; they do not re-render on a theme change.
export function useUnits(): Units {
  const v = use(UnitsCtx);
  if (!v) throw new Error('useUnits outside PreferencesProvider');
  return v;
}
