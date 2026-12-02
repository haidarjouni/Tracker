import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider } from 'expo-sqlite';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import { DATABASE_NAME, migrateDbIfNeeded } from '@/db/migrations';
import { PreferencesProvider } from '@/hooks/usePreferences';
import { colors } from '@/theme/tokens';
import { startSplashCap } from '@/ui/splash';
import { ThemeRoot } from '@/ui/themeReveal';

import '../../global.css';

SplashScreen.preventAutoHideAsync();

// Rendered inside SQLiteProvider, so it mounts only after migrations finish.
function HideSplash() {
  useEffect(() => {
    startSplashCap();
  }, []);
  return null;
}

// Inside PreferencesProvider: the stored theme is already applied when this first reads the scheme.
function Navigation() {
  const scheme = useColorScheme() ?? 'dark';
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const c = colors[scheme];
  // Navigation paints its own background; point it at the tokens.
  const navTheme = {
    ...base,
    colors: { ...base.colors, background: c.bg, card: c.surface, text: c.text, border: c.line, primary: c.accent },
  };
  return (
    <ThemeProvider value={navTheme}>
      <Stack screenOptions={{ headerShown: false }} />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrateDbIfNeeded}>
      <HideSplash />
      <PreferencesProvider>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <ThemeRoot>
            <KeyboardProvider>
              <Navigation />
            </KeyboardProvider>
          </ThemeRoot>
        </GestureHandlerRootView>
      </PreferencesProvider>
    </SQLiteProvider>
  );
}
