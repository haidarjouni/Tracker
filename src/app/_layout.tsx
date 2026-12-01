import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { vars } from 'nativewind';
import { useEffect } from 'react';
import { View, useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import { DATABASE_NAME, migrateDbIfNeeded } from '@/db/migrations';
import { colors, themeVars } from '@/theme/tokens';
import { startSplashCap } from '@/ui/splash';

import '../../global.css';

SplashScreen.preventAutoHideAsync();

// Rendered inside SQLiteProvider, so it mounts only after migrations finish.
function HideSplash() {
  useEffect(() => {
    startSplashCap();
  }, []);
  return null;
}

export default function RootLayout() {
  const scheme = useColorScheme() ?? 'dark';
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const c = colors[scheme];
  // Navigation paints its own background; point it at the tokens.
  const navTheme = {
    ...base,
    colors: { ...base.colors, background: c.bg, card: c.surface, text: c.text, border: c.line, primary: c.accent },
  };

  return (
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrateDbIfNeeded}>
      <HideSplash />
      <GestureHandlerRootView style={{ flex: 1 }}>
        <View className="flex-1 bg-bg" style={vars(themeVars(scheme))}>
          <KeyboardProvider>
            <ThemeProvider value={navTheme}>
              <Stack screenOptions={{ headerShown: false }} />
            </ThemeProvider>
          </KeyboardProvider>
          <StatusBar style="auto" />
        </View>
      </GestureHandlerRootView>
    </SQLiteProvider>
  );
}
