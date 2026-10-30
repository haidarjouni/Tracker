import '../global.css';

import { Stack } from 'expo-router';
import { SQLiteProvider, type SQLiteDatabase } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppStartup } from '@/components/ui/AppStartup';
import { DATABASE_NAME, initializeDatabase } from '@/db/client';

export default function RootLayout() {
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
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {error ? (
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
            <Stack>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            </Stack>
          </SQLiteProvider>
        </>
      )}
    </SafeAreaProvider>
  );
}
