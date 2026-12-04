import { createContext, use } from 'react';

export type Scheme = 'light' | 'dark';

// Provided by PreferencesProvider; the default is what a component rendered outside it sees (tests: light, as
// React Native's own jest Appearance reports).
export const SchemeCtx = createContext<Scheme>('light');

// The resolved theme (Light / Dark as chosen, System follows the phone). Changes on the same render as the
// preference, unlike `useColorScheme()`, which waits for Android's appearance event.
export const useScheme = (): Scheme => use(SchemeCtx);
