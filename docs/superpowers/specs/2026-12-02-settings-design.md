# Phase 2: Settings (design)

Parent spec: `2026-11-30-tracker-v1-design.md`. Builds on `2026-12-01-log-weight-design.md` (Phase 1, shipped on `main`).
Existing screen specs this phase revises: `design/pages/settings.md` (rewrite to this scope), `design/DESIGN.md` §5.4 navigation bar, §4 motion (theme reveal), §1 theme rule ("follows system" becomes a user choice), `design/pages/dashboard.md` (navigation bar, unit-aware copy).

## Intent

Settings becomes the shared base for the features that follow (Waist, Steps, History). The owner plans to build those in parallel git worktrees. Each of them must find the Settings screen and the bottom navigation bar already there and only add its own section or tab, never create the screen. So this phase builds the screen, the navigation, and the three settings the owner asked for now: theme, units and goal. Nothing more.

## Goals

- A Settings screen reachable from a bottom navigation bar with two tabs: Dashboard and Settings.
- Appearance: System / Light / Dark. Default System. Changing it plays a circular reveal from the tapped button.
- Units: metric (kg, cm) / imperial (lb, in). Weight shows and is entered in the chosen unit everywhere.
- Goal: one row showing the current goal; tapping it opens the existing goal sheet.
- Settings pieces (section header, list row, segmented control) are reusable, so later worktrees add a section in a few lines.

## Non-goals (this phase)

- Target waist row, daily step target row (they arrive with Waist and Steps).
- Export / import backup.
- About footer (logo, version, privacy line).
- History tab or any placeholder for it.
- Any visible use of cm / in (stored now, shown once Waist exists).
- Haptics.

## Anti-goals (failure even if it works)

- A wrong-theme flash at app start (light frame before dark, or the reverse) when the user picked a theme.
- A theme reveal that stutters, shows a misaligned snapshot (offset under the status bar) or leaves a stale frame behind.
- Sheets or dialogs that slide up behind the navigation bar, or a bar that TalkBack can reach while a sheet is open.
- A lb value that reads back differently from what was typed (180.0 lb saved must show 180.0 lb).
- Settings code that later worktrees have to restructure to add their section.

## Decisions made with the user (2026-12-02)

| Topic | Decision |
|---|---|
| Purpose | Shared base for parallel worktrees: screen + nav exist once; features add sections and tabs. |
| Scope now | Shell + theme + units + goal. Nothing else. |
| Theme choice | System / Light / Dark, default System. |
| Theme control | Three-segment control on screen (same style as Units), not a row opening a sheet. |
| Theme motion | Circular reveal: the new theme grows as a circle from the tapped segment (Telegram style). |
| Navigation | Real bottom navigation bar now, two tabs (Dashboard, Settings). History adds its tab later, between them. |
| Goal | One row in the Goal section, label "Weight" (my call 2026-12-02, so Waist can add "Target waist" beside it), value "Lose to 78.0 kg" / "Not set", that opens the existing goal sheet. Keeps Phase 1's both-or-nothing rule. |
| Units | One pair: "kg, cm" / "lb, in". |

## Approaches

### Navigation bar

- **JS `Tabs` from expo-router with our own tab bar component (picked by the user).** The bar is ordinary React Native views drawn from our tokens (M3 indicator pill, labels always shown, no switch animation, per DESIGN.md §5.4). It recolours with the theme like everything else, and the theme snapshot captures it. Cost: one small tab bar component.
- `NativeTabs` (`expo-router/native-tabs`, SDK 58): real platform Material bar, but it sits in the native hierarchy above React Native views, so in-tree sheets would likely slide under it; runtime recolouring and snapshot capture are unverified. Rejected: too many unknowns for a base other features build on.

### Theme reveal

- **Own: Skia snapshot + growing circle mask on Reanimated (picked by the user).** `@shopify/react-native-skia` (SDK 58 pins 2.14.0) is needed for the charts anyway. Cost: one overlay component.
- `react-native-theme-transition` (third-party, Skia-based, has a circular reveal): least code, but maintenance and licence unverified, and it manages the System/Light/Dark preference itself, which clashes with storing it in SQLite. Rejected.
- Native Kotlin module (like `modules/predictive-back/`) using a window bitmap + `ViewAnimationUtils.createCircularReveal`: captures everything including system bars, smoothest. Rejected as the first choice for native code cost; it is the **fallback** if the Skia path fails the emulator check (below).

## Design

### Navigation and routes

- Routes move into a tab group: `src/app/(tabs)/_layout.tsx` (JS `Tabs`, custom `tabBar`), `src/app/(tabs)/index.tsx` (Dashboard, moved from `src/app/index.tsx`), `src/app/(tabs)/settings.tsx`.
- Tab bar per DESIGN.md §5.4: 80 dp + bottom inset, `surface`, top hairline `line`, Feather `bar-chart-2` / `settings`, indicator pill 64 × 32 `accent-container`, labels always visible, no switch animation. With two tabs now, built so a third (History, `list`) is one more entry.
- Back: on Settings, Back goes to Dashboard (tab history); on Dashboard with nothing open, Back exits (Android back-to-home preview, unchanged).

### Overlay host (sheets and dialogs above the bar)

With JS tabs the bar is a sibling of the screen, so a sheet drawn inside a screen cannot cover it. Sheets, their scrim, dialogs and snackbars render in one overlay layer above the tabs (a small host in the tab layout that screens render into). While a sheet or dialog is open, the tab bar is hidden from TalkBack the same way the screen content already is (`importantForAccessibility="no-hide-descendants"`). Existing behaviour must not change: Back handling, the `predictive-back` scale, keyboard tracking, focus return and the Phase 1 choreography. Mechanism (own context host vs a portal library) is the builder's call; prefer no new dependency.

- My call: snackbars sit just above the navigation bar (bar stays visible), not over it. The host owns the snackbar, so a snackbar with Undo ("Goal cleared", "Deleted") survives a tab switch and its Undo still works.
- My call: the Dashboard top app bar stays as is (logo + `+`); no settings icon there. The navigation bar is the only way in.
- Wide screens (≥ 600 dp navigation rail from the old spec) are out of scope.

### Theme

- New setting key `theme`: `'system' | 'light' | 'dark'`. Missing = `'system'`. Added to `SettingKey`; no migration needed (key/value table).
- Applying: `Appearance.setColorScheme('light' | 'dark' | 'auto')` ('auto' for System; verified in RN docs, Android behaviour to be checked on the emulator). The root layout keeps reading `useColorScheme()`, so NativeWind `vars(themeVars(scheme))`, the navigation theme and native pickers (Compose date picker) all follow the override.
- Start-up: the theme is read from SQLite and applied before the splash hides (same gate as migrations; the 500 ms splash cap still applies). The splash itself follows the phone (build-time resource; cannot change at runtime).
- Status bar and Android navigation bar icons: light in dark theme, dark in light theme, following the app's theme, not the phone's.

### Theme reveal

1. Tap a segment that changes the effective theme.
2. Snapshot the root view (`makeImageFromView`, root view `collapsable={false}`).
3. Show the snapshot as a full-screen overlay; switch the theme underneath.
4. Cut a circle out of the snapshot, centred on the tapped segment, growing until it covers the farthest screen corner; the new theme shows through. Remove the overlay when done.
- My call: the circle's origin is the centre of the tapped segment, whether chosen by touch, TalkBack or keyboard.
- Duration and spring: a DESIGN.md motion token (designer picks; M3 Expressive standard, no overshoot). Touches are blocked during the reveal.
- No reveal (instant switch) when: Reduced motion is on; System is picked and the phone's theme equals the current one (nothing visibly changes); the snapshot fails (log nothing to the user; just switch).
- Status bar icons flip at the start; the snapshot covers the area under the transparent status bar.
- **Emulator check first (first build step):** snapshot aligned edge-to-edge (no status-bar offset, known Skia issue #2773), tab bar captured, snapshot time acceptable (target under ~100 ms on `Medium_Phone_API_35`), and `Appearance.setColorScheme` flips the Compose date picker. If alignment or capture fails, switch to the native-module fallback and tell the owner before building it.

### Units

- Existing key `units`: `'metric' | 'imperial'`. Missing = `'metric'`. Switching applies at once everywhere, no confirmation. Stored data is never changed.
- One place owns the current unit (a hook/context reading the setting) so the Dashboard, log sheet and goal sheet re-render on change.
- `src/lib/units.ts` becomes unit-aware: format, spoken text ("pounds"), delta, parse and bounds take the unit. 1 lb = 0.45359237 kg.
- Display: lb with 1 decimal, like kg. Deltas computed in kg, converted for display.
- Entry in lb: parse, round to 0.1 lb, check range 44.1–881.8 lb (20–400 kg converted, rounded inward), convert to kg **without rounding** and store that. So 180.0 lb reads back as 180.0 lb. DB validation (20–400 kg) is unchanged.
- Goal target follows the same rule in the goal sheet.
- My call: when an edit is saved and the parsed value equals the prefilled value (in the current unit), the original stored kg is kept, so opening an 80.0 kg entry in lb (176.4) and saving untouched never drifts it to 80.0007 kg. Same in the goal sheet.
- Copy that names kg changes with the unit (e.g. Dashboard first-run "Weight is in kg." → "Weight is in lb.").
- cm / in: stored by the same setting; no screen shows waist yet.

### Goal row

- Row "Goal" with trailing value: "Lose to 78.0 kg" / "Gain to 82.0 kg" / "Maintain 78.0 kg" / "Not set", in the current unit, `chevron-right`. Exact copy is the designer's call.
- Tap opens the existing `GoalSheet` over Settings (same save, clear and Undo behaviour as on the Dashboard; the "Goal cleared" snackbar with Undo shows on Settings).

### Settings screen

- Top app bar "Settings" (DESIGN.md §5.3). Sections in order: Appearance, Units, Goal.
- Reusable parts: section header, list row (one- and two-line, trailing value, chevron), segmented control (2 or 3 segments, radio-group semantics, sliding thumb). Later features add a section by composing these.
- Accessibility per `design/pages/settings.md` §10 (radio groups "Theme" and "Units", headers, row labels with values).

## Constraints

- Expo SDK 58, RN 0.88, New Architecture, Android only, development build. Add Skia with `npx expo install @shopify/react-native-skia` (native change: prebuild + recreate `android/local.properties`, per CLAUDE.md).
- NativeWind tokens only; raw hex only in `src/theme/tokens.ts`. React Compiler on: no manual memoisation.
- DB functions take `SQLiteDatabase` first; validate before SQL; `RangeError` on bad values (new: `theme` and `units` values).
- Motion via `src/motion/` springs; reduced-motion fallbacks for everything new.

## Order of work

1. Emulator check of the reveal path (see Theme reveal). Decide Skia vs native fallback.
2. Designer rewrites `design/pages/settings.md` to this scope (the old version, with direction segments, value sheets, waist, steps, backup, About and the rail, is superseded) and revises and the DESIGN.md sections listed at the top (nav bar, reveal motion token, theme rule, segmented control states).
3. Build by roles: backend (settings keys, validation, units lib, theme/units read at start-up, tests) and frontend (tabs, overlay host, Settings screen, reveal, unit-aware Dashboard/sheets), then glue, review, security audit, one device test.

## Left to the builder

- Overlay host mechanism (context host preferred over a new dependency).
- Where the unit and theme state live (context vs hook over SQLite), as long as one source of truth.
- Reveal implementation details (Skia `Canvas` + clip path vs mask), within the motion spec.

## Known gaps (user decisions 2026-12-02)

- Android navigation bar icon colour is set once at window creation from the phone's night mode; `Appearance.setColorScheme` does not change it. Visible only with 3-button navigation. Left as is (user); fix later with `expo-navigation-bar` or a small Kotlin call if it shows.
- No device test this phase (user). Reveal alignment, tab bar capture, warm snapshot time, date picker following the override, cold-start no-flash, TalkBack, large font and Back during the reveal are unverified on device.

## Testing

- Unit: units conversion and parse/bounds in lb (round-trip 180.0 lb, bounds 44.1 / 881.8), `theme` / `units` setting validation, goal row text.
- Component: Settings renders sections; segment selection writes the setting; goal row opens the sheet; Dashboard shows lb after switching.
- Device (once, end of phase): theme reveal from each segment in dark and light, reduced motion instant, no flash at cold start with each theme, sheets cover the tab bar on both tabs, TalkBack cannot reach the bar behind a sheet, Back from Settings, lb entry round-trip, date picker follows the app theme.
