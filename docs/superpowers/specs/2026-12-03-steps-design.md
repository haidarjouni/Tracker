# Steps: today card, stats card with bar chart, daily steps target

Branch `feat/steps`, worktree `.worktrees/steps`.

## Intent

Steps can be logged since core metrics (#9), but nothing shows them and the target cannot be changed. This work finishes steps on the Dashboard and in Settings, reusing what exists: `useTrackerData` (`entries.steps`, `targetSteps`), `saveTargetSteps`, `LogSheet` with `type="steps"`, `StatView`, `Odometer`, `RangeTabs`, `Chart` (bars mode), `Rise`, `Sheet`, `NumericInput`, `SettingsRow`, `delays()`.

Look, states, motion, a11y and copy: `design/pages/dashboard.md` "Steps slice" (SP1–SP12), `design/pages/settings.md` §15, `design/DESIGN.md` §5.15 (progress bar). This document adds the decisions and the code contract only.

## Goals

- Steps today card (always shown) and Steps card (stats + range tabs + bar chart, shown once a steps entry exists) on the Dashboard, after the weight card.
- One target sheet, opened from Settings → Goal → "Daily steps" and from the Steps card's "Target: 10,000 ›" meta.

## Non-goals

- Health Connect or any automatic step source. No native change, no rebuild.
- History, waist cards, the weight chart.
- Any edit to `src/chart/` (the engine is used, never changed).
- Device and visual checks: the user does them later.

## Decisions (user, 2026-12-03)

| Topic | Decision |
|---|---|
| Layout | Two cards, as in the v1 spec |
| Logging habit | Evening, for today. Not logged: sub-line "Yesterday: 9,812" |
| Missing days | Skipped in averages; `Goal hit` counts an unlogged day as not hit, always "of 7" |
| Empty state | Steps today card always shows; Steps card enters with the first steps entry |
| Target editing | One sheet, from a Settings row and from the Steps card header meta |
| Chart | As DESIGN.md §6 (daily / weekly 1Y / monthly All bars, average line, target line, default 1M) |
| Stats grid | 2 columns like the weight card: average + Goal hit, then vs last week, one empty cell |
| "Goal hit" label | Its own row under the progress bar at every font scale; card 156 → 188 |
| Approach | Designer pass first (done), then implementers |

Builder's calls are recorded in the slice's assumptions list (SP12) and settings.md §15.

## Code contract

```ts
// src/lib/stats.ts (backend)
export type StepsStats = {
  avg7: number | null;        // whole-step mean of logged days in today-6..today, rounded
  avg7Hit: boolean;           // avg7 !== null && avg7 >= target
  vsLastWeek: number | null;  // avg7 - (rounded mean of logged days in today-13..today-7); null if either is null
  goalHit: number;            // days in today-6..today with steps >= target (0-7)
};
export function stepsStats(entries: Entry[], today: string, target: number): StepsStats;

// src/lib/units.ts (backend), only if missing
formatSignedSteps(n: number): string   // "+820" · "−1,204" (U+2212) · "0"
spokenSignedSteps(n: number): string   // "plus 820 steps" · "minus 1,204 steps"

// src/components/ProgressBar.tsx (frontend), DESIGN.md §5.15
<ProgressBar value max animate delay accessibilityLabel />

// src/features/steps/TargetStepsForm.tsx + TargetStepsSheet.tsx (frontend), settings.md §15.3
// Form validates with the same rule as saveTargetSteps (whole 1-100,000) and calls it.
// Rendered by both Settings and the Dashboard, like GoalSheet.

// src/features/dashboard/StepsTodayCard.tsx, StepsCard.tsx (frontend), dashboard.md SP3-SP11
```

Dashboard wiring (`src/app/(tabs)/index.tsx`): log sheet state gains `type` (Steps from "Log steps" and the today card's edit icon, `editDate` today; `+` stays Weight). `onSaved` / `onDeleted` / Undo compute "card changed" per type (weight: log card, steps: Steps today card) for `delays()`. A steps landing counter feeds `Chart` `land` (SP7.6). The Chart is keyed on `today`.

## Work by role

1. **backend-implementer**: `stepsStats` and any formatter, test-first in `src/lib/__tests__/` (missing days skipped, goal-hit count incl. unlogged days, null cases, window edges, rounding).
2. **frontend-implementer** (parallel): `ProgressBar`, `StepsTodayCard`, `StepsCard`, `TargetStepsForm`/`Sheet`, Dashboard and Settings wiring. Tests: `ProgressBar`, `TargetStepsForm`, `StepsTodayCard`, `StepsCard` as single components. No screen tests, no phone, emulator or adb. Ends with a "Check by hand" list incl. the first-use chart checks (dashboard.md SP12).
3. Glue: full `npm test`, `npx tsc --noEmit`, `npx expo lint`.
4. **code-reviewer**, then **security-auditer**.
5. Docs: `CLAUDE.md` state, `graphify update .`, graphify skill `. --update`.
6. Commit and push `feat/steps` when the user asks. Never merge into `main`.

## Verification

`npm test`, `npx tsc --noEmit`, `npx expo lint` green in the worktree. Device checks later, by the user, from the "Check by hand" list.
