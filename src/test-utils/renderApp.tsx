import { fireEvent, screen } from '@testing-library/react-native';
import { Slot } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import TabsLayout from '@/app/(tabs)/_layout';
import Dashboard from '@/app/(tabs)/index';
import Settings from '@/app/(tabs)/settings';
import { PreferencesProvider } from '@/hooks/usePreferences';
import { ThemeRoot } from '@/ui/themeReveal';

// Loaded untyped on purpose: its matcher typings redeclare the 'expect' module and hide RNTL's matchers
// (toBeDisabled, ...) from every test file in the project.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { renderRouter } = require('expo-router/testing-library') as {
  renderRouter: (routes: Record<string, () => React.ReactNode>, options: { initialUrl: string }) => Promise<unknown>;
};

// The real tab layout and screens under the providers the root layout adds.
// Screen tests mock expo-sqlite so useSQLiteContext() returns a test database.
function Root() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <PreferencesProvider>
        <ThemeRoot>
          <Slot />
        </ThemeRoot>
      </PreferencesProvider>
    </GestureHandlerRootView>
  );
}

// Starts on the Dashboard and switches tabs like a user: the router keeps state between renders in one file,
// so an initial URL alone is not reliable.
export async function renderApp(tab: 'dashboard' | 'settings' = 'dashboard') {
  await renderRouter(
    { _layout: Root, '(tabs)/_layout': TabsLayout, '(tabs)/index': Dashboard, '(tabs)/settings': Settings },
    { initialUrl: '/' },
  );
  const name = tab === 'settings' ? 'Settings' : 'Dashboard';
  await fireEvent.press(await screen.findByRole('tab', { name }));
}
