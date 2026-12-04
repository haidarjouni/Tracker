# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Keep this file current

Any change that alters what this file says (commands, stack, architecture, build setup, project state) must update this file in the same change. Re-run `/init` after larger changes and merge its suggestions here.

## Keep the knowledge graph current

`graphify-out/` (git-ignored) holds the project's graphify knowledge graph; `.graphifyignore` leaves out images and `.claude/skills/`. After any major change (several files created, changed, moved or deleted, or a feature finished), update the graph before calling the task done, without being asked:

- Code changes: `graphify update .` (AST only, free). Add `--force` when deleted code makes the graph smaller.
- Docs changes too (`docs/`, `design/`, `*.md`): run the graphify skill with `. --update`, which re-reads changed docs with the model.

Small edits (typo, one-file fix) need no update.

## What this is

Tracker: a local-only Android app (Expo, React Native) that logs body weight daily, waist weekly and steps daily, and shows trend graphs and weekly averages. No backend, no accounts. A Hevy-style lifting tracker is planned later in the same app and SQLite database.

**Current state: Phase 1 "Log weight", Phase 2 "Settings", core metrics, Backup, Waist, Steps and History built.** Three tabs: Dashboard (`src/app/(tabs)/index.tsx`), History (`src/app/(tabs)/history.tsx`) and Settings (`src/app/(tabs)/settings.tsx`). Dashboard: top app bar, log card (first run / not logged today / logged today), waist prompt card (shown when no waist entry or the last is ≥ 7 days old), weight card (7-day average, to target, vs last week, 4-week rate, goal meta), Steps today card (always shown: count of target, `ProgressBar`, "Log steps" or edit icon, "Goal hit" row under the bar), Steps card (shown once a steps entry exists: "Target: N ›" meta, 7-day average / Goal hit / vs last week, `RangeTabs` + `Chart mode="bars"`, default 1M), waist card (hidden until the first entry; Latest with an edit icon, To target, vs previous, goal tag, `RangeTabs` 1M/3M/1Y/All + points chart, default 3M). Waist goal: lose / maintain + target (maintain: on target within 1.0 cm, steady within 0.5 cm), set from Settings › Goal › Waist or the card's goal tag. Spec `docs/superpowers/specs/2026-12-03-waist-design.md`, `design/pages/dashboard.md` "Waist" W1–W13, `goal-sheet.md` §14, `settings.md` §15. Steps spec: `docs/superpowers/specs/2026-12-03-steps-design.md`, `design/pages/dashboard.md` "Steps slice", `settings.md` §16. Log sheet for all three metrics (new mode has a Weight / Waist / Steps `RangeTabs` switch that clears the value and keeps the date; edit is locked to the entry type and opens any day via `editDate`; backdate via the Compose date picker, move, delete with confirm dialog and Undo; per-metric input rules: weight kg/lb, waist cm/in, steps whole 0-100,000) and goal sheet (lose / gain / maintain + target, clear with Undo). Snackbars, odometer numbers, cold-start entrance and save/delete/goal/undo choreography, predictive back scale on sheets. Settings (theme System / Light / Dark with a circular theme reveal, units kg / lb, Goal section with Weight and Waist rows opening the goal sheet and a Daily steps row opening the daily steps target sheet, also opened from the Steps card meta), values shown and entered in the chosen unit everywhere. The shared chart engine (`src/chart/`, spec `docs/superpowers/specs/2026-12-03-chart-engine-design.md`) is used by the waist card (`points` mode) and the Steps card (`bars` mode); the weight card has no chart yet. History (spec `docs/superpowers/specs/2026-12-03-history-design.md`, `design/pages/history.md`): every entry newest first with sticky month headers, type filter chips (All / Weight / Waist / Steps, `ChoiceGroup` `hug`, in memory only), `+` opens the log sheet on the filter's type, row tap opens edit, swipe left (`SwipeRow`, DESIGN.md §5.22) or the TalkBack action "Delete entry" deletes at once with a named Undo snackbar. The data layer and log sheet for waist and steps are done: spec `docs/superpowers/specs/2026-12-03-core-metrics-design.md`. Settings ends with a Backup section (export to a remembered folder, import with a confirm dialog, full-screen confetti celebration after every export and every import; spec `docs/superpowers/specs/2026-12-03-backup-design.md`, `design/pages/settings.md` §14).

Docs to read before feature work:
- `docs/superpowers/specs/2026-11-30-tracker-v1-design.md`: product decisions, data model, trend math, planned code layout, order of work.
- `design/DESIGN.md`: design tokens, components, chart grammar, motion. `design/pages/*.md`: per-screen specs.
- `docs/superpowers/plans/`: implementation plans already executed (foundations).

## Commands

```bash
npx expo run:android      # build + install the dev build, start Metro (see Windows build setup)
npx expo start            # Metro only, once the dev build is installed
npm test                  # all Jest tests
npx jest src/db/__tests__/measurements.test.ts   # one file
npx jest -t "upsert same day replaces"           # one test by name
npx tsc --noEmit          # typecheck
npx expo lint             # lint (eslint-config-expo, flat config)
npx expo install <pkg>    # add dependencies; never npm install <pkg>
```

On Windows PowerShell, dev-only installs need `npx expo install <pkg> "--" --dev`; otherwise they land in `dependencies`.

Run tests, typecheck and lint before calling a task done.

## Architecture

- Expo SDK 58, React Native 0.88, React 19, New Architecture (mandatory). `app.json` enables `typedRoutes` and the React Compiler, so do not add manual `useMemo`/`useCallback` for render performance.
- Routes live in `src/app/` (expo-router). Import alias `@/*` maps to `src/*`. Tabs: `src/app/(tabs)/_layout.tsx` (JS `Tabs`, custom `NavigationBar`, screens declared from one `DESTINATIONS` list; SDK 58 renders nothing for undeclared screens), `(tabs)/index.tsx` (Dashboard), `(tabs)/history.tsx`, `(tabs)/settings.tsx`. A new tab = one route file + one entry.
- Target is Android only. Development build, not Expo Go. `android/` is generated (CNG, git-ignored); configure native behaviour in `app.json` / config plugins.
- **Libraries for the remaining v1 features are installed** (2026-12-03, one native rebuild for all): charts use `d3-scale` (values to positions, ticks) + `d3-shape` (`curveMonotoneX` path string for `Skia.Path.MakeFromSVGString`) with `@shopify/react-native-skia`; backup uses `expo-file-system` only (`Directory.pickDirectoryAsync` for the export folder, its URI kept in setting `backup_folder_uri`; `File.pickFileAsync` + a bounded `readBytes` for import). `expo-sharing` stays installed but is unused (its config plugin is left out of `app.json`). Steps need nothing new. No haptics in v1.
- **Root layout** (`src/app/_layout.tsx`): `SQLiteProvider` runs `migrateDbIfNeeded` on open; a `HideSplash` child starts the 500 ms splash cap after migrations. `PreferencesProvider` (`src/hooks/usePreferences.tsx`, theme + units, one source of truth) renders nothing until the stored theme is applied with `Appearance.setColorScheme`, so the first frame is in the chosen theme. **Colours come from `useScheme()` (`src/hooks/useScheme.ts`), never `useColorScheme()`**: it resolves the theme preference in JS (System follows the phone through an `Appearance` listener in `PreferencesProvider`), so every colour switches on the same render without waiting for Android's `appearanceChanged` event. Theme changes are optimistic: the switch never waits for the DB write; `setTheme` rejects if the write fails and Settings shows "Couldn't save theme". `ThemeRoot` (`src/ui/themeReveal.tsx`) is the root view: colour variables via NativeWind `vars(themeVars(scheme))`, an explicit `StatusBar` style from the scheme, and the theme reveal overlay (Skia `makeImageFromView` snapshot + growing circle hole, `revealTheme()`; the hole opens on the render after the new scheme applies, taps during a reveal are ignored). Spec: `docs/superpowers/specs/2026-12-04-performance-design.md`. A react-navigation `ThemeProvider` built from token colours stops the navigator painting its own default background over them.
- **Overlay host** (`src/ui/overlay.tsx`, in the tab layout): screens render sheets and dialogs through `<Overlay modal>` so they sit above the navigation bar; the host owns the snackbar (`useSnackbar()`, 16 dp above the bar, survives tab switches) and hides the bar from TalkBack while a modal is open. `TrackerDataProvider` (`useTrackerData`) shares all data between tabs: `entries` keyed by type (`entries.weight|waist|steps`, each date ASC), `goal`, `waistGoal` (`{ direction: 'lose' | 'maintain', targetCm }` or null), `targetSteps` (10,000 when unset), `reload`.
- **Design tokens**: `src/theme/tokens.ts` is the only place raw hex lives. `tailwind.config.js` requires it for font sizes, spacing and radii; colours are `rgb(var(--token) / <alpha-value>)` filled by `themeVars()`. Skia chart code (later) reads `tokens.ts` directly. Tailwind units are px, so 1 unit = 1 dp.
- **NativeWind 4.2.7 + Tailwind 3.4** (verified working on SDK 58). Setup files: `babel.config.js`, `metro.config.js`, root `global.css`, `nativewind-env.d.ts`. React Native `Text` does not inherit font family: every text needs `font-sans` (Manrope) explicitly.
- **Font**: Manrope 400/500/600 embedded at build time by the `expo-font` plugin in `app.json` as one family `Manrope`; weights select faces (`font-normal`/`font-medium`/`font-semibold`).
- **Database** (`src/db/`): plain `expo-sqlite`, no ORM. Every function takes the `SQLiteDatabase` as its first argument (`useSQLiteContext()` in components). Migrations use `PRAGMA user_version` inside one transaction; add migration N as a new `if (current < N)` step and bump `DATABASE_VERSION`. Writes validate before SQL and throw `RangeError` (weight 20-400 kg, waist 30-250 cm, steps whole 0-100,000; dates `YYYY-MM-DD`). One row per `(type, date)` via `ON CONFLICT ... DO UPDATE`. Stored metric; convert only for display. Targets live in `settings` and go through `getTargets` / `saveTargetSteps` (whole 1-100,000) and `getWaistGoal` / `saveWaistGoal` (direction + 30-250 cm, one transaction) / `clearWaistGoal` in `src/db/settings.ts`. Setting `waist_goal_direction` pairs with `target_waist_cm`; a target with no valid direction reads as lose. Backup drops a direction without a target on export and rejects it on import.
- **Code layout**: `src/lib/` pure logic (dates, units incl. per-metric `parseValue`/`formatValue`/`inputText`/`spokenValue`/`valueBounds`/`formatDelta`/`spokenDelta`/`formatToGoValue`, stats, waist stats and prompt (`waist.ts`), waist save effect: landing + prompt change (`waistSave.ts`), goal preview, odometer plan, save outcome, sheet gesture math) with unit tests. `src/components/` shared UI (Button, IconButton, Sheet, Dialog, Snackbar, ChoiceGroup, NumericInput, HelperLine, InlineNotice, Odometer, TopAppBar, NavigationBar, SectionHeader, SettingsRow, DataError, ProgressBar (DESIGN.md §5.15), SwipeRow (swipe-to-delete row + `Collapsible`, gesture math in `src/lib/swipe.ts`), RangeTabs: DESIGN.md §5.7 segmented control for switching a view or entry type, reuse it for chart ranges). Dashboard motion: `delays(cause, aboveChanged)`; whether the log card or the Steps today card changes and whether the steps chart lands per save/delete/undo is the pure `eventMotion()` in `src/lib/dashboardMotion.ts` (tested); waist has `waistSave.ts`. Steps stats: `stepsStats()` in `src/lib/stats.ts` (unlogged days skipped). A Settings section = `SectionHeader` + `SettingsRow`s or a `fill` `ChoiceGroup`. `src/features/dashboard|log|goal|steps|backup|history/` screen parts (`history/`: `HistoryRow`, `useHistoryDeletes` delete/Undo/pending-row state, tested with `test-db`; rows built by `src/lib/history.ts` `buildHistory`; `steps/`: `TargetStepsForm` + `TargetStepsSheet`, rendered by the Dashboard and Settings like `GoalSheet`; `backup/`: `files.ts` folder and file I/O, `backupText.ts` dialog and celebration copy, `confetti.ts` + `BackupCelebration.tsx`); `src/db/backup.ts` builds, parses (untrusted file: 5 MB cap, whitelist, `BackupError` reasons) and applies a backup in one transaction; forms (`LogForm` takes `type`, optional `editDate`, `entries` by type and `units`; `GoalForm` takes `units` and `metric: 'weight' | 'waist'`, default weight; waist offers lose / maintain) are tested directly, the `*Sheet` wrappers add the `Sheet`. `src/hooks/` (`useToday`, `useTrackerData`, `usePreferences`). `src/motion/` springs (`spring()`, `quickFade`), `usePress`, `delays()` choreography, `transitions.ts` layout-animation builders. `src/ui/` splash control (`hideSplashOnce`, `onSplashHidden`, 500 ms cap), `a11y.ts` (`focusElement`, `announce`), `dialogOpen.ts`.
- **Chart engine** (`src/chart/`). Pages use it and never edit it; each page writes its own readout and TalkBack strings.
  - `Chart.tsx` is one Skia component with `mode: 'line' | 'points' | 'bars'`. Its public API is `ChartProps`, and the card holds the range state, shared with `RangeTabs`. It takes values in display units, plus a `goal`, formatters, `renderReadout(sel)`, `a11yLabel`, `a11yValue(sel)`, the state texts and an optional `land`.
  - Pure, tested modules:
    - `days.ts`: day index; `toPoints` drops bad dates and non-finite values.
    - `scales.ts`: range windows ending today, y scales with the goal line or a pinned label, x ticks, and `toMatrix` with an 8 dp inset.
    - `series.ts`: the 7-day trailing trend, which stops on the last entry and breaks after 7 or more missing days; thinning; dot downsampling; bar buckets (daily, ISO week on 1Y, month on All); `linePath`; `windowPoints`.
    - `marks.ts`: the scrub targets.
    - `scrub.ts`: worklets.
  - Range zoom: the path is built once in data space over the old ∪ new window. Four shared values (`sx`, `sy`, `tx`, `ty`) spring to the new `toMatrix` and transform it per frame, so the stroke width stays fixed. The old window is dropped when the spring settles.
  - Chart.tsx must stay compilable by the React Compiler: no eslint suppressions, no `??=`.
  - Skia labels use Manrope through `matchFont`, or the `@expo-google-fonts/manrope` TTF as a fallback. They have no tabular digits and no font scale.
  - Personal test data (`**/__tests__/fixtures/*.csv`, `*.xls*`) is git-ignored. Tests that read it skip when it is missing.
- **Sheets** are in-tree overlays (`Sheet`), not routes or `Modal`. Gesture Handler v3 hook API (`usePanGesture`); keyboard tracking with `react-native-keyboard-controller` (`KeyboardProvider` in the root layout). Back: `BackHandler` listener (first Back hides the keyboard); with the keyboard hidden and no dialog on top, the local module `modules/predictive-back/` (Kotlin `OnBackPressedCallback`, events `onBackProgress` / `onBackCancelled` / `onBackCommitted`) drives the predictive back scale. `app.json` sets `predictiveBackGestureEnabled: true`.
- **Jest setup** (`jest.setup.js`): Reanimated `setUpTests()`, Gesture Handler jest setup, keyboard-controller and safe-area mocks, Worklets `getUIRuntimeHolder` stub, `@expo/ui/jetpack-compose` mock, Skia mock (`makeImageFromView` rejects, so the theme applies instantly, though a test can resolve a snapshot; `Canvas`/`Group` render their children; `Path`/`Circle`/`Line`/`Points`/`Text` are `jest.fn`, so chart tests read their props; `Skia.Path.MakeFromSVGString` is a `jest.fn`), `View.measureInWindow` that calls back. d3 packages are ESM-only (`.mjs`), which the preset does not transform, so `package.json` `jest.moduleNameMapper` points `d3-*` and `internmap` at their CommonJS `dist/<name>.js` builds. No whole-app or screen tests: never render the tab layout or use `renderRouter` in a test (three such files took 113 s and were removed on 2026-12-02). Test pure logic in `src/lib`, the DB layer, and single components or forms (`LogForm`, `GoalForm`); the user checks screens by hand with hot reload. Components using gestures render inside `GestureHandlerRootView` in tests. RNTL 14 `fireEvent` resolves with the handler's promise.
- **DB tests** run without the native module: `src/db/test-db.ts` wraps Node's built-in `node:sqlite` in the slice of the expo-sqlite async API the code uses. It prints an `ExperimentalWarning`; that is expected. Import `SQLiteDatabase` with `import type` so tests never load `expo-sqlite`. TypeScript 6 does not auto-include `@types`, so test files import `describe`/`test`/`expect` from `@jest/globals`.

## Worktrees

Feature branches live in `.worktrees/<name>` (git-ignored): `git worktree add .worktrees/<name> -b feat/<name>`, then `npm ci` inside it. The root's Jest (`testPathIgnorePatterns`, `modulePathIgnorePatterns`), `tsconfig.json` `exclude`, eslint `ignores`, Metro `resolver.blockList` (anchored to the checkout root, so Metro started inside a worktree still sees its own files) and `.graphifyignore` all skip `.worktrees/`. Metro started inside a worktree works with the installed dev build as long as the branch has no native change. Commit and push feature branches; the user merges into `main`.

## Windows build setup (this machine)

The Windows user folder has a space (`C:\Users\Haidar Jouni`), which breaks native Android builds in three ways; Skia adds a fourth. Machine-local fixes, nothing committed:

1. Java's internal pipe fails (`Unable to establish loopback connection`) with the 8.3 short temp path. Fix: user env var `JAVA_TOOL_OPTIONS=-Djdk.net.unixdomain.tmpdir=C:\_work\.jdk-tmp`.
2. CMake calls clang by its short name `CLANG_~1.EXE`, which runs as a C compiler, so C++ links fail (`undefined symbol: std::__ndk1::...`). Fix: SDK reached through the junction `C:\_work\android-sdk` (points to `%LOCALAPPDATA%\Android\Sdk`), user env var `ANDROID_HOME=C:\_work\android-sdk`.
3. The ninja bundled with CMake 3.22.1 (1.10.2) fails on paths over 260 characters. Fix: `android/local.properties` with `sdk.dir=C:/_work/android-sdk` and `cmake.dir=C:/_work/android-sdk/cmake/4.0.3` (ninja 1.12.1). Windows `LongPathsEnabled` is already on. `npx expo prebuild --clean` deletes `android/`, so recreate this file after it.

4. CMake 4.0.3 refuses `@shopify/react-native-skia`'s old `cmake_minimum_required` (< 3.5). Fix: set `CMAKE_POLICY_VERSION_MINIMUM=3.5` in the environment for native builds (stop the Gradle daemon first so it picks it up).

Native changes come first: when a feature needs a new native library or native config, install it and rebuild the app before any implementer agent starts, and have the user confirm the app opens. The user checks screens by hand with hot reload; agents do not run the phone, emulator or native builds unless asked.

Native config changes (`app.json` plugins, splash, a new local module in `modules/`) need `npx expo prebuild --platform android --no-install`, then recreate `android/local.properties` as above, then `npx expo run:android`.

Phone stuck on a blank screen or "connecting to dev server": the dev client reopens the last Metro URL, which goes stale when the PC's Wi-Fi IP changes. Fix over USB: `adb reverse tcp:8081 tcp:8081`, then `adb shell am start -a android.intent.action.VIEW -d "exp+tracker://expo-development-client/?url=http%3A%2F%2Flocalhost%3A8081"`.

Use the SDK's `adb` (`platform-tools`), not the older Chocolatey `adb` on PATH; mixing the two leaves the emulator `offline`. Emulator: `Medium_Phone_API_35` (cold boot with `-no-snapshot` if it hangs on snapshot load).

## Project skills

`.claude/skills/` holds official Expo skills (`expo-overview`, `expo-router`, `expo-animation`, `expo-design-system`, `expo-native-ui`, `expo-ui`, `expo-dev-client`, `expo-project-structure`, `expo-upgrade`) and Callstack's `react-native-best-practices`. Load `expo-overview` first for Expo work. Versions are pinned in `skills-lock.json`; update with `npx skills update`.

`design/logo/` holds logo concept work and the final brand kit (`design/logo/final/`); it is not part of the app build.
