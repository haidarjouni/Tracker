# Waist: prompt card, waist card with chart, waist goal (lose / maintain)

## Context

Waist is half built. The log sheet already logs waist (cm/in). `useTrackerData` returns `entries.waist` and `targetWaistCm`. `src/db/settings.ts` has `saveTargetWaist` / `clearTargetWaist`. The chart engine's `points` mode was built for waist, and no page uses it yet. `design/pages/dashboard.md` already designs the waist prompt card and the waist card (§4, §8, §9, copy). What's missing: everything the user sees for waist, plus a way to set a waist goal. This work adds it, reusing what exists. Nothing new is invented where a pattern already exists.

## Decisions (user, 2026-12-03)

| Topic | Decision |
|---|---|
| Scope | Waist only. The weight card chart and the steps cards stay out. |
| Setting the goal | A "Target waist" row in Settings › Goal, under "Weight", opens a small sheet. |
| Direction | **Lose / Maintain** choice, like the weight goal (no Gain). |
| Prompt card | Shows when the last waist entry is ≥ 7 days old, or none exists. No setting. |
| Waist card | As designed: Latest · vs previous · To target. Points chart. Ranges **1M / 3M / 1Y / All** (1W dropped), default 3M. |
| Card goal tag | Header tag "Goal: lose to 88.0 cm ›" when a goal is set. Tapping it opens the waist goal sheet. |
| Build approach | Extend `GoalForm` / `GoalSheet` with a `metric: 'weight' \| 'waist'` prop. No second form. |

## My calls (user may override)

- **Maintain tolerance:** on target = |latest − target| ≤ 1.0 cm. Steady = |change| ≤ 0.5 cm. Same numbers as weight, compared in stored cm.
- A stored `target_waist_cm` with no direction (old data, old backups) reads as **lose**.
- **No native change, so no rebuild.**

## Design comes first (user, 2026-12-03)

The **ui-ux-designer** agent designs the whole waist scope before any code. I do not design it. The user reviews its spec before the implementers start. The copy table below and the open design points are the **designer's starting brief**, not final decisions. The designer may change them, and the implementers build from the designer's spec.

Open design points for the designer:
- Does the waist card always show, including the first-run empty plot from dashboard.md §9, or only after the first entry?
- Card order: log card, waist prompt, weight card, waist card. Steps cards slot in later, between the weight card and the waist card.
- Does the waist card need an edit entry point? History does not exist yet.
- The "Latest" stat sub-label, e.g. a relative day.
- The waist goal sheet layout as a `GoalSheet` variant: Lose/Maintain, the preview text, and Clear with Undo.
- The Settings "Target waist" row.
- Chart readout, empty, one-point and empty-range texts.
- Motion: the prompt collapse and the point landing.
- Light and dark themes, TalkBack labels, and font scale.

## Design review (user, 2026-12-03)

The design spec is approved: `design/pages/dashboard.md` "Waist" part (W1–W13), `goal-sheet.md` §14 and `settings.md` §15. **Those specs win over the copy table below.** Changes from the brief:
- The Settings row label is **"Waist"**, not "Target waist".
- **There is an edit icon on the "Latest" stat.** It opens the log sheet in edit mode for the latest waist entry: change the value, move the date, or delete (W13).
- Focus targets: `waistTitle`, `waistLog`, `waistMeta`, `waistEdit`.

## Built differently from the design (accepted, 2026-12-03)

- **Prompt card exit is a fade (`fadeOut`), not the W-S2 height collapse.** Reanimated has no ready-made height exit. The cards below spring up through `Rise` `layoutDelay`. The prompt's entry uses the standard `Rise`, not a 0-to-152 height grow. Check the feel on the phone; revisit if the gap closing late looks wrong.

## Shared contract

```ts
// src/lib/goal.ts (add; weight API unchanged)
export type WaistDirection = 'lose' | 'maintain';
export type WaistGoal = { direction: WaistDirection; targetCm: number };
export const MAINTAIN_TOLERANCE_CM = 1.0;
isWaistReached(direction, latestCm, targetCm): boolean      // rounded to 0.1 like isReached
waistGoalPreview(direction|null, targetCm|null, latestCm|null, units): string
waistGoalMeta(goal, units): string                          // "Goal: lose to 88.0 cm" / "Goal: maintain 88.0 cm"

// src/lib/units.ts (add): per-metric versions of the weight-only helpers
formatDelta(type, value, units)   // "−1.0" (signed, like formatDeltaKg)
spokenDelta(type, value, units)   // like spokenDeltaKg
formatToGoValue(type, current, target, units) // difference of the two rounded display values, like formatToGo
// formatDeltaKg / spokenDeltaKg / formatToGo keep working (may delegate)

// src/lib/stats.ts: ToTarget distance field `kg` renamed to `value` (WeightCard updated)

// src/lib/waist.ts (new, pure)
// Takes units like weightStats: a gap that rounds to 0.0 in the display unit counts as Reached,
// and a change that displays as 0.0 is not coloured.
waistStats(entries: Entry[], goal: WaistGoal | null, units: Units): {
  latest: { date: string; cm: number } | null;
  vsPrevious: ChangeStat;            // latest − previous entry; toward per direction; maintain → 'Steady'
  toTarget: ToTarget;                // reuse ToTarget from stats.ts ('none' | 'noData' | 'reached' | 'distance')
}
waistPrompt(entries: Entry[], today: string): { kind: 'never' } | { kind: 'due'; days: number; cm: number } | null

// src/db/settings.ts — replace saveTargetWaist / clearTargetWaist
// (only the hook and tests use them today)
getWaistGoal(db): Promise<WaistGoal | null>      // missing/invalid direction + valid target → 'lose'
saveWaistGoal(db, goal)                          // one transaction; RangeError on bad direction or 30–250 cm
clearWaistGoal(db)                               // deletes both keys in one transaction
// new SettingKey 'waist_goal_direction' ('lose' | 'maintain'); isValidSettingValue covers it

// src/db/backup.ts
// SETTING_KEYS += 'waist_goal_direction'. Direction without target_waist_cm: drop it on export,
// reject as 'invalid' on import. Target alone stays valid (reads as lose). BACKUP_VERSION stays 1:
// older app versions skip unknown keys.

// src/hooks/useTrackerData.tsx: `targetWaistCm` → `waistGoal: WaistGoal | null`

// GoalForm / GoalSheet: discriminated props
| { metric: 'weight'; goal: Goal | null; avg7; hasWeight; onSaved(g: Goal, changed); onCleared(prev: Goal) }
| { metric: 'waist';  goal: WaistGoal | null; latestCm: number | null; onSaved(g: WaistGoal, changed); onCleared(prev: WaistGoal) }
```

## Copy (waist): starting brief for the designer; its spec wins

| Where | Text |
|---|---|
| Sheet title | Waist goal (mirrors the weight sheet's title pattern) |
| Directions | Lose · Maintain (a11y "Lose waist size", "Maintain waist size") |
| Field | Target waist, unit cm/in; a11y "Target waist in centimetres/inches" |
| Errors | Enter a target between 30 and 250 cm. · Enter a number, like 88.0. · Couldn't save your goal. Try again. · Couldn't clear your goal. Try again. |
| Preview | Your latest waist is 91.0 cm. · 3.0 cm to go from your latest waist of 91.0 cm. · Within 1.0 cm of 88.0 cm counts as on target. · Your latest waist of 87.5 cm already meets this goal. · No waist logged yet. · Choose lose or maintain. |
| Clear | Clear goal → snackbar "Waist goal cleared" + Undo ("Undo clear waist goal"), restore announces "Waist goal restored." |
| Saved | announce "Waist goal saved: lose to 88.0 centimetres." |
| Settings row | Target waist · "Lose to 88.0 cm" / "Maintain 88.0 cm" / "Not set"; a11y "Waist goal, …" |
| Card | Waist · Goal: lose to 88.0 cm · Latest · vs previous · To target · Optional, set in Settings · Reached · to go · Steady · away from goal · Needs a second measurement |
| Prompt | Time to measure your waist · Last measured 9 days ago: 91.0 cm · Log waist / Measure your waist · Once a week is enough. · Log waist |
| Chart | Readout "Latest Mon 23 Nov · 91.0 cm" (today: "Today · 91.0 cm"), scrub "Mon 16 Nov · 92.0 cm". Goal label "Target 88.0 cm". Empty "Your waist line starts with your first measurement." One point "Log a few more measurements to see your line." Empty range "No waist entries in the last month / 3 months / year" |

Imperial uses inches everywhere, through `formatValue('waist', …)` / `unitOf`.

## Work, by role (worktree `.worktrees/waist`, branch `feat/waist` from `main`)

0. **Setup (me):**
   - `git worktree add .worktrees/waist -b feat/waist main`, then `npm ci` inside it.
   - Save this brief as `docs/superpowers/specs/2026-12-03-waist-design.md`.
   - Save a feedback memory: UI/UX design goes to the ui-ux-designer agent, never to me.

0b. **ui-ux-designer** (in the worktree):
   - Inputs: the user decisions, the open design points and the copy brief above. It also reads `design/DESIGN.md`, `design/pages/dashboard.md`, `goal-sheet.md`, `settings.md` and the chart engine spec.
   - It updates those page specs for the waist prompt card, the waist card with its chart, the waist goal sheet variant and the Settings "Target waist" row.
   - It writes no app code.
   - **The user reviews the design. Implementers start only after the user approves it.** If the design changes the contract below, I update the contract first.

1. **backend-implementer** (parallel with 2), test-first:
   - `src/lib/goal.ts` waist additions; `src/lib/waist.ts` (`waistStats`, `waistPrompt`).
   - `src/db/settings.ts` waist goal get/save/clear plus the new key; `src/db/backup.ts` key and pair rule.
   - `src/hooks/useTrackerData.tsx` returns `waistGoal`.
   - Tests: extend `goal.test.ts`, `settings.test.ts`, `backup.test.ts`; new `waist.test.ts`. Cover:
     - prompt at 6, 7 and never days;
     - vs previous with one entry;
     - maintain steady at 0.5 cm and on target at 1.0 cm;
     - legacy target with no direction reads as lose;
     - backup with a direction but no target is rejected.

2. **frontend-implementer** (parallel with 1): builds from the approved designer spec and codes against the contract.
   - `GoalForm` / `GoalSheet` gain the `metric` prop. The weight path must stay byte-identical in behaviour, and the existing `GoalForm` tests must pass unchanged.
   - New `src/features/dashboard/WaistPromptCard.tsx`: Card + tonal "Log waist". Exit motion per dashboard.md §8 #8.
   - New `src/features/dashboard/WaistCard.tsx`:
     - Header, goal tag and stats, reusing `StatView` like `WeightCard`.
     - `RangeTabs` for 1M/3M/1Y/All, with the range state kept in the card.
     - `<Chart mode="points">`: values are `toPoints(entries.waist)` in display units; `goal` is the target in display units; pass `land` when a waist save changes the latest point.
   - `src/app/(tabs)/index.tsx`:
     - The log state carries `type`, so the prompt opens the sheet with `type="waist"`.
     - New focus targets `waistLog` and `waistMeta`.
     - The goal sheet state carries `metric`.
     - A waist goal clear gets an Undo snackbar.
     - Waist saves don't change the log card.
   - `src/app/(tabs)/settings.tsx`: "Target waist" `SettingsRow` after "Weight", opening `GoalSheet metric="waist"`, with the same value crossfade and Undo as the weight row.
   - Tests:
     - `GoalForm` waist: Lose/Maintain only, the cm and in range errors, the preview with and without a latest value, clear.
     - `WaistCard`, single component with the Skia mock: stat texts for no goal, reached, and one entry.
   - Brief says: no phone, emulator or adb. Run only touched test files. End the report with a "Check by hand" list.

3. **Glue (me):** full `npm test`, `npx tsc --noEmit`, `npx expo lint` in the worktree; fix what breaks.
4. **code-reviewer** reviews the whole diff against this spec. Then **security-auditer** checks the backup import of the new key, which is a trust boundary. Findings go back to the implementer that owns the code.
5. **Docs:**
   - `CLAUDE.md`: current state, `waistGoal`, the `GoalForm` metric prop, the chart's first use.
   - The design pages: the designer already updated them in step 0b.
   - Then `graphify update .` and the graphify skill with `. --update`.
6. **Commit and push `feat/waist`.** The user merges. Never merge into main.

## Verification

- `npm test`, `npx tsc --noEmit` and `npx expo lint` all pass in `.worktrees/waist`.
- By hand on the phone: run `npx expo start` from the worktree on the installed dev build.
  - **Prompt card:**
    - With no waist entries, the prompt reads "Measure your waist".
    - Log waist from the prompt: the prompt collapses, and the point lands on the waist chart.
    - Backdate a waist entry 8 days: the prompt shows "Last measured 8 days ago".
  - **Waist card:**
    - The range tabs zoom between 1M, 3M, 1Y and All.
    - Scrubbing snaps to entries, and the readout text is right.
    - With no goal, "To target" reads "—" and "Optional, set in Settings".
  - **Settings › Target waist:**
    - Set lose 88: the card tag, the target line and the "to go" value all show.
    - Switch to maintain: "Steady" and "Reached" follow the ±0.5 / ±1.0 cm rules.
    - Clear the goal, then Undo.
    - Tap the card's goal tag: it opens the same sheet.
  - **Imperial:** every waist value shows in inches.
  - **Weight goal:** the weight goal sheet behaves exactly as before.
  - **Backup:** export, then import, keeps the waist goal.
  - **Themes:** light and dark both look right.
