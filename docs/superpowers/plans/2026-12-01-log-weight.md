# Phase 1 "Log weight" Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Log, edit and delete today's (or a backdated) body weight from a custom bottom sheet, set a goal from a goal sheet, and show the dashboard log card and weight card (four stats, no chart), with M3 Expressive standard-spring motion and no bounce.

**Architecture:** Pure, unit-tested logic (`src/lib/`: dates, units, stats, odometer diff, save outcome, choreography, sheet gesture math) feeds thin React components. The dashboard (`src/app/index.tsx`) loads all weight entries and the goal into memory through one hook, renders the cards, and hosts the log sheet and goal sheet as in-tree overlays on one shared Reanimated + Gesture Handler sheet component. Every animation runs on the UI thread from tokens in `src/theme/tokens.ts`; choreography delays come from one pure function so the save, delete and undo sequences stay consistent.

**Tech Stack:** Expo SDK 58, React Native 0.88.1, React 19.3 (React Compiler on), expo-router 58, expo-sqlite 58, NativeWind 4.2.7 + Tailwind 3.4, react-native-reanimated 4.7.1 + react-native-worklets 0.13, react-native-gesture-handler 3.3, `@expo/ui` 58 (`DateTimePicker`), expo-splash-screen 58, `@expo/vector-icons` (Feather), jest-expo 58 + `@testing-library/react-native` 14.

**Spec:** `docs/superpowers/specs/2026-12-01-log-weight-design.md` (the brief). Screen specs: `design/pages/dashboard.md` (section "Phase 1 slice", P1–P11 only), `design/pages/log-sheet.md`, `design/pages/goal-sheet.md`. Tokens and components: `design/DESIGN.md` (§2, §3.2, §3.6, §4, §5). Trend math: `docs/superpowers/specs/2026-11-30-tracker-v1-design.md` "Trend math". Executors read the spec and the screen spec named in their task; copy, motion rows and states come from there verbatim.

## Global Constraints

- No new dependencies. Exception approved by the user: `react-native-keyboard-controller` (Plan decision 5, installed in Task 1); install with `npx expo install react-native-keyboard-controller`. Anything else: stop and ask.
- `npx expo install <pkg>` only, never `npm install <pkg>`.
- Never create or edit `android/` by hand; native config goes in `app.json`. After `npx expo prebuild --clean`, recreate `android/local.properties` (see `CLAUDE.md`, Windows build setup).
- Raw hex only in `src/theme/tokens.ts`. Styling through NativeWind classes from the token theme; Reanimated animated styles read `colors[scheme]` / `motion` / `radius` from `tokens.ts`.
- Every `Text` has `font-sans` plus a weight class. Numbers use `fontVariant: ['tabular-nums']` (or Task 1's fallback).
- `display-lg`, `display`, `headline` text: `maxFontSizeMultiplier={1.3}`.
- React Compiler is on: no manual `useMemo` / `useCallback` / `React.memo`.
- Springs: always all three physics keys from `motion` (`mass`, `stiffness`, `damping`); never Reanimated defaults, never `dampingRatio`, never `duration` on a spring. Sheet position adds `overshootClamping: true`; nothing else clamps.
- No bounce anywhere. Only the six spring tokens and `durQuick` + `easeStandard` (reduced-motion fades) exist.
- Reduced motion: every animation follows the "Reduced motion" column of its spec row. Springs pass `reduceMotion: ReduceMotion.System`; `durQuick` fallback fades pass `ReduceMotion.Never`.
- No animation driven by per-frame React state. Delays use `withDelay` on the UI thread, not `setTimeout` + state.
- Weight stored in kg; on screen only through `src/lib/units.ts`. Unit text "kg"; spoken "kilograms".
- Minus sign is `−` (U+2212); positive changes carry `+`.
- Dates are local calendar days `YYYY-MM-DD`; "today" comes from `useToday()` (recomputed on foreground).
- Copy is exact: take every user-visible and TalkBack string from the screen specs' "UX copy" tables and state tables. Do not invent copy; the only new strings this plan adds are listed under "Plan decisions" below.
- No haptics. No bottom navigation bar. No chart.
- Done for every task = `npm test`, `npx tsc --noEmit`, `npx expo lint` clean. UI tasks also: checked on emulator `Medium_Phone_API_35` in light and dark.

## Plan decisions (gaps the specs leave; all approved by the user 2026-12-01)

1. **No weight in the last 7 days** (entries exist but none in today−6…today): `7-day average`, `vs last week`, `4-week rate` show "—"; the lead stat's sub-label is "Needs this week's data" (new copy); `To target` shows "—" with no sub-label (or the "Set a goal" link when there is no goal); nothing is coloured. Goal sheet helper: "Choose lose, gain or maintain." until a direction is picked, then no preview line (empty helper) because there is no average to compare.
2. **Rounding before comparing:** all stat values are rounded to 0.1 kg first; goal colouring, "Reached" and the maintain tolerances compare the rounded values, so the screen never shows "0.0 kg to go" next to a non-reached state. A rounded change of 0 shows "0.0" with no sign.
3. **Stat windows** (from "Trend math"): this week = dates today−6…today; last week = today−13…today−7; "days 22–28 ago" = today−27…today−21. A window's mean uses the entries that exist in it; an empty window gives `null`.
4. **Logo in the top app bar** is a PNG lockup rendered from `design/logo/final/tracker-horizontal-on-dark.svg` / `-on-light.svg` (no SVG renderer is installed), at 3× of 24 dp tall (72 px high), shown with `expo-image`.
5. **Keyboard:** Reanimated 4.7.1 marks `useAnimatedKeyboard` `@deprecated` ("use react-native-keyboard-controller instead"). Decided (user, 2026-12-01): use `react-native-keyboard-controller` (SDK 58 lists 1.22.7) from the start; do not build on `useAnimatedKeyboard`.
6. **Sheet overflow:** when the body scrolls, the footer pins Save *and* the secondary action (Delete entry / Clear goal) under it; the log-sheet spec scrolls Delete entry with the body. Pinning both keeps one footer slot and only matters on a small phone with large font.

## Verified API notes (2026-12-01, from installed `.d.ts` and versioned docs)

- **Gesture Handler 3.3:** hook API. `usePanGesture({ activeOffsetY, failOffsetX, onBegin, onActivate, onUpdate, onDeactivate, onFinalize, simultaneousWith, requireToFail, block })` + `<GestureDetector gesture={pan}>`. Event fields `translationY`, `velocityY` (dp/s). `Gesture.Pan()` still exists but is `@deprecated`: do not use. Scroll interop: `useNativeGesture()` on the body scroll view and pass it in `simultaneousWith`, or the v3 `ScrollView` wrapper. Wrap the root in `GestureHandlerRootView` (exported; keep it even if v3 does not require it). Whether callbacks need an explicit `'worklet'` directive: check on first build.
- **Reanimated 4.7.1:** spring config is `{ mass, stiffness, damping, velocity, overshootClamping, reduceMotion }` — `{stiffness, damping}` and `{duration, dampingRatio}` are mutually exclusive. `ReduceMotion.System | Always | Never`. `withDelay(ms, anim, reduceMotion?)`, `withTiming`, `Easing.bezier`, `useReducedMotion`, `FadeIn`, `FadeOut`, `LinearTransition` (`.springify().mass().stiffness().damping()`) are exported.
- **Reanimated in Jest:** jest-expo 58 does not mock it. Setup: `jest.setupFiles` → a file calling `require('react-native-reanimated').setUpTests()`, plus `resolver: 'react-native-reanimated/jest/resolver'` (check it coexists with the jest-expo preset; Task 8 step 1).
- **Keyboard:** see Plan decision 5. keyboard-controller API names (`KeyboardProvider`, `useReanimatedKeyboardAnimation`): read https://kirillzyusko.github.io/react-native-keyboard-controller before use.
- **Date picker:** `import { DatePickerDialog, Host } from '@expo/ui/jetpack-compose'`; props `initialDate?: string` (ISO), `onDateSelected(date: Date)`, `onDismissRequest()` (required), `selectableDates={{ end: <today> }}`, `variant: 'picker'`. Wrap in `<Host>` (not confirmed required).
- **Splash:** plugin options `backgroundColor`, `image`, `imageWidth`, `dark: { image, backgroundColor }`; JS `SplashScreen.hide()`, `preventAutoHideAsync()`.
- **Back:** RN 0.88 `ReactActivity` routes back through an `OnBackPressedCallback` ("enforced predictive back on targetSdk 36"), so `BackHandler` listeners likely still fire with the flag on: unproven, Task 1 check C. No documented recipe for a progress callback from a local module: Task 17 is a spike. Local module: `npx create-expo-module@latest --local`; Kotlin `Events("onX")` + `sendEvent("onX", mapOf(...))`; JS `requireNativeModule('Name').addListener('onX', cb)`.
- **RN 0.88:** `AccessibilityInfo.isScreenReaderEnabled()`, `announceForAccessibility(text)`, `getRecommendedTimeoutMillis(ms)` present.

## Review Focus

- **A week without logging:** entries exist but none in the last 7 days → "—" stats, no `NaN`, no crash, goal sheet still opens (Task 5 tests `avg7 null when the last 7 days are empty`, `goal helper without an average`).
- **Rounding boundary:** average 78.04 kg, goal lose to 78.0 → "Reached", never "0.0 kg to go"; change −0.04 → "0.0", never "−0.0" (Task 4 test `formatDeltaKg never shows minus zero`; Task 5 test `reached compares rounded values`).
- **Typed or pasted junk in the weight field:** "82,4", " 82.4 ", "82.", ".5", "8 2", "abc", "1e2", "" → each gives the right helper and never writes (Task 4 test `parseWeight edge cases`).
- **Double tap on Save / Delete while a write is in flight:** exactly one write, one snackbar (Task 14 test `second Save press while writing is ignored`).
- **App left open over midnight:** on return to the foreground the log card shows state A for the new day without motion, and the log sheet's Today chip means the new date (Task 12 test `useToday updates when the app becomes active`).

---

### Task 1: Device checks (tabular figures, keyboard, predictive back) — no committed app code

Implements DESIGN.md §4.11 "Implementer checks" 1, 3 and 4(1) (check 2 is Task 2). Throwaway code on a scratch route; only findings are committed.

**Files:**
- Create (temporary, deleted at the end of the task): `src/app/devcheck.tsx`
- Modify: `app.json` (`android.predictiveBackGestureEnabled` → `true`, kept only if check C passes)
- Create: `docs/superpowers/plans/2026-12-01-log-weight-devcheck.md` (findings)

**Interfaces:**
- Produces: findings file with three verdicts that later tasks read: `TABULAR: ok | fallback`, `KEYBOARD: reanimated | keyboard-controller`, `BACK: ok | disabled`.

- [ ] **Step 1: Build and start the dev build** — `npx expo run:android` (emulator `Medium_Phone_API_35`). Expected: Welcome screen.
- [ ] **Step 2: Check A, tabular figures.** In `devcheck.tsx` render `0123456789` and `1111111111` in Manrope 600 (`font-sans font-semibold text-display`) with `fontVariant: ['tabular-nums']`, each in a `Text` with `onLayout` logging `width`. Open `tracker://devcheck`. Pass = equal widths (±0.5). Record `TABULAR: ok` or `TABULAR: fallback` (fallback = fixed digit cells per DESIGN.md §2, built into the Odometer in Task 11).
- [ ] **Step 3: Check B, keyboard with react-native-keyboard-controller** (Plan decision 5). `npx expo install react-native-keyboard-controller`; read its docs (Verified API notes) for the provider and the Reanimated keyboard-height hook; wrap the root layout in its provider (this part is committed); rebuild. In `devcheck.tsx` render an absolutely positioned bottom view containing a `TextInput` (`keyboardType="decimal-pad"`, `autoFocus`) whose `translateY` follows the keyboard height. Pass = the view's bottom edge sits on the keyboard on every frame while it opens and closes (record with `adb shell screenrecord`, step through frames), and after hide → show → hide → show the height is still correct. Record `KEYBOARD: keyboard-controller` plus the exact provider and hook names used. Fail → stop and report.
- [ ] **Step 4: Check C, Back reaches JS with predictive back on.** Set `"predictiveBackGestureEnabled": true` in `app.json`, rebuild. In `devcheck.tsx` add a `BackHandler` `hardwareBackPress` listener that returns `true` and shows a counter. Pass = Back gesture (gesture nav) and Back button (3-button nav, emulator setting) both increment the counter and the app does not exit. Fail → set the flag back to `false`, record `BACK: disabled` (Task 17 is then skipped; sheets close on Back via the plain listener). Pass → keep the flag, record `BACK: ok`.
- [ ] **Step 5: Delete `src/app/devcheck.tsx`; write the findings file** (three verdicts, one line of evidence each).
- [ ] **Step 6: Commit**

```bash
git add app.json src/app/_layout.tsx docs/superpowers/plans/2026-12-01-log-weight-devcheck.md package.json package-lock.json
git commit -m "Phase 1 device checks: tabular figures, keyboard tracking, predictive back"
```

---

### Task 2: Splash: light variant, hide after the first dashboard read (cap 500 ms)

DESIGN.md §3.6, dashboard P11.

**Files:**
- Create: `assets/images/splash-icon-light.png`, `assets/images/logo-horizontal-on-dark.png`, `assets/images/logo-horizontal-on-light.png`
- Create: `src/ui/splash.ts`
- Modify: `app.json` (splash plugin), `src/app/_layout.tsx` (`HideSplash`)
- Test: `src/ui/__tests__/splash.test.ts`

**Interfaces:**
- Produces: `src/ui/splash.ts`:
  - `hideSplashOnce(): void` — calls `SplashScreen.hide()` the first time only, then notifies listeners.
  - `onSplashHidden(cb: () => void): () => void` — runs `cb` right away if already hidden; returns an unsubscribe.
  - `startSplashCap(ms = 500): void` — schedules `hideSplashOnce` after `ms` (idempotent).
- Consumes later: Task 12 calls `hideSplashOnce()` after its first read; Task 16 starts the entrance in `onSplashHidden`.

- [ ] **Step 1: Render the PNGs.** `splash-icon-light.png`: `design/logo/final/tracker-symbol-on-light.svg` → 1024 × 1024 transparent PNG, same geometry and padding as `splash-icon.svg` (compare with `assets/images/splash-icon.png`). Lockups: `tracker-horizontal-on-dark.svg` / `-on-light.svg` → transparent PNG, 72 px tall, width by aspect ratio. Use headless Chrome/Edge (`--headless --screenshot --default-background-color=00000000 --window-size=W,H`) or any rasterizer already on the machine; no npm package. Check dimensions and transparency by opening the files.
- [ ] **Step 2: Write the failing test** `splash.test.ts` (mock `expo-splash-screen` with `jest.mock`, fake timers):
  - `hides once`: `hideSplashOnce()` twice → `SplashScreen.hide` called 1 time.
  - `late subscriber runs at once`: hide, then `onSplashHidden(cb)` → `cb` called 1 time.
  - `cap hides after 500 ms`: `startSplashCap()`, advance 499 → not hidden; advance 1 → hidden.
  - `unsubscribe`: subscribe, unsubscribe, hide → `cb` not called.
- [ ] **Step 3: Run** `npx jest src/ui/__tests__/splash.test.ts` → FAIL (module missing).
- [ ] **Step 4: Implement `src/ui/splash.ts`** (module-level `hidden` flag and listener set).
- [ ] **Step 5: Run the test** → PASS.
- [ ] **Step 6: Wire it.** `_layout.tsx`: `HideSplash` calls `startSplashCap()` instead of hiding (it still mounts only after migrations). The Welcome screen does not call `hideSplashOnce`, so until Task 12 the splash hides at the cap. `app.json` splash plugin: top level `backgroundColor: "#F2F5F4"`, `image: "./assets/images/splash-icon-light.png"`, `imageWidth: 120`, plus `"dark": { "backgroundColor": "#0D1113", "image": "./assets/images/splash-icon.png" }` (key names in Verified API notes).
- [ ] **Step 7: Rebuild and check** — `npx expo run:android`; cold start in light theme shows the Ink symbol on Paper, dark theme the current splash; app opens ≤ 500 ms after the splash shows.
- [ ] **Step 8: Commit** — `git add assets/images src/ui app.json src/app/_layout.tsx && git commit -m "Light splash variant; hide splash after first read, capped at 500 ms"`

---

### Task 3: Motion tokens and spring helpers

DESIGN.md §3.2, §4.1–4.4, §4.8, §4.11.

**Files:**
- Modify: `src/theme/tokens.ts` (`motion` replaced, `radius.xs` added)
- Create: `src/motion/springs.ts`, `src/motion/choreography.ts`
- Test: `src/motion/__tests__/choreography.test.ts`

**Interfaces:**
- Produces `tokens.ts`: `motion` exactly as DESIGN.md §4.11 (`durQuick`, `easeStandard`, `springSpatialFast|Default|Slow`, `springEffectsFast|Default|Slow`, `pressScale`, `pressScaleWide`, `entranceRise`, `staggerEntrance`, `delayFollow`, `delayCascade`, `snackbarHold`, `snackbarHoldAction`); `radius = { xs: '8px', sm: '12px', card: '20px', sheet: '28px', full: '9999px' }`; new `radiusDp = { xs: 8, sm: 12, card: 20, sheet: 28, full: 9999 }` for animated styles. Old motion keys removed.
- Produces `src/motion/springs.ts`:
  - `type SpringToken = 'spatialFast' | 'spatialDefault' | 'spatialSlow' | 'effectsFast' | 'effectsDefault' | 'effectsSlow'`
  - `spring(token: SpringToken, extra?: { velocity?: number; clamp?: boolean })` → Reanimated spring config `{ mass, stiffness, damping, reduceMotion: ReduceMotion.System, velocity?, overshootClamping? }` (worklet-safe).
  - `quickFade` → timing config `{ duration: motion.durQuick, easing: Easing.bezier(0.2, 0, 0, 1), reduceMotion: ReduceMotion.Never }`.
- Produces `src/motion/choreography.ts`: `type Cause = 'sheet' | 'undo'`; `delays(cause: Cause, logCardChanged: boolean): { card: number; stats: number; snackbar: number }`.

- [ ] **Step 1: Write the failing test** `choreography.test.ts`:
  - `sheet, log card changed` → `{ card: 100, stats: 160, snackbar: 200 }`
  - `sheet, log card unchanged` → `{ card: 100, stats: 100, snackbar: 200 }`
  - `undo` (either flag) → `{ card: 0, stats: 60, snackbar: 0 }`
- [ ] **Step 2: Run** `npx jest src/motion` → FAIL.
- [ ] **Step 3: Implement** tokens, `springs.ts`, `choreography.ts` (values from `motion.delayFollow`, `delayCascade`, and 200 for the snackbar per dashboard P7.2 d / P7.3 D6).
- [ ] **Step 4: Run** `npm test && npx tsc --noEmit && npx expo lint` → all PASS (nothing else used the removed keys).
- [ ] **Step 5: Commit** — `git commit -am "Motion tokens: M3 standard springs, radius-xs, choreography delays"` (add new files first).

---

### Task 4: Dates and units (pure, test-first)

**Files:**
- Create: `src/lib/dates.ts`, `src/lib/units.ts`
- Test: `src/lib/__tests__/dates.test.ts`, `src/lib/__tests__/units.test.ts`

**Interfaces:**
- Produces `dates.ts`:
  - `toISODate(d: Date): string` — local calendar day.
  - `addDays(iso: string, n: number): string` — calendar arithmetic (UTC internally, DST-safe).
  - `formatDayShort(iso: string, locale?: string): string` — `Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short' })`; en-GB → "Tue 24 Nov".
  - `relativeDay(iso: string, today: string, locale?: string): string` — "today" / "yesterday" / `formatDayShort`.
  - `formatDaySpoken(iso: string, locale?: string): string` — "Tuesday 24 November" (TalkBack, chip label).
- Produces `units.ts`:
  - `WEIGHT_UNIT = 'kg'`, `WEIGHT_UNIT_SPOKEN = 'kilograms'`, `WEIGHT_MIN = 20`, `WEIGHT_MAX = 400`.
  - `round1(x: number): number` — `Math.round(x * 10) / 10`.
  - `formatKg(kg: number): string` — one decimal ("82.4").
  - `formatDeltaKg(kg: number): string` — rounded to 0.1; "−0.4" (U+2212), "+0.3", "0.0".
  - `spokenKg(kg: number): string` — "82.4 kilograms"; `spokenDeltaKg(kg)` — "minus 0.4 kilograms" / "plus 0.3 kilograms" / "0.0 kilograms".
  - `type ParsedWeight = { kind: 'empty' } | { kind: 'nan' } | { kind: 'range' } | { kind: 'ok'; kg: number }`
  - `parseWeight(text: string): ParsedWeight` — trim; `,` → `.`; must match `^\d+(\.\d*)?$|^\.\d+$`; round to 0.1; range check after rounding (20–400).

- [ ] **Step 1: Write the failing tests.**
  `dates.test.ts`: `toISODate(new Date(2026, 11, 1, 23, 59))` = `'2026-12-01'`; `addDays('2026-03-01', -1)` = `'2026-02-28'`; `addDays('2026-10-25', 1)` = `'2026-10-26'` (DST week); `addDays('2026-12-31', 1)` = `'2027-01-01'`; `formatDayShort('2026-11-24', 'en-GB')` = `'Tue 24 Nov'`; `relativeDay('2026-12-01','2026-12-01')` = `'today'`, `('2026-11-30','2026-12-01')` = `'yesterday'`, `('2026-11-28','2026-12-01','en-GB')` = `'Sat 28 Nov'`; `formatDaySpoken('2026-11-24','en-GB')` = `'Tuesday 24 November'`.
  `units.test.ts`: `formatKg(82.44)` = `'82.4'`; `formatKg(100)` = `'100.0'`; `formatDeltaKg(-0.4)` = `'−0.4'`; `formatDeltaKg(0.3)` = `'+0.3'`; **`formatDeltaKg never shows minus zero`**: `formatDeltaKg(-0.04)` = `'0.0'`, `formatDeltaKg(0)` = `'0.0'`; `spokenKg(82.4)` = `'82.4 kilograms'`; **`parseWeight edge cases`**: `'82,4'` → ok 82.4; `' 82.4 '` → ok 82.4; `'82.'` → ok 82; `'.5'` → range; `'8 2'` → nan; `'abc'` → nan; `'1e2'` → nan; `''` and `'  '` → empty; `'19.96'` → ok 20; `'400.04'` → ok 400; `'400.1'` → range; `'82.45'` → `{ kind: 'ok', kg: round1(82.45) }` (float rounding decides; never hard-code it).
- [ ] **Step 2: Run** `npx jest src/lib` → FAIL.
- [ ] **Step 3: Implement** both files.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** — `git add src/lib && git commit -m "Add dates and units helpers"`

---

### Task 5: Weight stats and goal preview (pure, test-first)

Parent spec "Trend math"; dashboard §8 "Goal-direction colouring"; goal-sheet §9; Plan decisions 1–3.

**Files:**
- Create: `src/lib/stats.ts`, `src/lib/goal.ts`
- Test: `src/lib/__tests__/stats.test.ts`, `src/lib/__tests__/goal.test.ts`

**Interfaces:**
- Consumes: `addDays`, `round1` (Task 4).
- Produces `goal.ts`:
  - `type GoalDirection = 'lose' | 'gain' | 'maintain'`; `type Goal = { direction: GoalDirection; targetKg: number }`
  - `isReached(direction: GoalDirection, avgKg: number, targetKg: number): boolean` — on rounded values: lose avg ≤ target; gain avg ≥ target; maintain |avg − target| ≤ 1.0.
  - `goalPreview(direction: GoalDirection | null, targetKg: number | null, avgKg: number | null): string` — the goal-sheet helper copy (goal-sheet §9 / §11 exactly, plus Plan decision 1).
  - `goalMeta(goal: Goal): string` — "Goal: lose to 78.0 kg" / "Goal: gain to 85.0 kg" / "Goal: maintain 80.0 kg".
- Produces `stats.ts`:
  - `type Entry = { date: string; value: number }`
  - `type ChangeStat = { value: number | null; toward: boolean; subLabel: 'Steady' | 'away from goal' | null }`
  - `type ToTarget = { kind: 'noGoal' } | { kind: 'noData' } | { kind: 'reached' } | { kind: 'distance'; kg: number }`
  - `type WeightStats = { avg7: number | null; avg7Toward: boolean; vsLastWeek: ChangeStat; rate4w: ChangeStat; toTarget: ToTarget }`
  - `weightStats(entries: Entry[], today: string, goal: Goal | null): WeightStats` — all numbers rounded to 0.1. `vsLastWeek` and `rate4w` toward/sub-label: no goal → `toward false, subLabel null`; lose → toward if value < 0; gain → value > 0; maintain → |value| ≤ 0.5 with subLabel "Steady"; not toward → "away from goal"; lose/gain toward → `null`.

- [ ] **Step 1: Write the failing tests** (today `'2026-12-01'`, helper `w(date, value)`):
  - `avg7 uses today and the 6 days before`: `[w('2026-11-24',100), w('2026-11-25',80), w('2026-12-01',82)]` → `avg7` 81.
  - **`avg7 null when the last 7 days are empty`**: `[w('2026-11-20',80)]` → `avg7` null, `vsLastWeek.value` null, `rate4w.value` null, `toTarget` `{kind:'noData'}` with a goal, `{kind:'noGoal'}` without.
  - `vs last week`: `[w('2026-11-24',83), w('2026-12-01',82)]` → `vsLastWeek.value` −1; `[w('2026-12-01',82)]` → null.
  - `4-week rate`: `[w('2026-11-04',85), w('2026-11-10',86), w('2026-12-01',82)]` → `rate4w.value` −1.2; adding `w('2026-11-03',50)` and `w('2026-11-11',50)` changes nothing (outside the window); without the 11-04/11-10 entries → null.
  - `lose colouring`: goal lose 78; change −1 → `toward true, subLabel null`; change +0.2 → `toward false, 'away from goal'`.
  - `gain colouring`: mirror of lose.
  - `maintain steady`: goal maintain 80; change −0.5 → `toward true, 'Steady'`; −0.6 → `false, 'away from goal'`.
  - `to target distance`: lose 78, avg 82.6 → `{kind:'distance', kg: 4.6}`, `avg7Toward` false.
  - **`reached compares rounded values`**: lose 78, single entry 78.04 → `{kind:'reached'}`, `avg7Toward` true; maintain 80, avg 81.0 → reached; avg 81.1 → `{kind:'distance', kg:1.1}`.
  - `no goal colours nothing`: every `toward` false, every `subLabel` null, `toTarget.kind` `'noGoal'`.
  - `goal.test.ts`: `goalPreview(null, null, 82.6)` = "Your 7-day average is 82.6 kg."; `goalPreview('lose', null, 82.6)` = same; `goalPreview(null, 78, 82.6)` = "Choose lose, gain or maintain."; `('lose', 78, 82.6)` = "4.6 kg to go from your 7-day average of 82.6 kg."; `('gain', 85, 82.6)` = "2.4 kg to go from your 7-day average of 82.6 kg."; `('maintain', 80, 82.6)` = "Within 1.0 kg of 80.0 kg counts as on target."; `('lose', 90, 82.6)` = "Your 7-day average of 82.6 kg already meets this goal."; `('maintain', 82, 82.6)` = "Your 7-day average of 82.6 kg is already on target."; **`goal helper without an average`**: `(null, null, null)` = "Choose lose, gain or maintain."; `('lose', 78, null)` = "". `goalMeta` three strings above.
- [ ] **Step 2: Run** `npx jest src/lib` → FAIL.
- [ ] **Step 3: Implement** `goal.ts`, `stats.ts`.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** — `git add src/lib && git commit -m "Add weight stats and goal preview"`

---

### Task 6: DB: move an entry, goal read/save/clear (test-first)

**Files:**
- Modify: `src/db/measurements.ts`, `src/db/settings.ts`
- Test: `src/db/__tests__/measurements.test.ts`, `src/db/__tests__/settings.test.ts`

**Interfaces:**
- Consumes: `Goal`, `GoalDirection` from `src/lib/goal.ts`.
- Produces:
  - `moveMeasurement(db, type: MetricType, fromDate: string, toDate: string, value: number): Promise<void>` — in one `withTransactionAsync`: `DELETE ... WHERE type = ? AND date = ?` (fromDate), then `upsertMeasurement(db, type, toDate, value)`. Validation errors roll the delete back.
  - `getGoal(db): Promise<Goal | null>` — both keys present, direction in the set, target a finite number in 20–400; otherwise `null`.
  - `saveGoal(db, goal: Goal): Promise<void>` — validates (`RangeError`), writes both keys in one transaction.
  - `clearGoal(db): Promise<void>` — deletes both keys in one transaction.
  - Undo of a delete reuses `upsertMeasurement` with the deleted row's date and value; Undo of a clear reuses `saveGoal(previous)`.

- [ ] **Step 1: Write the failing tests.**
  - `move to another day`: upsert 12-01 82.4; move 12-01 → 11-30 82.4 → rows = one, date 11-30.
  - `move onto an existing day replaces it`: 12-01 82.4, 11-30 80; move 12-01 → 11-30 82.4 → one row, 11-30, 82.4.
  - `move with an invalid value keeps the original`: move 12-01 → 11-30 with 500 → rejects `RangeError`; row 12-01 82.4 still there.
  - `goal round trip`: `saveGoal({direction:'lose', targetKg:78})` → `getGoal` deep-equals it.
  - `getGoal null when half set`: `setSetting(db,'goal_direction','lose')` only → `null`.
  - `saveGoal rejects bad input`: target 19.9, 400.1, NaN, direction `'up'` → `RangeError`, nothing written.
  - `clearGoal removes both`: save, clear → `getGoal` null, `getSetting` both null.
- [ ] **Step 2: Run** `npx jest src/db` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** — `git commit -am "DB: move entry between days; goal get/save/clear"`

---

### Task 7: Pure UI logic: odometer diff, save outcome, sheet gesture math (test-first)

**Files:**
- Create: `src/lib/odometer.ts`, `src/lib/saveOutcome.ts`, `src/lib/sheetGesture.ts`
- Test: `src/lib/__tests__/odometer.test.ts`, `src/lib/__tests__/saveOutcome.test.ts`, `src/lib/__tests__/sheetGesture.test.ts`

**Interfaces:**
- Consumes: `relativeDay`, `formatKg`, `spokenKg` (Task 4).
- Produces `odometer.ts`: `type OdometerPlan = { kind: 'none' } | { kind: 'crossfade' } | { kind: 'roll'; changed: boolean[]; direction: 1 | -1 }`; `planOdometer(prev: string, next: string, prevNum: number | null, nextNum: number | null): OdometerPlan` — same string → none; different length or either number null → crossfade; else roll, `changed[i] = prev[i] !== next[i]`, direction = sign of `nextNum − prevNum` (up = 1).
- Produces `saveOutcome.ts`: `type SaveInput = { mode: 'new' | 'edit'; editingDate: string | null; date: string; kg: number; today: string; existingDates: Set<string>; locale?: string }`; `type SaveOutcome = { op: 'upsert' | 'move'; snackbar: string | null; announcement: string | null }`; `saveOutcome(input: SaveInput): SaveOutcome`.
- Produces `sheetGesture.ts` (each function starts with `'worklet';`): `dragOffset(dy: number): number` — dy ≥ 0 → dy; dy < 0 → `Math.max(dy * 0.2, -16)`; `releaseAction(dy: number, vy: number, height: number): 'close' | 'stay'` — `vy` in dp/s; close when `vy >= 500` or (`dy >= 0.3 * height` and `vy >= 0`).

- [ ] **Step 1: Write the failing tests.**
  - odometer: `('82.4','82.4',82.4,82.4)` → none; `('82.4','82.1',…)` → roll `[false,false,false,true]`, −1; `('99.9','100.0',…)` → crossfade; `('—','82.4',null,82.4)` → crossfade; `('−0.4','+0.3',-0.4,0.3)` → roll `[true,false,false,true]`, 1.
  - saveOutcome (today `'2026-12-01'`, kg 82.4, locale `'en-GB'`):
    - new, today, today not logged → `{op:'upsert', snackbar:null, announcement:'Weight saved: 82.4 kilograms for today.'}`
    - new, today, today logged → announcement `'Weight updated: 82.4 kilograms for today.'`
    - edit, editingDate today, date today → upsert, no snackbar, `'Weight updated: 82.4 kilograms for today.'`
    - new, `'2026-11-30'` → `{op:'upsert', snackbar:'Weight saved: 82.4 kg for yesterday', announcement:null}`
    - new, `'2026-11-29'` → snackbar `'Weight saved: 82.4 kg for Sun 29 Nov'`
    - edit, editingDate today, date `'2026-11-29'` → `{op:'move', snackbar:'Weight updated: 82.4 kg for Sun 29 Nov', announcement:null}`
  - sheetGesture: `dragOffset(40)` = 40; `dragOffset(-40)` = −8; `dragOffset(-200)` = −16; `releaseAction(10, 500, 400)` = close; `releaseAction(120, 0, 400)` = close; `releaseAction(120, -50, 400)` = stay; `releaseAction(119, 499, 400)` = stay.
- [ ] **Step 2: Run** `npx jest src/lib` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** — `git add src/lib && git commit -m "Odometer diff, save outcome rules, sheet gesture math"`

---

### Task 8: Component test setup, pressables (Button, IconButton)

DESIGN.md §4.4, §5.1, §5.2.

**Files:**
- Create: `jest.setup.js`, `src/motion/usePress.ts`, `src/components/Button.tsx`, `src/components/IconButton.tsx`
- Modify: `package.json` (`jest` block), `src/app/_layout.tsx` (`GestureHandlerRootView` root)
- Test: `src/components/__tests__/Button.test.tsx`

**Interfaces:**
- Produces `usePress({ scale: 'compact' | 'wide' | 'none', morph: boolean, disabled?: boolean })` → `{ onPressIn, onPressOut, animatedStyle }`: scale 1 ↔ `pressScale` / `pressScaleWide` on `spatialFast`; `borderRadius` `radiusDp.full` (as half the height, 24 for 48 dp) ↔ `radiusDp.xs` on `effectsDefault`; reduced motion or disabled → static style.
- Produces `<Button variant="filled" | "text" | "text-danger" | "filled-danger" label: string onPress disabled? busy? wide? accessibilityLabel? accessibilityHint? ref? />`: `filled` 48 tall, pill, `bg-accent` / `text-accent-on`, morph + scale; disabled = `bg-surface-sunken` / `text-text-disabled`, no ripple, `accessibilityState.disabled`; fill/label colour change on `effectsDefault` (log-sheet row 10). `busy`: not pressable at once; label → spinner crossfade starts after a 200 ms `withDelay` (out `effectsFast`, in `effectsDefault`), width locked (log-sheet row 11). Ripple via `android_ripple` bounded to the shape.
- Produces `<IconButton icon: FeatherName label: string onPress tone?: 'text' | 'secondary' ref? />`: 48 × 48 target, 24 icon, ripple circle 40 (`borderless`, radius 20), icon scale `pressScale`.

- [ ] **Step 1: Jest setup.** Add `"setupFiles": ["./jest.setup.js"]` and `"resolver": "react-native-reanimated/jest/resolver"` to the `jest` block; `jest.setup.js` calls `require('react-native-reanimated').setUpTests()`. Run `npm test` → existing DB tests still PASS. If the resolver breaks the jest-expo preset, drop it and use `jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'))` in the setup file instead; record which in the commit message.
- [ ] **Step 2: Write the failing test** `Button.test.tsx` (`@testing-library/react-native`):
  - `calls onPress`: press "Save" → handler called once.
  - `disabled does not press`: `disabled` → handler not called; `accessibilityState.disabled` true.
  - `busy does not press`: `busy` → press → handler not called.
  - `label is the accessible name`: `getByRole('button', { name: 'Save' })`.
- [ ] **Step 3: Run** `npx jest src/components` → FAIL.
- [ ] **Step 4: Implement** `usePress`, `Button`, `IconButton`; wrap the root layout in `GestureHandlerRootView` (`style={{ flex: 1 }}`).
- [ ] **Step 5: Run** all checks → PASS. On the emulator (temporary buttons on the Welcome screen, removed before commit): press morphs pill → 8 dp corners and back with no wobble; enabling "Remove animations" in developer options leaves ripple only.
- [ ] **Step 6: Commit** — `git add -A src jest.setup.js package.json && git commit -m "Pressables with M3 shape morph and press scale"`

---

### Task 9: Bottom sheet component

DESIGN.md §5.11 (all of it except the predictive-back scale, which is Task 17); log-sheet motion rows 1–7, 25.

**Files:**
- Create: `src/components/Sheet.tsx`, `src/ui/a11y.ts`
- Test: `src/components/__tests__/Sheet.test.tsx`

**Interfaces:**
- Consumes: `dragOffset`, `releaseAction` (Task 7), `spring`, `quickFade` (Task 3), `IconButton` (Task 8), Task 1 `KEYBOARD` verdict.
- Produces `<Sheet open: boolean onDismiss: () => void onClosed?: () => void title: string footer: ReactNode children: ReactNode titleRef? />`:
  - `open` false → true: mount, translateY from measured height to 0 on `spatialSlow` (clamped); the first focusable child with `autoFocus` raises the keyboard in parallel. true → false: keyboard dismissed same frame, translateY → height on `spatialDefault` (clamped), unmount at rest, then `onClosed()`.
  - Scrim: full window (also behind the status and navigation bars), `colors[scheme].scrim`, opacity = `1 − translateY / height`; tap → `onDismiss`.
  - Surface: `bg-surface-raised`, top corners `radius-sheet`, max width 640 centered, padding 24 sides/bottom, light theme `elevation: 6`; bottom edge on the IME (frame by frame, Task 1 mechanism), else above the bottom inset.
  - Layout: drag handle 32 × 4 `bg-outline` in a 48 drag zone (hidden from TalkBack) → title row 48 (`title-lg` + Close `IconButton` "Close" → `onDismiss`) → body (`ScrollView`, children) → `footer` pinned. Max height = window − top inset − 48.
  - Drag: `usePanGesture` on the whole sheet, `activeOffsetY` 8, simultaneous with the body scroll gesture; active only when the body is scrolled to top. `onUpdate` → `dragOffset(translationY)`; `onDeactivate` → `releaseAction(dy, velocityY, height)` → close (with release `velocity`) or stay (back to 0 with velocity, `spatialDefault`).
  - Content height changes animate the sheet (body uses `LinearTransition` from `spatialDefault`).
  - Back: `BackHandler` listener while open → `onDismiss`, returns `true`.
  - Accessibility: on open, focus the title (`focusElement(titleRef)`); the page hides its own content from TalkBack while `open` (`importantForAccessibility="no-hide-descendants"`).
  - Reduced motion: open/close = `quickFade` opacity of sheet + scrim, no slide; release-to-close fades from the current position; release-to-stay snaps; height changes instant.
- Produces `src/ui/a11y.ts`: `focusElement(ref: RefObject<View | null>): void` (`AccessibilityInfo.sendAccessibilityEvent(node, 'focus')`), `announce(text: string): void`.

- [ ] **Step 1: Write the failing test** `Sheet.test.tsx`:
  - `renders title, body, footer when open`.
  - `close button dismisses`: press "Close" → `onDismiss` called once.
  - `renders nothing when never opened`: `open={false}` → title not in the tree.
  - `back press dismisses while open`: fire the `hardwareBackPress` listener (mock `BackHandler`) → `onDismiss` called, listener returned `true`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS; all checks clean.
- [ ] **Step 5: Emulator check** (temporary trigger on the Welcome screen, removed before commit), light and dark: sheet and keyboard rise together; drag follows the finger, slow drag < 30% returns, flick closes; drag up rubber-bands ≤ 16 dp; no lift-off at rest after a flick; scrim covers the status bar; Back with keyboard up hides the keyboard first, second Back closes; "Remove animations" → fades only.
- [ ] **Step 6: Commit** — `git commit -m "Own bottom sheet on Reanimated + Gesture Handler"` (with the new files added).

---

### Task 10: Choice group, numeric input, inline notice, helper line

DESIGN.md §5.9, §5.10, §5.17, §5.18; log-sheet rows 12–19; goal-sheet rows 5–11.

**Files:**
- Create: `src/components/ChoiceGroup.tsx`, `src/components/NumericInput.tsx`, `src/components/InlineNotice.tsx`, `src/components/HelperLine.tsx`
- Test: `src/components/__tests__/ChoiceGroup.test.tsx`, `src/components/__tests__/NumericInput.test.tsx`

**Interfaces:**
- Consumes: `usePress`, `spring` (Tasks 3, 8).
- Produces `<ChoiceGroup<T extends string> variant: 'hug' | 'fill' label: string items: { value: T; label: string; a11yLabel?: string; icon?: FeatherName }[] value: T | null onChange(v: T) />`: one indicator view behind the items, positioned from each item's `onLayout`; selection change → translateX + width `spatialFast`; first selection → opacity 0 → 1 `effectsDefault` at the item; outlines and label colours per §5.18; wrapped rows (large font) → fade out/in instead of sliding; `accessibilityRole="radiogroup"`, items `radio` with `checked`. Pressing never blurs the input (`keyboardShouldPersistTaps="handled"` on the sheet body).
- Produces `<NumericInput value: string onChangeText placeholder: string unit: string accessibilityLabel: string hint: string invalid: boolean autoFocus?: boolean maxLength={5} onSubmitEditing? inputRef? />`: `display-lg` tabular, centered, unit `title` `text-secondary`, underline 160 × 2 round caps, colour `outline` → `focus` → `danger` on `effectsDefault`; `keyboardType="decimal-pad"`.
- Produces `<InlineNotice text: string | null />`: mounts with `FadeIn` (`effectsDefault`) inside a `LinearTransition` height change; unmount `FadeOut` (`effectsFast`); polite live region (`accessibilityLiveRegion="polite"`); leading `alert-circle` 20.
- Produces `<HelperLine text: string error: boolean />`: centered `body-sm`; text crossfade (out `effectsFast`, in `effectsDefault`), colour swap, `alert-circle` 16 in `danger` when `error`; error text announced assertively (`accessibilityLiveRegion="assertive"` only while `error`).

- [ ] **Step 1: Write the failing tests.**
  - `ChoiceGroup`: `selects on press` (press "Yesterday" → `onChange('yesterday')`); `exposes radios` (`getAllByRole('radio')` length 3, the selected one `checked`); `nothing selected` (`value={null}` → no `checked`).
  - `NumericInput`: `forwards text` (changeText "82,4" → `onChangeText('82,4')`); `has its label` (`getByLabelText('Weight in kilograms')`).
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS; all checks clean.
- [ ] **Step 5: Commit** — `git commit -m "Choice group, numeric input, inline notice, helper line"`

---

### Task 11: Odometer

DESIGN.md §4.6, §5.19.

**Files:**
- Create: `src/components/Odometer.tsx`
- Test: `src/components/__tests__/Odometer.test.tsx`

**Interfaces:**
- Consumes: `planOdometer` (Task 7), Task 1 `TABULAR` verdict.
- Produces `<Odometer text: string value: number | null token: 'display' | 'headline' | 'stat' tone: 'text' | 'positive' | 'secondary' animate: boolean delay: number accessibilityLabel: string />`: one cell per character, each clipped to the token's line height (48 / 36 / 28 × capped font scale). When `text` changes and `animate` is true: `planOdometer(prev, next)`; roll → changed cells move one line box in `direction` (`spatialDefault`), old opacity `effectsFast`, new `effectsDefault`, all after `withDelay(delay)`; crossfade → whole value; none → nothing. `animate` false → instant swap. A new value mid-roll jumps to the end state first. Tone change on `effectsDefault`. Reduced motion → instant swap. One accessible element (`accessibilityLabel`), cells hidden. `TABULAR: fallback` → fixed cell width = widest digit advance, measured once per token.

- [ ] **Step 1: Write the failing test** — `exposes one label` (`getByLabelText('82.4 kilograms')`, and cell texts are not separately accessible); `renders the new text after a change with animate false` (rerender "82.1" → `getByLabelText` updated, no throw).
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS; all checks clean. Emulator (temporary harness, removed before commit): 82.4 → 82.1 moves only the last digit, downward; 82.1 → 82.9 upward; 99.9 → 100.0 crossfades; no horizontal shift of unchanged digits.
- [ ] **Step 5: Commit** — `git commit -m "Odometer number"`

---

### Task 12: Dashboard: data, top app bar, log card, weight card (states, no choreography)

dashboard P2–P6, P9–P10 (P7 motion is Task 16).

**Files:**
- Create: `src/hooks/useToday.ts`, `src/hooks/useWeightData.ts`, `src/features/dashboard/TopAppBar.tsx`, `src/features/dashboard/LogCard.tsx`, `src/features/dashboard/WeightCard.tsx`, `src/features/dashboard/StatView.tsx`
- Modify: `src/app/index.tsx` (Welcome replaced by the dashboard)
- Test: `src/hooks/__tests__/useToday.test.ts`, `src/features/dashboard/__tests__/Dashboard.test.tsx`

**Interfaces:**
- Consumes: `listMeasurements`, `getGoal` (Task 6), `weightStats`, `goalMeta` (Task 5), `relativeDay` (Task 4), `Odometer` (Task 11), `Button`, `IconButton` (Task 8), `hideSplashOnce` (Task 2).
- Produces `useToday(): string` — `toISODate(new Date())`, recomputed on `AppState` `'active'`.
- Produces `useWeightData(): { status: 'loading' | 'ready' | 'error'; entries: Measurement[]; goal: Goal | null; reload(): Promise<void> }` — reads entries + goal with `useSQLiteContext()`; first read calls `hideSplashOnce()` when it settles (success or error).
- Produces `LogCard` props `{ today: string; entries: Measurement[]; onLog(): void; onEdit(): void; logButtonRef; editButtonRef }` → states first run / A / B per P5 and copy P10; B shows `Odometer` (`display`) + " kg".
- Produces `WeightCard` props `{ stats: WeightStats; goal: Goal | null; onEditGoal(): void; onSetGoal(): void; goalMetaRef; setGoalRef }` → header (title + goal meta with `chevron-right` 16), 2 × 2 `StatView`s (`7-day average` lead `headline`; `To target`, `vs last week`, `4-week rate` `stat`); empty "—" + sub-labels per P5 and Plan decision 1; "Reached" + `check` 16 `positive`; font scale ≥ 1.3 → vertical list. Not rendered when `entries` is empty.
- Produces `StatView` props `{ label; text; value: number | null; unit: string; token; tone; subLabel: string | null; subLink?: { label; onPress; ref }; icon?: 'check'; animate: boolean; delay: number; a11yLabel: string }` (TalkBack labels from dashboard §10: "7-day average, 82.6 kilograms." etc.).
- `TopAppBar` props `{ onAdd(): void; scrolled: SharedValue<boolean> }` → lockup PNG by scheme (24 dp tall, header "Tracker, dashboard"), `plus` "Log weight"; fill `bg` ↔ `surface` on `effectsDefault` when scrolled.
- Database error state: dashboard §9 copy, "Try again" → `reload()`.

- [ ] **Step 1: Write the failing tests.**
  - `useToday updates when the app becomes active`: fake timers at 2026-12-01 23:59; hook returns `'2026-12-01'`; set time to 2026-12-02 00:01, emit `AppState` change `'active'` → `'2026-12-02'`.
  - `Dashboard.test.tsx` (render `index.tsx` content with a `SQLiteProvider` mocked to a `createTestDb()` instance, or inject `db` through a small wrapper; fixed `today`):
    - `first run`: no entries → "Log your first weight", "Weight is in kg.", no "Weight" card title.
    - `not logged today`: entry yesterday 82.6 → "Last: 82.6 kg, yesterday", button "Log weight", weight card shown.
    - `logged today`: entry today 82.4 → label "Edit today's weight, 82.4 kilograms", no "Log weight" button in the card.
    - `no goal`: "Set a goal" link present, no "Goal:" meta.
    - `goal reached`: goal lose 90, avg 82.4 → "Reached".
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement**; layout per P2 (gutter 16, gap 12, max 640, bottom padding 48 + inset, edge-to-edge). Buttons open nothing yet (Tasks 14/15 wire them).
- [ ] **Step 4: Run** → PASS; all checks clean. Emulator, light + dark: seed rows by hand through a temporary dev button or `adb shell run-as … sqlite3`; check every P5 state; splash now hides on the first read.
- [ ] **Step 5: Commit** — `git commit -m "Dashboard: log card, weight card, top app bar"`

---

### Task 13: Snackbar and dialog

DESIGN.md §5.12, §5.13, §5.11 "System bars under the scrim"; dashboard P8.

**Files:**
- Create: `src/components/Snackbar.tsx`, `src/components/Dialog.tsx`
- Test: `src/components/__tests__/Snackbar.test.tsx`, `src/components/__tests__/Dialog.test.tsx`

**Interfaces:**
- Produces `type SnackbarMessage = { id: number; text: string; action?: { label: 'Undo'; a11yLabel: string; onPress(): void } }`; `<Snackbar message: SnackbarMessage | null onHidden(id: number): void delay: number />`: enter after `withDelay(delay)` (opacity `effectsDefault` + translateY 8 → 0 `spatialDefault`), exit opacity `effectsFast`; a new `id` replaces at once; hold `snackbarHold` (no action) or `snackbarHoldAction` passed through `AccessibilityInfo.getRecommendedTimeoutMillis`; timer paused while pressed; no auto-dismiss when `isScreenReaderEnabled()`; 16 dp above the bottom inset, margin 16, max 640; polite live region with text + ", Undo available." when it has an action; Undo is one-shot (exits on tap, then calls `onPress`).
- Produces `<Dialog open: boolean title: string body: string confirmLabel: string cancelLabel: string onConfirm(): void onCancel(): void destructive?: boolean />`: own scrim layer; enter opacity `effectsDefault` + scale 0.95 → 1 `spatialDefault`, exit opacity `effectsFast`; focus to title; Back → `onCancel` (its `BackHandler` listener registers after the sheet's, so it runs first); light theme over a sheet: status bar style `light` while its scrim opacity is past 0.5 (`useAnimatedReaction` → `runOnJS`), back to `auto` below.

- [ ] **Step 1: Write the failing tests.**
  - `Snackbar`: `auto hides after the hold` (fake timers; `getRecommendedTimeoutMillis` mocked to return its input; no action → `onHidden` after 4000 ms, not at 3999); `undo is one shot` (press "Undo delete" twice → `onPress` once); `stays with a screen reader` (`isScreenReaderEnabled` → true; advance 20000 → `onHidden` not called).
  - `Dialog`: `confirm and cancel` (press "Delete" → `onConfirm`; press "Cancel" → `onCancel`).
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS; all checks clean.
- [ ] **Step 5: Commit** — `git commit -m "Snackbar with Undo and dialog"`

---

### Task 14: Log sheet (new, edit, backdate, delete, undo)

`design/pages/log-sheet.md` (all sections; motion rows 8–21 here, 1–7 come from `Sheet`); dashboard P8 snackbars.

**Files:**
- Create: `src/features/log/LogForm.tsx`, `src/features/log/LogSheet.tsx`
- Modify: `src/app/index.tsx` (open from `+`, "Log weight", edit icon; snackbar host)
- Test: `src/features/log/__tests__/LogForm.test.tsx`

**Interfaces:**
- Consumes: `Sheet`, `ChoiceGroup`, `NumericInput`, `InlineNotice`, `HelperLine`, `Button`, `Dialog`, `parseWeight`, `formatKg`, `relativeDay`, `formatDayShort`, `formatDaySpoken`, `saveOutcome`, `upsertMeasurement`, `moveMeasurement`, `deleteMeasurement`, `announce`, `DatePickerDialog` + `Host`.
- Produces `LogForm` props `{ mode: 'new' | 'edit'; today: string; entries: Measurement[]; onSaved(outcome: SaveOutcome, kg: number, date: string): void; onDeleted(row: Measurement): void; db: SQLiteDatabase }` — owns value text, date (`'today' | 'yesterday' | ISO`), submitted flag (live validation after the first failed Save), `writing` flag. Save: `parseWeight` → error copy or `saveOutcome` → `upsertMeasurement` / `moveMeasurement` → `onSaved`; write error → "Couldn't save. Try again." Delete entry → `Dialog` (copy log-sheet §11, body uses `formatKg` and "for today") → `deleteMeasurement` → `onDeleted(row)`; error → "Couldn't delete this entry. Try again."
- Produces `LogSheet` props `{ open; mode; onDismiss; onClosed; …LogForm props }` = `Sheet` + `LogForm` with title "Log weight" / "Edit weight".
- Dashboard: opening any sheet dismisses the snackbar. `onSaved` → close sheet, `reload()`, show `outcome.snackbar` (if any) and `announce(outcome.announcement)` (if any). `onDeleted(row)` → close dialog + sheet, `reload()`, snackbar "Entry deleted" with Undo (`a11yLabel` "Undo delete") → `upsertMeasurement(row.type, row.date, row.value)` → `reload()`, `announce('Entry restored.')`; failure → snackbar "Couldn't undo. The entry is still deleted.".

- [ ] **Step 1: Write the failing tests** (`LogForm` with `createTestDb()`, today `'2026-12-01'`, locale fixed to en-GB through the `relativeDay`/`formatDayShort` locale argument or `Intl` mock):
  - `new mode placeholder and helper`: entry 11-30 82.6 → placeholder "82.6", helper "Last: 82.6 kg, yesterday", Save disabled.
  - `first ever weight`: no entries → placeholder "0.0", helper "Weight in kg".
  - `out of range`: type "500", Save → "Enter a weight between 20 and 400 kg.", nothing written; then type "82" → error clears (live after the first failure).
  - `not a number`: "abc" → Save → "Enter a number, like 82.4."
  - `conflict notice`: today logged 82.6, new mode → "You already logged 82.6 kg for this day. Saving replaces it." visible from the first render.
  - `save today`: type "82,4", Save → DB row today 82.4; `onSaved` with `op 'upsert'`, snackbar null.
  - `save yesterday`: choose "Yesterday", save → row 11-30; outcome snackbar "Weight saved: 82.4 kg for yesterday".
  - `edit moves the entry`: edit mode on today 82.4, choose "Yesterday", Save → no row today, row 11-30 82.4; outcome op `'move'`.
  - `delete asks first`: edit mode, press "Delete this weight entry" → dialog "Delete this entry?"; press "Delete" → row gone, `onDeleted` called with the row.
  - **`second Save press while writing is ignored`**: make `upsertMeasurement` slow (wrap db `runAsync` in a deferred promise), press Save twice → one write, `onSaved` once.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** `LogForm`, `LogSheet`, dashboard wiring. "Other date" opens `DatePickerDialog` (`selectableDates.end` = today, `initialDate` current pick); picking today/yesterday selects that chip; cancel changes nothing; picked date label `formatDayShort`, chip a11y "Other date, Tuesday 24 November, selected". Hardware Enter submits when Save is enabled.
- [ ] **Step 4: Run** → PASS; all checks clean.
- [ ] **Step 5: Emulator**: three-tap daily path works; every state in log-sheet §9; decimal comma keyboard; chips and Save taps keep the keyboard up; TalkBack: modal, focus on title, error announced, focus returns (log-sheet §10).
- [ ] **Step 6: Commit** — `git commit -m "Log sheet: new, edit, backdate, delete with undo"`

---

### Task 15: Goal sheet, clear with undo

`design/pages/goal-sheet.md`; dashboard P7.4 G-rows, P8.

**Files:**
- Create: `src/features/goal/GoalForm.tsx`, `src/features/goal/GoalSheet.tsx`
- Modify: `src/app/index.tsx` (open from goal meta and "Set a goal")
- Test: `src/features/goal/__tests__/GoalForm.test.tsx`

**Interfaces:**
- Consumes: `Sheet`, `ChoiceGroup` (`fill`), `NumericInput`, `HelperLine`, `Button`, `parseWeight`, `goalPreview`, `saveGoal`, `clearGoal`, `announce`.
- Produces `GoalForm` props `{ goal: Goal | null; avg7: number | null; db; onSaved(goal: Goal, changed: boolean): void; onCleared(previous: Goal): void }`. Title "Set a goal" / "Edit goal". New: input `autoFocus`; edit: prefilled, not focused. Helper = `goalPreview(...)`, updated 300 ms after the last keystroke (JS debounce of the *text*; the crossfade itself is UI-thread); errors per goal-sheet §9 ("Enter a target between 20 and 400 kg." / "Enter a number, like 78.0." / "Couldn't save your goal. Try again." / "Couldn't clear your goal. Try again."). Save disabled until direction and a parseable target; disabled hint "Choose a direction and enter a target weight." Unchanged save → `onSaved(goal, false)` with no write. Clear goal (edit only, `text` button) → `clearGoal` → `onCleared(previous)`.
- Dashboard: `onSaved` → close, `reload()`, `announce('Goal saved: lose to 78.0 kilograms.')` (maintain: "Goal saved: maintain 80.0 kilograms."). `onCleared(prev)` → close, `reload()`, snackbar "Goal cleared" + Undo (`a11yLabel` "Undo clear goal") → `saveGoal(prev)`, `reload()`, `announce('Goal restored.')`; failure → "Couldn't undo. Your goal is still cleared."

- [ ] **Step 1: Write the failing tests.**
  - `save disabled until both set`: pick "Lose" only → disabled; type "78" only (no direction) → disabled, helper "Choose lose, gain or maintain."; both → enabled.
  - `preview`: avg 82.6, Lose + "78" (advance 300 ms) → "4.6 kg to go from your 7-day average of 82.6 kg."
  - `out of range`: Lose + "500", Save → "Enter a target between 20 and 400 kg.", `getGoal` null.
  - `saves both`: Lose + "78", Save → `getGoal` = `{direction:'lose', targetKg:78}`; `onSaved(..., true)`.
  - `unchanged edit does not write`: goal lose 78 → Save → `onSaved(goal, false)`; spy on `runAsync` → not called.
  - `clear`: edit mode → "Clear goal" → `getGoal` null; `onCleared` with the previous goal.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** and wire.
- [ ] **Step 4: Run** → PASS; all checks clean. Emulator: goal-sheet §9 states, light + dark, TalkBack labels (§10).
- [ ] **Step 5: Commit** — `git commit -m "Goal sheet with clear and undo"`

---

### Task 16: Choreography: cold-start entrance, save / delete / goal / undo sequences

dashboard P7.1–P7.5 (every row), DESIGN.md §4.5–4.7.

**Files:**
- Modify: `src/app/index.tsx`, `src/features/dashboard/LogCard.tsx`, `src/features/dashboard/WeightCard.tsx`, `src/features/dashboard/StatView.tsx`
- Test: `src/features/dashboard/__tests__/Dashboard.test.tsx` (extend)

**Interfaces:**
- Consumes: `delays` (Task 3), `onSplashHidden` (Task 2), `Odometer` `animate`/`delay`.
- Dashboard holds `motion: { animate: boolean; cause: Cause; logCardChanged: boolean } | null`, set right before each `reload()` triggered by a save, delete, goal change or undo; `null` for the first load, resume and midnight rollover (no motion). Derived: `const d = motion ? delays(motion.cause, motion.logCardChanged) : null`.
- Entrance: on cold start only (module-level `entrancePlayed` flag), started in `onSplashHidden`: log card opacity 0 → 1 `effectsDefault` + translateY 8 → 0 `spatialDefault` at 0; weight card same at 40. Reduced motion: none. Weight card's first appearance after the first ever save uses the same entrance at `d.stats`.
- Log card A ↔ B at `d.card`: outgoing content `FadeOut` `effectsFast`, incoming `FadeIn` `effectsDefault`, height via `LinearTransition` `spatialDefault` (weight card moves with it); first-run title crossfades to "Today's weight". Today's value: odometer at `d.card` when it changed within B; no odometer when B appears.
- Stats and colours at `d.stats` (odometer / crossfade, tone `effectsDefault`). Goal meta at `d.card` (in `effectsDefault`, out `effectsFast`). Weight card removal when the last entry is deleted: opacity → 0 `effectsFast` at `d.card`, then unmount.
- Snackbar `delay` = `d.snackbar`.
- Focus return (log-sheet §10, goal-sheet §10, P9): after the first save today → edit icon; after delete → "Log weight"; after goal save → goal meta; after clear → "Set a goal"; otherwise the opener. Call `focusElement` in the sheet's `onClosed`.

- [ ] **Step 1: Write the failing tests** (logic level, no timing): `no motion on first load` (render → stats `Odometer` receives `animate false`); `save sets sheet motion` (save from the log sheet → stats `Odometer` receives `animate true` and `delay 160` when the log card changed A → B, `100` for a backdated save); `undo motion` (undo delete → stats `delay 60`). Expose the values through `testID`s or a test-only prop read from the rendered `Odometer` props via `UNSAFE_getByType`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS; all checks clean.
- [ ] **Step 5: Emulator walk-through of every P7 row**, light and dark, normal and "Remove animations": cold start (cards arrive as the splash leaves, numbers readable < 300 ms), first ever save (weight card enters), first save today (A → B, stats roll), same-day edit (value rolls), backdate (snackbar at 200), move (B → A + snackbar), delete + Undo (card removed / restored), goal save / clear + Undo, resume after midnight (A without motion). Screen-record one save and check for frame drops (`adb shell dumpsys gfxinfo com.haidarjouni.tracker`: janky frames during the sequence ≈ 0).
- [ ] **Step 6: Commit** — `git commit -m "Dashboard choreography: entrance, save, delete, goal, undo"`

---

### Task 17: Predictive back scale (only if Task 1 `BACK: ok`)

DESIGN.md §5.11 "Predictive back"; log-sheet rows 22–24; goal-sheet row 15.

**Files:**
- Create: `modules/predictive-back/` (via `npx create-expo-module@latest --local`, Android only: Kotlin module registering an `OnBackPressedCallback` while JS has enabled it, emitting `onBackProgress { progress: number }`, `onBackCancelled`, `onBackCommitted` with `Events(...)` / `sendEvent`), `modules/predictive-back/index.ts` (`setEnabled(enabled: boolean)`, `addListener`)
- Modify: `src/components/Sheet.tsx`

**Interfaces:**
- Consumes: `Sheet` internals. Enabled only while a sheet is open, the keyboard is hidden and no dialog is open; otherwise the plain `BackHandler` path from Task 9 stays.
- Sheet behaviour: progress `p` eased with `Easing.bezier(0.1, 0.1, 0, 1)` → `e`; scale around bottom center: `scaleX = 1 − (48 / width) × e`, `scaleY = 1 − (24 / height) × e`; content counter-scales vertically (origin top center); scrim unchanged. Cancel → `e` to 0 on `spatialDefault`. Commit → normal close keeping the current scale. Reduced motion: no scale; commit = `quickFade`.

- [ ] **Step 1: Spike** — scaffold the module, log progress events in JS on the emulator (gesture nav). Time-box: if progress events cannot be received or the module breaks Back for the rest of the app, revert the module, keep Task 9's Back behaviour, and record "predictive back scale not shipped" in the devcheck file. Ask the user before spending more time.
- [ ] **Step 2: Implement** the scale in `Sheet` driven by a shared value written from the event listener.
- [ ] **Step 3: Checks** — all checks clean; emulator: slow back swipe shrinks the sheet, releasing short of commit settles back, committing closes; keyboard up → first Back still only hides the keyboard; dialog open → Back cancels the dialog.
- [ ] **Step 4: Commit** — `git add modules src/components/Sheet.tsx && git commit -m "Predictive back scale on sheets"`

---

### Task 18: Docs and final verification

**Files:**
- Modify: `CLAUDE.md` ("Current state", architecture bullets for `src/lib`, `src/components`, `src/features`, `src/motion`, `src/ui`, `modules/`, keyboard library if added, Jest Reanimated setup), `design/pages/dashboard.md` / `log-sheet.md` / `goal-sheet.md` only where Plan decisions 1 and 6 changed behaviour (mark them "Decided (user, date)" once the user approves).

- [ ] **Step 1:** `npm test`, `npx tsc --noEmit`, `npx expo lint` → all clean.
- [ ] **Step 2:** `npx expo run:android` from a clean build; repeat Task 16 step 5 walk-through once end to end plus: font scale 2.0 (stats list layout, sheet body scrolls, nothing truncated), TalkBack pass over the dashboard and both sheets, light and dark splash.
- [ ] **Step 3:** Update `CLAUDE.md`.
- [ ] **Step 4: Commit** — `git commit -am "Phase 1 docs: CLAUDE.md current state"`
