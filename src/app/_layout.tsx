import '../global.css';

import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { JetBrainsMono_400Regular } from '@expo-google-fonts/jetbrains-mono/400Regular';
import { JetBrainsMono_700Bold } from '@expo-google-fonts/jetbrains-mono/700Bold';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { SQLiteProvider, type SQLiteDatabase } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppStartup } from '@/components/ui/AppStartup';
import {
  MotionProvider,
  useReducedMotionPreference,
} from '@/components/ui/Motion';
import { NavigationGuardProvider } from '@/components/ui/NavigationGuard';
import { SaveNoticeProvider } from '@/components/ui/SaveNotice';
import { DATABASE_NAME, initializeDatabase } from '@/db/client';
import { AppThemeProvider, useAppTheme } from '@/theme/AppThemeProvider';

export default function RootLayout() {
  return (
    <MotionProvider>
      <AppThemeProvider>
        <RootContent />
      </AppThemeProvider>
    </MotionProvider>
  );
}

function RootContent() {
  const reduced = useReducedMotionPreference();
  const { colors, mode, ready: themeReady } = useAppTheme();
  const baseTheme = mode === 'dark' ? DarkTheme : DefaultTheme;
  const theme = {
    ...baseTheme,
    colors: {
      ...baseTheme.colors,
      primary: colors.accent,
      background: colors.background,
      card: colors.surface.raised,
      text: colors.foreground,
      border: colors.border.default,
    },
  };
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    JetBrainsMono_400Regular,
    JetBrainsMono_700Bold,
  });
  const [attempt, setAttempt] = useState(0);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const onInit = useCallback(async (database: SQLiteDatabase) => {
    try {
      await initializeDatabase(database);
      setReady(true);
    } catch (error) {
      await database.closeAsync();
      throw error;
    }
  }, []);

  const onError = useCallback((error: Error) => {
    // SQLiteProvider invokes this during render; update our state afterward.
    queueMicrotask(() => setError(error));
  }, []);

  function retry() {
    setReady(false);
    setError(null);
    setAttempt((value) => value + 1);
  }

  return (
    <ThemeProvider value={theme}>
      <SafeAreaProvider>
        <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
        {!themeReady || (!fontsLoaded && !fontError) ? (
          <AppStartup />
        ) : error ? (
          <AppStartup onRetry={retry} />
        ) : (
          <>
            {!ready && <AppStartup />}
            <SQLiteProvider
              key={attempt}
              databaseName={DATABASE_NAME}
              onInit={onInit}
              onError={onError}
            >
              <NavigationGuardProvider>
                <SaveNoticeProvider>
                  <Stack
                    screenOptions={{
                      headerShown: false,
                      animation: reduced ? 'none' : 'slide_from_right',
                      contentStyle: { backgroundColor: colors.background },
                    }}
                  >
                    <Stack.Screen
                      name="(tabs)"
                      options={{ headerShown: false }}
                    />
                  </Stack>
                </SaveNoticeProvider>
              </NavigationGuardProvider>
            </SQLiteProvider>
          </>
        )}
      </SafeAreaProvider>
    </ThemeProvider>
  );
}
