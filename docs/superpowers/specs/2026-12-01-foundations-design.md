# Foundations: working skeleton (design)

Parent spec: `2026-11-30-tracker-v1-design.md` (order of work step 4, plus the base of step 5).

## Intent

A real, working skeleton before any feature work: the app installs as its own development build, launches with the Tracker logo (no Expo branding in the app's own icon and splash), shows a blank "Welcome" screen styled from the design tokens, and has a working SQLite database proven by tests.

## Done looks like

- Launcher icon and splash are the Tracker `t.` mark (already configured in `app.json`; template Expo/React images removed).
- One screen: blank `bg` background, the word "Welcome" in Manrope, colours from tokens, follows system light/dark.
- SQLite database opens at launch and runs migration 1 (schema from the parent spec). No database UI.
- Jest tests pass for the database layer. `npx tsc --noEmit` and `npx expo lint` clean.
- Development build compiles and runs on the Android emulator (`Medium_Phone_API_35`); the user's phone is not connected yet.

## Non-goals

Feature screens, tabs, charts, stats/units/backup logic, a release build (a later step), iOS/web.

## Approaches (testing the database)

- **Jest shim over Node's built-in `node:sqlite` (picked):** implements the slice of expo-sqlite's async API the app uses, so DB code runs unchanged in tests. No new native dependency.
- `better-sqlite3` shim: same idea, adds a native npm dependency that must compile on Windows.
- Test only on device: no automated tests; rejected, the user asked for tests.

## Decisions

- User: development build for daily work; Expo Go not used.
- User: database proven by tests, not by UI.
- My call: NativeWind v4 is verified first (open risk in the parent spec). If it does not work on SDK 58, stop and ask the user before any SDK change.
- My call: `src/theme/tokens.ts` is the single source of token values; Tailwind config and (later) the Skia chart read from it, per `design/DESIGN.md`.
- My call: database layer for this phase = `migrations.ts` (migration 1 via `PRAGMA user_version`), `measurements.ts` (upsert by type+date, list by type, delete), `settings.ts` (get/set). Validation ranges from the parent spec are enforced at the write functions.
- My call: Manrope 400/500/600 embedded with the `expo-font` config plugin.

## Left to the builder

File shapes inside the layout from the parent spec, test names, jest config details.
