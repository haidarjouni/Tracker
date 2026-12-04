# Weight chart

Branch `feat/weight-chart`, worktree `.worktrees/weight-chart`, from `main`.

## Intent

Tracker v1 (`2026-11-30-tracker-v1-design.md`) is built except one weight feature: the chart on the Dashboard weight card. The card answers "which way am I really trending?" with numbers only; the chart adds the picture: a smooth 7-day trend line through the noisy daily dots, ending on today's amber dot, with the goal line for scale. Waist (`points`) and Steps (`bars`) already use the shared engine (`src/chart/`); weight is the first page to use `mode="line"` on a device.

## Goals

- Range tabs `1W 1M 3M 1Y All` (default `1M`, memory only) and `Chart mode="line"` under the weight stats.
- Readout, scrub, TalkBack label and value, range-change announcement, all states, in kg and lb.
- The now-dot landing after weight saves and Undo, by the Steps rule.
- The two approved card fixes: header row grows (PROPOSAL A), skeleton in the real card shape (PROPOSAL B and design call 16).

## Non-goals

- Goal-date estimate, projection line, new or changed stats, a maintain band, a persisted range (user, 2026-12-04).
- Any change to `src/chart/`, `RangeTabs`, `StatView` or the data layer. No native change, no rebuild.
- A dev data seeder or a test backup file.

## Anti-goals

- A chart that zooms on a unit switch or at midnight.
- A landing on app open, tab return, delete, move or an older backdate.
- Whole-app, screen or router tests.

## Decisions (user, 2026-12-04)

| Topic | Decision |
|---|---|
| Scope | Chart only |
| Maintain goal | One dashed goal line at the target, as lose and gain |
| Landing | Steps rule (SP7.6): only a save or Undo that makes or changes the latest weight entry; moves never land |
| Ranges | `1W 1M 3M 1Y All`, default `1M`, memory only |
| Design | Full card review by `ui-ux-designer`: `design/pages/dashboard.md` "Weight chart" WC1–WC13, approved with PROPOSAL A, PROPOSAL B and all 16 design calls (incl. "Yesterday · …" readout) |
| Scale proof | Unit tests only, incl. a 5-year series through `WeightCard` |

The design spec WC1–WC13 is the source of truth for layout, copy, states, motion and accessibility. This document adds only the approaches, the system view and the code contract.

## Approaches

1. **`WeightCard` composes `Chart` and `RangeTabs`, like `StepsCard` and `WaistCard` (picked).** Smallest diff, the house pattern, engine untouched.
2. A shared `MetricChartCard` for all three cards. Rejected: refactors finished cards for no user gain; revisit if a 4th chart card appears (lifting tracker).
3. Trend computed in `TrackerDataProvider`. Rejected: one consumer, extra provider state.

## System view

```
SQLite ─► TrackerDataProvider (entries.weight, goal, units) ─► Dashboard index.tsx
   ─► WeightCard(stats, goal, units, today, entries, land)
        ├─ toPoints(entries) ─► display values rounded as shown
        ├─ trendSeries(kg points) ─► converted, not rounded
        ├─ chartYScale + rangeWindow ─► tick step ─► formatTick precision
        └─ RangeTabs + <Chart key={today|units} mode="line">
```

- Load: 10 years ≈ 3,650 rows, already in memory. `trendSeries` O(n) per data change; the React Compiler memoizes per `entries`/`units`. The engine downsamples dots and thins the path; the zoom runs on the UI thread.
- A third Skia canvas on the Dashboard. Risk: scroll frame cost. Checked by hand; revisit only if it stutters.

## Code contract

- `src/features/dashboard/WeightCard.tsx`
  - New props: `entries: Entry[]` (weight, date ASC, ≥ 1), `today: string`, `land?: { key: number; delay: number }`.
  - `const [range, setRange] = useState<Range>('1M')`. `RangeTabs` items and a11y labels per WC3; tablist "Weight chart range"; `onChange` sets range and `announce(chartLabel(r))`.
  - `values` = `toPoints(entries)` each converted with `formatValue('weight', kg, units)` → `Number(...)` (rounded as shown). `line` = `trendSeries(toPoints(entries))` with each value converted kg → display without rounding (export the existing private `inUnit(type, value, units)` from `src/lib/units.ts`; no new conversion code). `goal` rounded as shown; `goalLabel` "Goal 78.0 kg".
  - `formatTick`: precision from the tick step (`chartYScale('line', valuesInWindow, trendInWindow, goal, true)`, `ticks[1] − ticks[0]`): ≥ 1 whole, ≥ 0.1 one decimal, else two (WC4).
  - `renderReadout`, `a11yLabel`, `a11yValue`, state texts per WC5, WC9, WC11. Resting date part: "Today" / "Yesterday" / "Latest Sat 28 Nov". With one entry in total, no trend part.
  - `<Chart key={`${today}|${units}`} …>`. Range tabs `mt-5`, chart `mt-3`.
  - Header row and goal meta pressable: `h-12` → `min-h-12` (PROPOSAL A).
- `src/features/dashboard/Readout.tsx`: the Steps card's private `Readout` moved out and used by both cards. No visual change.
- `src/lib/dashboardMotion.ts`: `lands` for weight by the same rule as steps; waist stays out.
- `src/app/(tabs)/index.tsx`: a weight land counter separate from the steps one, bumped at the event's `stats` delay (WC7.1, WC7.4); pass `entries`, `today`, `land` to `WeightCard`. `Skeleton()`: weight block in the 2 × 2 stat grid + tabs track 40 + chart block 236, total 544 (WC6).

## Builder's calls (orchestrator, after the builder check)

- `valuesInWindow` / `trendInWindow` for the tick step are the display-unit `values` and `line` filtered to `p.day` within `rangeWindow(range, today, first)`, exactly as `Chart.tsx` filters `visible` / `lineVisible` (not `windowPoints`, which adds a point on each side), so the page's step equals the engine's.
- `eventMotion()` keeps one `lands` boolean, now true for weight or steps by the same rule; the caller bumps that type's counter. The first weight save ever may return `lands: true`; harmless, the engine never lands on mount.

## Tests (seams)

- `src/lib/__tests__/dashboardMotion.test.ts`: weight lands on today's first save, a changed latest value, a newer backdate, Undo of the latest; does not land on a move, the same value, an older backdate, a delete, Undo of an older entry. Steps cases unchanged.
- `src/features/dashboard/__tests__/WeightCard.test.tsx` (single component in `GestureHandlerRootView`, pattern `WaistCard.test.tsx`): five range tabs, default `1M`; chart props (mode, goal, goalLabel) in kg and lb; readout resting Today / Yesterday / Latest and the one-entry form; a11y label (two+ entries, one entry, empty range) and value; tick precision; 5-year series renders.
- `StepsCard.test.tsx` stays green after the `Readout` move.

## Work by role

1. `frontend-implementer` builds everything above (no data-layer change, so no `backend-implementer`). Brief: no phone, emulator, adb or native build; run only touched test files while building; end with the WC12 "Check by hand" list.
2. Glue: `npm test`, `npx tsc --noEmit`, `npx expo lint` in the worktree.
3. `code-reviewer`, then `security-auditer`.
4. `CLAUDE.md` and the graph.
5. Commit on `feat/weight-chart`. Push only on the user's word. Never merge.

## Verification

- `npm test`, `npx tsc --noEmit`, `npx expo lint` green.
- By hand, from the WC12 list: Metro from the worktree (no native change).
