# Chart engine

Branch `feat/chart-engine`, worktree `C:\_work\Tracker-chart`.

## Intent

Steps and Waist will be built next in parallel worktrees, and both need a chart. This work builds the shared chart engine once, so there are never three engines. Each page (weight, steps, waist) wires its own chart later, in its own work. The look, marks, motion, states and accessibility are already specified: `design/DESIGN.md` §5.7 and §6, and `design/pages/dashboard.md` §4 (per-metric chart table), §6 (card rhythm), §8 (motion rows 1–5), §9 (states), §10 (accessibility) and §11 (copy). This document adds only the decisions and the code contract.

## Goals

- One Skia chart component with three modes: `line` (weight: trend line + raw dots), `points` (waist: line through entries + 6 dp points) and `bars` (steps: daily, weekly or monthly bars + 7-day average line). It also draws the goal/target line or the pinned goal label, the now-dot with its 4 dp gap, gridlines and labels.
- Scrub by pan or tap, the readout row, a range-change zoom, and TalkBack `adjustable` behaviour.
- Pushed on its own, so the page work can branch from it.

## Non-goals

- Wiring any chart into a page, the weight chart included. Page work does that later. It uses the engine and never edits it.
- Metric-specific readout, summary and TalkBack strings. Each page writes its own and passes them in through `renderReadout`, `a11yLabel` and `a11yValue`.
- `RangeTabs` and the data hook. Already on `main` (core metrics, #9): `src/components/RangeTabs.tsx` and `useTrackerData`.
- Haptics.
- A dev data seeder.
- Any change to the chart look in DESIGN.md §6.

## Anti-goals

- Charts that stutter on the `All` range with years of data, or block the JS thread while zooming.
- A chart API that steps or waist have to change to use it.
- Whole-app or screen tests (CLAUDE.md).

## Decisions (user, 2026-12-03)

| Topic | Decision |
|---|---|
| Rings | The dot rings in the spec only: now-dot 2 dp `surface` casing, scrub-dot casing, and the 10 dp hollow empty-state ring. No progress rings. |
| Bars and points modes | Built now. Checked by unit tests only, on their pure geometry. The user sees them for real when the steps and waist worktrees use them. |
| User's own logs | Local test fixture only: `src/chart/__tests__/fixtures/user-log.csv` (`date,weight_kg,waist_cm,steps`, blanks where not logged). Git-ignored (personal data, public repo): tests that read it skip when the file is missing. Not seeded into the phone. |
| Range-change motion | Matrix zoom (below). |
| Scope | Engine only (user, 2026-12-03). Pages and their charts come later. |
| Shipping | Commit and push the branch. Never merge into `main`; the user merges. |

## Approaches (range-change motion)

- **Matrix zoom (picked).** The engine builds each path once, in data space (x = day index, y = value), over all data. On a range change it animates one affine transform (scale + offset) on the UI thread with `spring('spatialDefault')`. Each frame, it copies the path and transforms it with that matrix. The stroke is applied after the transform, so the line width stays 3 dp. A monotone cubic stays exact under per-axis scaling, so the curve never changes shape. Dot and point centres are mapped through the same transform in a worklet. This gives the zoom the spec asks for, with no JS-thread work per frame.
- Crossfade only. Rejected: it loses the zoom the spec asks for. It stays as the reduced-motion fallback (`dur-quick` crossfade).
- JS-thread recompute with d3 every frame. Rejected: it drops frames on long ranges.

## Builder's calls (made by me, the user can override)

- **Range windows end today.**
  - `1W` = 7 days, `1M` = 30, `3M` = 91, `1Y` = 365.
  - `All` = first entry to today, at least 7 days.
  - The x domain is `[start − 0.5, today + 0.5]` in day units, so the first and last days are not cut off at the edges.
- **Trend** = the 7-day trailing mean over calendar days, computed over all data. There is one trend point per calendar day whose window (that day and the 6 before it) holds at least 1 entry. The first visible point uses days before the window.
- **Units.** The engine is unit-agnostic. Callers pass values in display units (kg or lb), plus formatters. Ticks are nice numbers in the display unit.
- **Range state** is held by the page's card, in memory, and passed to both `RangeTabs` and `Chart`.
- **Downsampling** happens per range, at the target range of a zoom. Raw dots: at most 1 per 2 dp column, keeping the dot closest to the trend. Trend: about 1 point per dp. Bars: weekly buckets on `1Y`, monthly on `All`, mean of logged days, `hit` when mean ≥ target. A day with 0 steps is drawn as a 2 dp dot.
- **Dots during a zoom.** The engine shows the target range's dot set from the start of the zoom. Dots do not cross-fade.
- **Label crossfade.** Y and x labels crossfade (`dur-quick`) between the old and the new tick sets. Gridline positions zoom with the transform; gridlines that leave the plot fade out.
- **Readout row.** Selection lives in a shared value on the UI thread. The selected date reaches JS with `runOnJS` only when it changes to another day, and the readout text re-renders only then.
- **Trend at gaps.** The trend line breaks when 7 or more days in a row have no entry, so it never invents a line across missing weeks. `linePath` returns one SVG string holding several subpaths (`M` per segment). The matrix zoom still transforms one path.
- **Trend end and now-dot.** The trend stops on the day of the latest entry, not 6 days after it. The now-dot sits there. The resting readout's trend value and the landing both use that point.
- **Bars on `1Y`/`All`.** `Chart` calls `barBuckets` itself from the daily `values` and `goal` (the target). Scrub and TalkBack snap to a bar, which is a whole period. The 7-day average `line` stays daily under weekly and monthly bars.
- **Scrub targets.** Scrub and TalkBack swipe step through the drawn marks: drawn dots for line mode, points for points mode, bars for bars mode. On `1W` to `3M`, nothing is downsampled, so that means every entry. On `1Y`/`All`, it means the downsampled dots (dashboard.md §9).
- **Fixture tests.**
  - Every trend value lies between the min and max of its window.
  - The trend has no point after the last entry.
  - After downsampling, there are at most `width / 2` dots.
  - `trendSeries` + `thinLine` + `downsampleDots` on the full fixture run under 50 ms in Jest.
  - The same checks run against a generated 5-year series, which is always present. The user's CSV is extra, and its tests skip when the file is missing.
- **Fonts in Skia.** Labels use `matchFont` with family `Manrope` (embedded by `expo-font`) and `tabular-nums` digits. If `matchFont` cannot find Manrope, fall back to `useFont` with the bundled TTF. The frontend implementer checks which one works.

## Code contract

All code lives in `src/chart/`. Pure modules have no React, Skia or Reanimated imports, and are unit-tested.

```ts
// types.ts
export type Range = '1W' | '1M' | '3M' | '1Y' | 'All';
export type ChartMode = 'line' | 'points' | 'bars';
export type Point = { date: string; day: number; value: number };   // day = dayIndex(date)
export type Bar = { date: string; day: number; span: number; value: number; hit: boolean };
// For a bar, `date`/`day` is the first day of its period, `span` its length in days (1, 7, or days in month), value = mean of logged days.
export type Selection = { date: string; span: number; value: number; line: number | null; hit?: boolean };
// The scrubbed mark: a dot/point (span 1) or a bar (span = its period). `line` = trend / 7-day avg on that day (bars: on the period's last day).

// days.ts
dayIndex(iso: string): number                // whole days since 1970-01-01 (UTC arithmetic, like addDays)
fromDayIndex(day: number): string
toPoints(entries: Entry[]): Point[]          // Entry from src/lib/stats.ts, date ASC

// scales.ts
rangeWindow(range: Range, today: string, firstDate: string | null): { start: string; end: string }
yScale(values: number[], goal: number | null):
  { min: number; max: number; ticks: number[]; goal: 'line' | 'pinnedBottom' | 'pinnedTop' | null }
  // data min/max over the visible window, 10% pad each side, nice-rounded, 3 ticks (d3-scale `nice`/`ticks`).
  // Goal joins the domain only when it lies within one data span of the nearest data edge; otherwise pinned.
  // Flat data (one value or all equal): ±1 unit around the value before padding.
xTicks(range: Range, start: string, end: string, locale?: string): { day: number; label: string }[]
  // 4–6 labels, formats per DESIGN.md §6.1 (Mon · 2 Nov · Oct · Jan · 2025 / Mar 26)
toMatrix(window, y, plot: { width: number; height: number }): { sx, sy, tx, ty }
  // affine map from data space to plot pixels; the UI animates these 4 numbers

// series.ts
trendSeries(points: Point[]): Point[]                         // 7-day trailing mean (see calls above)
thinLine(points: Point[], pxPerDay: number): Point[]          // ~1 point per dp
downsampleDots(dots: Point[], trend: Point[], pxPerDay: number): Point[]   // ≤ 1 per 2 dp column
barBuckets(points: Point[], range: Range, target: number): Bar[]
linePath(points: Point[]): string                             // d3-shape line + curveMonotoneX, data space, SVG string

// scrub.ts (worklet-safe: plain arrays, 'worklet' directive)
nearestIndex(days: number[], day: number): number            // −1 when empty
stepIndex(index: number, dir: 1 | -1, length: number): number

```

The UI component:

```tsx
// Chart.tsx
<Chart
  mode="line"                 // 'line' | 'points' | 'bars'
  range={range}
  today={today}
  values={points}             // display units, date ASC: raw weights / waist entries / daily steps
  line={trend}                // line: trend · bars: 7-day avg · points: omitted (line goes through values)
  goal={goalDisplay}          // number | null: goal / target line
  goalLabel="Goal 78.0 kg"
  formatTick={(v) => string}
  renderReadout={(sel: Selection | null) => ReactNode}   // null = resting
  a11yLabel={summary}
  a11yValue={(sel: Selection | null) => string}
  emptyText="Your trend line starts with your first entry."
  emptyRangeText="No weight entries in the last month"
  onePointText="Log a few more days to see your trend."
  land={{ key, delay }}       // optional: now-dot landing (dashboard.md §8 #5) when `key` changes
/>
```

The chart owns: the readout row (32 dp), the plot (184 dp), the x labels, scrub (Gesture Handler v3 `usePanGesture` + tap: activate after 8 dp horizontal, fail after 8 dp vertical, snap to the nearest day with data, fade out 1.5 s after release), the zoom, the label crossfade, the empty / one-point / empty-range states, the pinned goal label and the landing. Colours come from `colors[scheme]` in `src/theme/tokens.ts`, strokes from `stroke`, springs from `spring()` in `src/motion/springs.ts`. Reduced motion (`useReducedMotion`) gives a `dur-quick` crossfade for range changes, an instant landing, and the scrub marker with opacity only.

## Work by role

1. **backend-implementer** writes `types.ts`, `days.ts`, `scales.ts`, `series.ts` and `scrub.ts`, test-first, with the fixture tests.
2. **frontend-implementer** writes `Chart.tsx` and its private parts (marks, labels, scrub hook) against the contract.
   - Test: `Chart` renders as a single component inside `GestureHandlerRootView` with the stub Skia mock, for the empty, one-point and data states, in all three modes, plus the a11y label and value it receives.
   - The brief says: no phone, emulator or native build. End the report with a "Check by hand" list, for when a page first uses the chart.
3. Steps 1 and 2 run in parallel. Then glue them together and run the full checks.
4. **code-reviewer**, then **security-auditer**.
5. Update docs: `CLAUDE.md` (state, `src/chart/`, jest notes) and `graphify update .`.
6. Commit and push `feat/chart-engine` (ci-shipper, after the user approves). No merge.

## Verification

- `npm test`, `npx tsc --noEmit` and `npx expo lint` all pass in the worktree.
- Checking by hand waits until the first page uses `Chart`. That page's work carries the device checklist from step 2.
