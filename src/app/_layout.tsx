import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider } from 'expo-sqlite';
import { useEffect } from 'react';
import { View } from 'react-native';
import { useScheme } from '@/hooks/useScheme';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import { DATABASE_NAME, migrateDbIfNeeded } from '@/db/migrations';
import { LaunchIntro } from '@/features/launch/LaunchIntro';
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
  const scheme = useScheme();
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
    <View style={{ flex: 1 }}>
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
      {/* Outside SQLiteProvider and PreferencesProvider, which render nothing until ready: the intro draws first. */}
      <LaunchIntro />
    </View>
  );
}
