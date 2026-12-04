# Performance pass: theme switch and History

Date: 2026-12-04. Branch `feat/perf`. Small change.

## Why

- Switching theme in Settings feels slow, and often shows the old light screen for a moment before dark arrives.
- The History tab is slow to open and to switch to.

The app should feel instant. The weight chart comes after this pass.

## Findings

Theme (`src/ui/themeReveal.tsx`, `src/hooks/usePreferences.tsx`):
- The reveal takes a Skia snapshot of the old theme, calls `Appearance.setColorScheme`, then waits for Android's `appearanceChanged` event before opening the circle (`useColorScheme()` only updates on that event).
- A 300 ms fallback timer (`themeReveal.tsx:89`) removes the snapshot if the event is late. The old screen shows, then the new theme arrives: the flash.
- 33 files pick colours with `useColorScheme()`, so they also wait for the native event.
- `changingTheme` unlocks at apply time while the reveal is still running, so a second tap cuts with no animation (`themeReveal.tsx:69`).
- The DB write is already off the visual path.

History (`src/app/(tabs)/history.tsx`):
- `Animated.FlatList` with `windowSize={7}`: about 7 screens of heavy rows (pan gesture, about 10 shared values each) stay mounted.
- `buildHistory` runs every render on arrays that `useHistoryDeletes` rebuilds every render, and `renderItem` is inline, so the React Compiler cannot skip work: every History render redraws every mounted row.
- All entries are in memory (`TrackerDataProvider`); there is no fetching to batch.

## Goals

- Theme: colours change on the frame after the tap; the circle reveal starts right away; no flash.
- History: opening and switching to the tab feels instant with years of entries; scrolling stays smooth.

## Non-goals

- The weight chart.
- Changing the data architecture.
- New libraries. FlashList only in a later pass, if History is still slow on the phone.

## Anti-goals

- Losing the circle reveal: the user wants it kept.
- A fallback that drops the snapshot and shows the old theme again.

## Decisions (user)

- Keep the circle reveal and its snapshot.
- Remove the 300 ms fallback; nothing waits on Android before the circle starts.
- Optimistic theme: switch first, save after. The save never blocks the switch.
- Keep data architecture A: the full in-memory cache in `TrackerDataProvider`, loaded once and reloaded after writes. Revisit for the lifting tracker, whose data should be queried per screen.
- One frontend implementer does the parts in order; no parallel agents (small change).

## Design

1. **`useScheme()`**: one hook returning the resolved scheme (`'light' | 'dark'`) from the theme preference in `PreferencesProvider`: `light`/`dark` as chosen, `system` follows the OS. Replace every `useColorScheme()` in `src/` with it, so all colours switch on the same render.
2. **Theme reveal**: `ThemeRoot` reads `useScheme()`. On tap: snapshot the old theme, apply the new preference in JS (and call `Appearance.setColorScheme` for native parts without waiting), start the circle once the new colours have rendered. Remove the 300 ms fallback. Taps while a reveal runs are ignored. Reduced motion still applies instantly.
3. **Theme save**: written to the DB in the background after the switch. On failure the theme stays switched and Settings shows the snackbar "Couldn't save theme".
4. **History**: inputs to `buildHistory` and `renderItem` become referentially stable so the React Compiler memoizes them (rows rebuild only when entries, the filter or a pending delete change); `windowSize` lowered to about 5.

## Approaches considered

- Theme: (a) keep the reveal, drop the native wait (chosen); (b) instant cut, no reveal (rejected: user wants the circle); (c) crossfade (also needs a snapshot, no gain).
- History: (a) stabilize renders and shrink the window in `FlatList` (chosen, no new dependency); (b) switch to FlashList (later, if still slow); (c) page the data from SQLite (rejected: data is already in memory, the cost is rendering).
- Execution: one agent in order (chosen); parallel subagents after a shared `useScheme()` step; agent team; worktrees per agent (all more overhead than the change is worth).

## Left to the builder

- How `system` resolves synchronously in RN 0.88 (`Appearance.js`), and what the reveal does in the `system` case if the OS scheme is only known from the native event.
- Exact `windowSize`.
- Whether the compiler needs a code shape change or a bail-out fix in `history.tsx` / `useHistoryDeletes.ts`.
