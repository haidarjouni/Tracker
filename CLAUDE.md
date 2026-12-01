# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## What this is

Tracker: a local-only Android app (Expo, React Native) that logs body weight daily and waist weekly, and shows trend graphs and weekly averages. No backend, no accounts. A Hevy-style lifting tracker is planned later in the same app and SQLite database.

**Current state: scaffold only.** `src/` is the unmodified `create-expo-app` default template (SDK 58). No feature code, tests, NativeWind, SQLite or chart code exists yet.

The approved design and build order is `docs/superpowers/specs/2026-11-30-tracker-v1-design.md`. Read it before any feature work; it holds the product decisions, data model, trend math and the planned code layout. UI code waits for the design phase (design tokens and per-screen specs) described there.

## Commands

```bash
npx expo start            # dev server
npx expo run:android      # local Android development build (needs Android Studio + JDK 17)
npx expo lint             # lint (first run sets up ESLint)
npx tsc --noEmit          # typecheck
npx expo install <pkg>    # add dependencies; never npm install <pkg>
```

No test runner is installed yet. The design plans `jest-expo` + `@testing-library/react-native`; once added, a single test runs with `npx jest path/to/file.test.ts`.

## Architecture notes

- Expo SDK 58, React Native 0.88, React 19, New Architecture (mandatory). `app.json` enables `typedRoutes` and the React Compiler, so do not add manual `useMemo`/`useCallback` for render performance.
- Routes live in `src/app/` (expo-router). Import alias `@/*` maps to `src/*`, `@/assets/*` to `assets/*`.
- Target is Android only. Code stays cross-platform, but iOS and web are not verified; template `.web.tsx` files and `web` config are leftovers.
- The app needs a development build, not Expo Go, once Skia and SQLite are added.
- Planned stack, not yet installed: NativeWind v4 + Tailwind 3, plain `expo-sqlite` with `PRAGMA user_version` migrations (no ORM), a hand-rolled chart on `@shopify/react-native-skia` + `d3-scale`/`d3-shape` + Reanimated, `expo-file-system` + `expo-sharing` + `expo-document-picker` for JSON backup. NativeWind v4 on SDK 58 is unverified; confirm before building on it.
- Measurements are stored in metric (kg, cm) and converted only for display.

## Project skills

`.claude/skills/` holds official Expo skills (`expo-overview`, `expo-router`, `expo-animation`, `expo-design-system`, `expo-native-ui`, `expo-ui`, `expo-dev-client`, `expo-project-structure`, `expo-upgrade`) and Callstack's `react-native-best-practices`. Load `expo-overview` first for Expo work. Versions are pinned in `skills-lock.json`; update with `npx skills update`.

`design/logo/` holds logo concept work; it is not part of the app build.
