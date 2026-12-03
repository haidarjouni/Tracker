# Tracker v1: weight, waist and steps tracker (design + build plan)

## Context

Personal, local-only Android app to track body weight (daily), waist (weekly) and steps (daily) over years, and answer one question at a glance: "which way am I really trending?" The repo (`C:\_work\Tracker`) is empty. It will be public on GitHub so others can clone and run it. A Hevy-style lifting tracker comes later in the same app and database; v1 only leaves room for it.

## Decisions made with the user

| Topic | Decision |
|---|---|
| Goal | One current goal: direction (lose / gain / maintain) + target weight, optional target waist. Changing it overwrites. No phase history. |
| Cadence | Weight daily, waist weekly. Two independent logs. |
| Weight graph | Bold smoothed trend line + faint raw daily dots. |
| Averages | Two weight stats: this week vs last week (difference of 7-day averages, kg) and a 4-week rate (kg/wk, smooths one noisy week). Waist: latest vs previous. |
| Maintain goal | Steady = weekly change within ±0.5 kg. On target = 7-day average within ±1.0 kg of target. Compared in kg. |
| Platform | Android only (code stays cross-platform, iOS untested). |
| Backup | Manual export / import of one JSON file. No accounts. |
| Units | kg / cm default, switch to lb / in. Stored metric, converted for display. |
| History | Full list; edit, delete, backdate. One entry per metric per day; re-logging a day replaces it. |
| Reminders | None in v1. |
| Storage | SQLite (`expo-sqlite`). |
| Open flow | Dashboard always first, with a "Log today's weight" card on top until logged. Waist card prompts when 7+ days since last waist entry. |
| Theme | Light + dark, follows system. |
| Graphs | Separate weight and waist graphs; range tabs 1W / 1M / 3M / 1Y / All with animated transitions; scrub to read value + date; dashed goal line. |
| Chart engine | Hand-rolled Skia chart. |
| Steps (added 2026-12-01) | Daily steps, typed in by hand, one entry per day like weight. No Health Connect. Daily step target (default 10,000), shown as today vs target on the dashboard. |
| Steps graph | Daily bars + 7-day average line + dashed target line; bars of goal-hit days in Signal green. Same range tabs and scrub as the other graphs. 1W/1M/3M one bar per day; 1Y one bar per week; All one bar per month (mean daily steps, green when mean >= target). |

Non-goals for v1: Health Connect / automatic step import, step reminders, hourly step breakdown, reminders, lifting tracker, cloud sync, accounts, phase history, combined weight+waist chart, CSV export, iOS verification.

## Approaches considered (chart engine)

- **Hand-rolled Skia + d3 + Reanimated (picked):** full animation and design control, uses the Skia version Expo SDK 58 bundles. Cost: ~300-400 lines of own chart code.
- **victory-native:** less code, but needs Skia >=2.15.5 while SDK 58 bundles 2.14.0; build risk.
- **react-native-gifted-charts:** SVG, quickest, weaker animation; smoothness with years of data unverified.

## Stack (my calls, from verified research)

- Expo SDK 58 (`npx create-expo-app --template default@sdk-58`), React Native 0.88, expo-router, TypeScript. New Architecture is mandatory.
- Development build (`expo-dev-client`), not Expo Go. Local Android build on Windows: Android Studio + JDK 17.
- NativeWind v4.2.7 + Tailwind 3 (v5 is still RC). **Unverified on SDK 58:** confirm at scaffold. Fallback if broken: stay on NativeWind v4 with Expo SDK 57; ask the user before switching.
- `react-native-reanimated` 4.7.1 + `react-native-worklets`, `react-native-gesture-handler`, `@shopify/react-native-skia` 2.14.0, all installed with `npx expo install` so versions match the SDK.
- `d3-scale`, `d3-shape` for chart math.
- Plain `expo-sqlite` with `SQLiteProvider` and `PRAGMA user_version` migrations. No Drizzle (its Expo docs install RC tags).
- Export: `expo-file-system` (`File` API) + `expo-sharing`. Import: `File.pickFileAsync` from `expo-file-system` (changed 2026-12-03: replaces `expo-document-picker`, one less native module).
- Tests: `jest-expo` + `@testing-library/react-native`.
- No state library. Screens read from SQLite through one small hook; all measurements load into memory (10 years is ~3,650 rows).

## Data model

```sql
-- migration 1 (PRAGMA user_version = 1)
CREATE TABLE measurements (
  id INTEGER PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('weight','waist','steps')),
  date TEXT NOT NULL,            -- local day, 'YYYY-MM-DD'
  value REAL NOT NULL,           -- kg, cm, or step count (whole number)
  created_at TEXT NOT NULL,
  UNIQUE (type, date)
);
CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
-- keys: units ('metric'|'imperial'), goal_direction, target_weight_kg, target_waist_cm, target_steps
```

Steps reuse the `measurements` table rather than getting their own table: same upsert, history, edit/delete/backdate and backup code. Migration 1 is edited directly because nothing has shipped. Rejected: a separate `steps` table (duplicates all of that for no gain).

Logging uses `INSERT ... ON CONFLICT(type, date) DO UPDATE`. The lifting tracker later adds its own tables in migration 2+.

Export file: `{ "version": 1, "exportedAt": ..., "measurements": [...], "settings": {...} }`. Import validates shape and value ranges, shows a confirm dialog with entry count split into replaced (same type and date already stored) and new, then upserts by `(type, date)` in one transaction and overwrites settings. Invalid file: reject whole file, change nothing.

## Screens (structure only; look and motion come from the design phase)

1. **Dashboard** (home): log-weight card / today's value; waist prompt card when due; weight stats (7-day average, change vs last week, 4-week rate, progress to target, colored by goal direction); weight graph; steps card (today vs target as progress, "Log steps" until today is logged); steps stats (7-day average, change vs last week, days goal hit this week); steps graph; waist stats; waist graph.
2. **Log sheet** (modal): numeric input, date (default today, quick "Yesterday" option, any past date allowed, no future), metric type (weight / waist / steps). Steps use a whole-number keypad. Used for new entries and edits.
3. **History**: all entries, newest first, filter weight / waist / steps; tap to edit, delete with confirm.
4. **Settings**: units, goal direction + targets, daily step target, export, import.

Empty states: no data (first run), 1 data point (dot, no line), fewer than 7 days (trend uses what exists).

## Trend math (pure functions, unit-tested)

- Trend line: 7-day trailing mean over calendar days, using the entries that exist in each window.
- This week vs last week: mean of last 7 days minus mean of the 7 days before. Shown only when both windows have data.
- 4-week rate: (mean of last 7 days − mean of days 22-28 ago) / 3, in kg/week. Shown only when both windows have data.
- Input validation: weight 20-400 kg, waist 30-250 cm (converted bounds in imperial); steps whole number 0-100,000 (no unit conversion); reject outside.
- Steps: 7-day average and this week vs last week use the same windows as weight; "days goal hit this week" counts days with steps >= target_steps.

## Code layout

```
src/app/                 expo-router: _layout.tsx (SQLiteProvider, theme), index.tsx (dashboard),
                         history.tsx, settings.tsx, log.tsx (modal)
src/db/                  migrations.ts, measurements.ts, settings.ts, backup.ts
src/lib/                 stats.ts, units.ts, dates.ts            (pure, tested)
src/chart/               LineChart.tsx (Skia), scales.ts (pure, tested), useScrub.ts
src/components/          cards, range tabs, number input
```

## Order of work

1. Save this design to `docs/superpowers/specs/2026-11-30-tracker-v1-design.md` and commit.
2. **Design phase:** run impeccable, then the `ui-ux-designer` agent with this spec as the brief. Output: design tokens (light + dark) and per-screen specs with motion. User approves before UI code.
3. Write the step-by-step implementation plan (superpowers writing-plans).
4. Scaffold Expo SDK 58 project, NativeWind, dev build running on the Android device. Confirm NativeWind v4 works here before anything else.
5. Data layer test-first: migrations, measurements, settings, stats, units, backup.
6. Chart: scales + Skia line/dots/goal line, bar mode for steps (bars + 7-day average line + target line), range transitions, scrub.
7. Screens per design specs, light + dark.
8. Export / import.
9. README for people who clone it (prerequisites, build, run).

## Verification

- `npx jest`: stats, units, dates, scales, backup validation, DB functions.
- `npx tsc --noEmit` and `npx expo lint`.
- `npx expo run:android` on a real device or emulator, then by hand: log weight, re-log same day (replaces), backdate, edit, delete; log waist; switch units (values convert, stored data unchanged); set goal (dashed line + stat colors change); each range tab animates; scrub shows value/date; toggle system dark mode; export, clear app data, import, data restored.
- Seed 5 years of generated entries in a dev-only script and check graph stays smooth on the "All" range.

## Open risks

- NativeWind v4 on SDK 58 unverified (fallback above).
- JDK requirement under SDK 58's Android Gradle Plugin unverified; start with JDK 17.
