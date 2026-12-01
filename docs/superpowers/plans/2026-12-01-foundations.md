# Foundations Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A development build that launches with the Tracker logo, shows a token-styled "Welcome" screen, and opens a migrated SQLite database proven by Jest tests.

**Architecture:** Template screens are removed; one route (`src/app/index.tsx`) under a root layout that wraps the app in `SQLiteProvider` (runs migrations on open) and applies the light/dark colour variables with NativeWind `vars()`. DB functions take a `SQLiteDatabase` argument, so tests pass a shim built on Node's `node:sqlite` instead of the native module.

**Tech Stack:** Expo SDK 58, RN 0.88, expo-router, expo-sqlite ~58.0.18, NativeWind 4.2.7 + Tailwind 3.4, Manrope via `@expo-google-fonts/manrope` + expo-font config plugin, jest-expo 58 + Jest 30.

**Spec:** `docs/superpowers/specs/2026-12-01-foundations-design.md` (parent: `docs/superpowers/specs/2026-11-30-tracker-v1-design.md`; tokens: `design/DESIGN.md`).

## Global Constraints

- Dependencies are already installed (done before this plan). Do not add packages; if one is missing, stop and report.
- Measurements stored metric: weight kg, waist cm, steps whole count.
- Validation: weight 20-400 kg, waist 30-250 cm, steps whole number 0-100,000; reject outside.
- One entry per metric per day: `INSERT ... ON CONFLICT(type, date) DO UPDATE`.
- Raw hex values appear only in `src/theme/tokens.ts` (and `design/DESIGN.md`); everything else uses token names.
- Sizes in px in the Tailwind theme so 1 unit = 1 dp (NativeWind rem default is not used for spacing, radii, font sizes).
- React Compiler is on: no manual `useMemo`/`useCallback`.
- Never create or edit `android/` or `ios/` by hand.
- Done = `npx jest`, `npx tsc --noEmit`, `npx expo lint` all clean.

## Review Focus

- App relaunch runs migrations again: must be a no-op that keeps data (Task 1 test `migrate twice keeps data`).
- Re-logging the same type+date replaces the value, never adds a row (Task 1 test `upsert same day replaces`).
- `NaN`, `Infinity`, out-of-range values, fractional steps: rejected with nothing written (Task 1 tests `rejects invalid values`).
- Malformed dates (`2026-13-01`, `2026-2-1`, `2026-02-30`): rejected (Task 1 test `rejects invalid dates`).
- System light mode: Welcome screen uses light tokens, not dark ones (Task 3 manual check on emulator in both schemes).

---

### Task 1: Database layer (backend-implementer)

**Files:**
- Create: `src/db/migrations.ts`, `src/db/measurements.ts`, `src/db/settings.ts`
- Create: `src/db/test-db.ts` (test-only shim; not imported by app code)
- Test: `src/db/__tests__/migrations.test.ts`, `src/db/__tests__/measurements.test.ts`, `src/db/__tests__/settings.test.ts`

**Interfaces:**
- Produces (used by Task 2):
  - `src/db/migrations.ts`: `export const DATABASE_NAME = 'tracker.db'`; `export const DATABASE_VERSION = 1`; `export async function migrateDbIfNeeded(db: SQLiteDatabase): Promise<void>`
- Produces (used by later feature work):
  - `src/db/measurements.ts`: `export type MetricType = 'weight' | 'waist' | 'steps'`; `export type Measurement = { id: number; type: MetricType; date: string; value: number; created_at: string }`; `upsertMeasurement(db, type: MetricType, date: string, value: number): Promise<void>`; `listMeasurements(db, type: MetricType): Promise<Measurement[]>` (ascending by date); `deleteMeasurement(db, id: number): Promise<void>`
  - `src/db/settings.ts`: `export type SettingKey = 'units' | 'goal_direction' | 'target_weight_kg' | 'target_waist_cm' | 'target_steps'`; `getSetting(db, key: SettingKey): Promise<string | null>`; `setSetting(db, key: SettingKey, value: string): Promise<void>`
  - `src/db/test-db.ts`: `createTestDb(): SQLiteDatabase` — in-memory `node:sqlite` `DatabaseSync` behind `execAsync`, `runAsync` (returns `{ changes, lastInsertRowId }` as numbers), `getFirstAsync` (`undefined` mapped to `null`), `getAllAsync`, `withTransactionAsync` (BEGIN/COMMIT/ROLLBACK). Cast to `SQLiteDatabase`. Params accepted as an array or variadic.
- `SQLiteDatabase` is imported with `import type` from `expo-sqlite` so tests never load the native module.

- [ ] **Step 1: Write the failing tests**

`migrations.test.ts`:
- `fresh db reaches version 1`: after `migrateDbIfNeeded`, `PRAGMA user_version` = 1; tables `measurements` and `settings` exist.
- `migrate twice keeps data`: migrate, upsert a weight, migrate again; row still there, version still 1.
- `schema rejects unknown type`: raw `INSERT` with `type = 'height'` throws (CHECK constraint).

`measurements.test.ts`:
- `upsert then list`: `upsertMeasurement(db,'weight','2026-12-01',82.4)` → `listMeasurements(db,'weight')` returns one row with value 82.4, date `'2026-12-01'`.
- `upsert same day replaces`: two upserts same type+date (82.4 then 81.9) → one row, value 81.9.
- `types are independent`: weight and steps on the same date → each list has one row.
- `list is ascending by date`: insert 2026-12-03, 2026-12-01, 2026-12-02 → dates come back in ascending order.
- `delete removes row`: delete by id → list empty.
- `rejects invalid values` (each throws `RangeError`, list stays empty): weight 19.9, weight 400.1, waist 29.9, waist 250.1, steps -1, steps 100001, steps 1.5, weight `NaN`, weight `Infinity`.
- `accepts bounds`: weight 20 and 400, waist 30 and 250, steps 0 and 100000 all succeed.
- `rejects invalid dates` (throws `RangeError`): `'2026-13-01'`, `'2026-2-1'`, `'2026-02-30'`, `''`.

`settings.test.ts`:
- `missing key returns null`: `getSetting(db,'units')` → `null`.
- `set then get`: set `'units'` to `'imperial'` → get returns `'imperial'`.
- `set overwrites`: set twice → second value returned.

Each test file starts with `const db = createTestDb(); await migrateDbIfNeeded(db);` in `beforeEach` (except migration tests that check the fresh state).

- [ ] **Step 2: Run tests, confirm they fail**

Run: `npx jest src/db`
Expected: FAIL, modules not found.

- [ ] **Step 3: Implement `test-db.ts`, then `migrations.ts`**

Migration 1 SQL is exactly the parent spec's "Data model" block (`measurements` with `CHECK (type IN ('weight','waist','steps'))`, `UNIQUE (type, date)`; `settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`). Pattern: read `PRAGMA user_version`; return if `>= DATABASE_VERSION`; `PRAGMA journal_mode = 'wal'`; if version 0 run migration 1; then `PRAGMA user_version = 1`. Run the schema and the version bump in one transaction so a crash cannot leave a half-migrated db.

- [ ] **Step 4: Implement `measurements.ts` and `settings.ts`**

Validation happens before any SQL. Date check: matches `^\d{4}-\d{2}-\d{2}$` and round-trips through `new Date(Date.UTC(y, m-1, d))` to the same y/m/d. `created_at` = `new Date().toISOString()`; on conflict update `value` and `created_at`. Settings upsert with `ON CONFLICT(key) DO UPDATE`.

- [ ] **Step 5: Run tests, confirm pass**

Run: `npx jest src/db` → all pass. Then `npx tsc --noEmit` and `npx expo lint` clean for `src/db`.

- [ ] **Step 6: Report DONE (orchestrator commits)**

---

### Task 2: Skeleton app — tokens, NativeWind, font, Welcome screen (frontend-implementer)

**Files:**
- Delete: `src/app/explore.tsx`, all of `src/components/` (incl. `ui/`), `src/constants/theme.ts`, `src/hooks/*`, `scripts/reset-project.js` (and the `reset-project` script in `package.json`), template images `assets/images/{expo-badge.png,expo-badge-white.png,expo-logo.png,react-logo.png,react-logo@2x.png,react-logo@3x.png,logo-glow.png,tutorial-web.png}`. Keep `icon.png`, `splash-icon.png`, `android-icon-*.png`, `favicon.png`.
- Create: `src/theme/tokens.ts`, `tailwind.config.js`, `global.css`, `babel.config.js`, `metro.config.js`, `nativewind-env.d.ts`
- Modify: `src/app/_layout.tsx`, `src/app/index.tsx`, `app.json` (expo-font plugin), `package.json` (scripts only)

**Interfaces:**
- Consumes: `DATABASE_NAME`, `migrateDbIfNeeded` from `@/db/migrations` (Task 1, may land in parallel; signatures above are fixed).
- Produces:
  - `src/theme/tokens.ts`: `export const colors = { dark: Record<ColorToken, string>, light: Record<ColorToken, string> }` with every token and hex from DESIGN.md §1.2 (`scrim` as rgba); `export const spacing`, `radius`, `fontSize` (DESIGN.md §7 values), `stroke` (§3.3), `motion` (§4.1, e.g. `motion.durRange = 240`, `motion.easeStandard = [0.2, 0, 0, 1]`); `export function themeVars(scheme: 'light' | 'dark'): Record<string, string>` returning `{ '--bg': '13 17 19', ... }` RGB-channel strings derived from `colors` (not a second hand-typed table).
  - Tailwind classes named as DESIGN.md §7 (`bg-bg`, `text-text`, `text-text-secondary`, `font-semibold`, `text-display`, ...).

- [ ] **Step 1: Remove template files** listed above; `npx tsc --noEmit` may fail until Step 5.

- [ ] **Step 2: NativeWind setup** per NativeWind 4.2.7 Expo install: `babel.config.js` = `presets: [['babel-preset-expo', { jsxImportSource: 'nativewind' }], 'nativewind/babel']`; `metro.config.js` = `withNativeWind(getDefaultConfig(__dirname), { input: './global.css' })`; `global.css` = the three `@tailwind` directives; `nativewind-env.d.ts` = `/// <reference types="nativewind/types" />`; `tailwind.config.js` with `content: ['./src/**/*.{ts,tsx}']`, `presets: [require('nativewind/preset')]`, and `theme.extend` from DESIGN.md §7 with colours as `rgb(var(--x) / <alpha-value>)`. Font sizes, spacing and radii are read from `src/theme/tokens.ts` (Tailwind 3.4 loads config through jiti, so requiring the `.ts` file works; if it does not, stop and report instead of duplicating values).

- [ ] **Step 3: Embed Manrope** with the expo-font plugin in `app.json`:
```json
["expo-font", { "android": { "fonts": [{ "fontFamily": "Manrope", "fontDefinitions": [
  { "path": "./node_modules/@expo-google-fonts/manrope/400Regular/Manrope_400Regular.ttf", "weight": 400 },
  { "path": "./node_modules/@expo-google-fonts/manrope/500Medium/Manrope_500Medium.ttf", "weight": 500 },
  { "path": "./node_modules/@expo-google-fonts/manrope/600SemiBold/Manrope_600SemiBold.ttf", "weight": 600 } ] }] } }]
```
Verify those paths exist first. Tailwind `fontFamily.sans = ['Manrope']`; weights via `font-normal`/`font-medium`/`font-semibold`.

- [ ] **Step 4: Root layout** `src/app/_layout.tsx`: import `'../../global.css'`; `<SQLiteProvider databaseName={DATABASE_NAME} onInit={migrateDbIfNeeded}>`; a root `View` with `className="flex-1 bg-bg"` and `style={vars(themeVars(scheme))}` where `scheme` comes from `useColorScheme()` (fallback `'dark'`); `<Stack screenOptions={{ headerShown: false }} />`; `<StatusBar style="auto" />` from expo-status-bar. Remove the template splash overlay; keep `SplashScreen.preventAutoHideAsync()` and hide it once the layout mounts.

- [ ] **Step 5: Welcome screen** `src/app/index.tsx`: centered `Text` "Welcome", classes `text-display font-semibold text-text`. Nothing else.

- [ ] **Step 6: Verify**
  - `npx tsc --noEmit` and `npx expo lint` clean.
  - `npx expo export --platform android --output-dir %TEMP%/tracker-export` succeeds (proves Babel, Metro, NativeWind and Tailwind compile). Report any NativeWind warning verbatim.
  - `npx expo-doctor` — report output; fix only issues this task caused.

- [ ] **Step 7: Report DONE (orchestrator commits)**

---

### Task 3: Review and on-device run (orchestrator)

- [ ] **Step 1:** `code-reviewer` on Tasks 1-2 against this plan; send FINDINGS back to the owning implementer; re-check.
- [ ] **Step 2:** Full check: `npx jest`, `npx tsc --noEmit`, `npx expo lint`.
- [ ] **Step 3:** Boot emulator `Medium_Phone_API_35` using the SDK's `adb` (`$ANDROID_HOME/platform-tools` first on PATH; the Chocolatey adb 35 clashes with SDK adb 36). Run `npx expo run:android` (generates `android/`, builds the dev client, installs, starts Metro).
- [ ] **Step 4:** Check on emulator: launcher icon is the `t.` mark; splash is the `t.` mark on Ink; Welcome renders in Manrope with dark tokens; switch system to light mode (`adb shell cmd uimode night no`) → light tokens; logcat has no SQLite or migration errors. Screenshot both schemes.
- [ ] **Step 5:** Commit with the user's go-ahead.
