# Weight Chart Implementation Plan

> **For agentic workers:** executed by ONE `frontend-implementer` for the whole plan (user rule: implement by roles, never per-task subagent loops). Steps use checkbox (`- [ ]`) syntax. The implementer never commits; the orchestrator commits once at the end.

**Goal:** Add range tabs and the `line` chart to the Dashboard weight card, with readout, TalkBack, states, the landing, and the two approved card fixes.

**Architecture:** `WeightCard` composes `RangeTabs` + `Chart mode="line"` like `StepsCard` / `WaistCard`. Values come from `entries.weight` already in memory; the trend is `trendSeries` over kg, converted to the display unit. The Dashboard bumps a weight landing counter from `eventMotion()`. Engine untouched.

**Tech Stack:** Expo SDK 58, React Native 0.88, React 19 + React Compiler, Skia chart engine (`src/chart/`), NativeWind 4, Jest + RNTL 14.

**Spec:** `docs/superpowers/specs/2026-12-04-weight-chart-design.md` + `design/pages/dashboard.md` "Weight chart" WC1–WC13 (source of truth for copy, states, motion, a11y).

## Global Constraints

- Never edit `src/chart/`, `RangeTabs`, `StatView`, `src/db/`. No new dependency, no native change.
- No phone, emulator, adb or native build. No whole-app, screen or router test.
- While building, run only the test files you touched. Full `npm test`, `npx tsc --noEmit`, `npx expo lint` once at the end.
- Every `Text` has `font-sans`. Colours from tokens only. No manual `useMemo`/`useCallback` (React Compiler).
- Values in the display unit rounded as shown (1 decimal); trend converted without rounding, rounded only in text.
- Ranges `1W 1M 3M 1Y All`, default `1M`, `useState` only.
- Copy exactly as WC5, WC9, WC11 (kg and lb).

## Review Focus

1. Imperial with a near-flat week: ticks must not mix precisions ("183 / 182.5"). Test in Task 3.
2. Latest entry yesterday vs older vs today, across midnight: readout word must follow `today`. Test in Task 3.
3. A single entry in total: no "trend" in readout or a11y value. Test in Task 3.
4. Empty range on `1W` with older data: a11y label "No entries in this range." with no goal sentence. Test in Task 3.
5. Move of today's entry to another day must not land; Undo of an older entry must not land. Test in Task 1.

---

### Task 1: Unit export and landing rule

**Files:**
- Modify: `src/lib/units.ts` (export `inUnit`)
- Modify: `src/lib/dashboardMotion.ts`
- Test: `src/lib/__tests__/dashboardMotion.test.ts`, `src/lib/__tests__/units.test.ts`

**Interfaces:**
- Produces: `export const inUnit: (type: MetricType, value: number, units: Units) => number` (unchanged body). `eventMotion(...)` signature unchanged; `lands` now true for `type === 'weight' || type === 'steps'` by the existing rule.

- [ ] **Step 1: Write failing tests** in `dashboardMotion.test.ts` (`describe('weight landing')`), with entries `[{date:'2026-12-01',value:80},{date:'2026-12-03',value:81}]`, today `'2026-12-04'`:
  - `lands` true: save today `81.2` upsert; save `'2026-12-03'` value `80.5` upsert; Undo of `'2026-12-03'` (the latest).
  - `lands` false: save `'2026-12-02'` (older) upsert; save `'2026-12-03'` value `81` (same); any `op: 'move'`; `kind: 'delete'`; Undo of `'2026-12-01'`.
  - Waist save newer than latest: `lands` false.
  - In `units.test.ts`: `inUnit('weight', 0.45359237, 'imperial')` ≈ 1; `inUnit('weight', 80, 'metric') === 80`.
- [ ] **Step 2:** `npx jest src/lib/__tests__/dashboardMotion.test.ts src/lib/__tests__/units.test.ts` → FAIL.
- [ ] **Step 3:** Export `inUnit`; in `eventMotion` replace `type === 'steps'` in both `lands` expressions with a `charted = type === 'weight' || type === 'steps'` flag. Update the comment on line 11.
- [ ] **Step 4:** Same command → PASS (existing steps cases still pass).

### Task 2: Shared `Readout`

**Files:**
- Create: `src/features/dashboard/Readout.tsx`
- Modify: `src/features/dashboard/StepsCard.tsx` (remove private `Readout` and `Part` type, import them)
- Test: `src/features/dashboard/__tests__/StepsCard.test.tsx` (unchanged, must stay green)

**Interfaces:**
- Produces: `export type Part = …` and `export function Readout({ when, parts }: { when: string; parts: Part[] })`, moved verbatim from `StepsCard.tsx:261`.

- [ ] **Step 1:** Move the code; no visual or behaviour change.
- [ ] **Step 2:** `npx jest src/features/dashboard/__tests__/StepsCard.test.tsx` → PASS.

### Task 3: `WeightCard` chart

**Files:**
- Modify: `src/features/dashboard/WeightCard.tsx`
- Create: `src/features/dashboard/__tests__/WeightCard.test.tsx` (pattern: `WaistCard.test.tsx`, inside `GestureHandlerRootView`, Skia mock props read from `jest.fn` calls)

**Interfaces:**
- Consumes: `inUnit` (Task 1), `Readout`/`Part` (Task 2), `toPoints`, `dayIndex` (`src/chart/days.ts`), `trendSeries` (`src/chart/series.ts`), `rangeWindow`, `chartYScale` (`src/chart/scales.ts`), `formatValue`, `spokenValue`, `unitOf`, `unitSpoken` (`src/lib/units.ts`), `formatDayShort`, `formatDaySpoken` (`src/lib/dates.ts`), `announce` (`src/ui/a11y.ts`).
- Produces: `WeightCard` props add `entries: Entry[]` (weight, ASC, ≥ 1), `today: string`, `land?: { key: number; delay: number }`. Export a pure helper `tickDecimals(step: number): 0 | 1 | 2` from the same file (≥ 1 → 0, ≥ 0.1 → 1, else 2).

- [ ] **Step 1: Write failing tests** (`describe('WeightCard chart')`), today `'2026-12-04'`, goal lose 78 kg:
  - renders five tabs with a11y labels "1 week" … "All time"; "1 month" selected by default; tablist "Weight chart range".
  - entries today 82.4 + earlier days → readout text "Today · 82.4 kg · trend " + trend to 1 decimal; latest `'2026-12-03'` → starts "Yesterday · "; latest `'2026-11-28'` → starts "Latest Sat 28 Nov · ".
  - imperial: goal label prop "Goal 172.0 lb"; readout "181.7 lb".
  - one entry total: a11y value has no "trend"; a11y label "Weight, last month. One entry, 82.4 kilograms. Goal 78.0 kilograms."
  - only entries older than 7 days, range `1W` (press "1 week"): a11y label "Weight, last week. No entries in this range."
  - two+ entries: a11y label matches "Weight, last month. Trend from X to Y kilograms, down Z. Goal 78.0 kilograms." where Z = X − Y of the spoken numbers.
  - `tickDecimals(2) === 0`, `tickDecimals(0.5) === 1`, `tickDecimals(0.05) === 2`.
  - 5 years of daily entries render without throwing; `All` press does not throw.
- [ ] **Step 2:** `npx jest src/features/dashboard/__tests__/WeightCard.test.tsx` → FAIL.
- [ ] **Step 3: Implement** per spec "Code contract" and WC3–WC5, WC9, WC11:
  - `values` = `toPoints(entries)` → value `Number(formatValue('weight', v, units))`; `line` = `trendSeries(toPoints(entries))` → value `inUnit('weight', v, units)`.
  - `formatTick(v)` = `v.toFixed(tickDecimals(step))`, `step` from `chartYScale('line', vis, lineVis, goalShown, true).ticks` (`ticks[1] − ticks[0]`, 1 when fewer than 2 ticks), `vis`/`lineVis` = `values`/`line` filtered to `day` in `rangeWindow(range, today, values[0].date)`.
  - Trend for a selected day: the `line` point with `day === dayIndex(sel.date)` (or `sel.line`); one entry in total → omit.
  - `<Chart key={`${today}|${units}`} mode="line" …>`; tabs `mt-5`, chart `mt-3`.
  - Header row and goal-meta `Pressable`: `h-12` → `min-h-12` (PROPOSAL A).
- [ ] **Step 4:** Same command → PASS.

### Task 4: Dashboard wiring and skeleton

**Files:**
- Modify: `src/app/(tabs)/index.tsx`

**Interfaces:**
- Consumes: `eventMotion` (Task 1), `WeightCard` props (Task 3).

- [ ] **Step 1:** Replace the single steps `land` state with per-type counters `{ weight, steps }` (each `{ key, delay }`); `landAt(type, delay)`; in `onSaved` and the Undo handler call `landAt(type, …)` when `lands` (types weight and steps only). Steps behaviour unchanged.
- [ ] **Step 2:** Pass `entries={entries}` (weight), `today={today}`, `land={land.weight}` to `WeightCard`; `land={land.steps}` to `StepsCard`.
- [ ] **Step 3:** `Skeleton()`: weight block = title bar 120 × 16 → `mt-2` two rows of two 64 × 28 blocks (row height 60, `gap-y-3`, `gap-x-3`, equal columns) → `mt-5` tabs track full × 40 `rounded-full` → `mt-3` block full × 236 `rounded-sm`; all `bg-surface-sunken`, total 544 (WC6, PROPOSAL B).
- [ ] **Step 4:** Final checks: `npm test`, `npx tsc --noEmit`, `npx expo lint` → all green.
- [ ] **Step 5:** Report DONE with the WC12 "Check by hand" list. Orchestrator commits.
