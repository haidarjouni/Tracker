# Core metrics: one log sheet, per-metric input rules, edit any day, one data source

## Context

Steps, Waist and History will be built next in parallel worktrees. All three need the same base: a log sheet that handles all three metrics, input rules per metric, editing an entry on any day, and one data source that loads all metrics plus their targets. Today all of it is weight-only:
- `LogForm` hard-codes `'weight'`, kg/lb, weight copy, and edits only today's entry (`src/features/log/LogForm.tsx:57`).
- `useWeightData` loads only weight + goal (`src/hooks/useWeightData.tsx:11`).

Build this once on `feat/core-metrics` and merge it first. Each later worktree then branches from it, so there are not three different solutions.

## Decisions (user, 2026-12-03)

| Topic | Decision |
|---|---|
| Steps range | Whole number 0–100,000 (already enforced in `src/db/measurements.ts:12`) |
| Type switch in edit mode | Hidden. Edit is locked to the entry's type; title "Edit waist" etc. |
| Switching type in a new entry | Clears the typed value, keeps the chosen date |
| Data hook | Rename to `useTrackerData` / `TrackerDataProvider`, entries keyed by type (contract below) |
| Targets | Core reads **and** writes them (validated setters + tests) |

## My calls (user may override)

- Type control = **Range tabs §5.7** (as `design/pages/log-sheet.md` §3 planned), built as a generic `src/components/RangeTabs.tsx` so the charts worktree reuses it. Light-theme thumb border uses `text-secondary` instead of `outline` (the open 2.6:1 contrast issue in DESIGN.md §5.7).
- New mode shows the switch everywhere (Dashboard `+`, log card, later History). Title "Log entry". Initial type comes from the caller (Dashboard: weight).
- Feedback rule unchanged: saves for today are announced to the screen reader only; past days get a snackbar. Waist/steps saved today show nothing visible on the Dashboard until their cards land in the Steps/Waist worktrees.
- Waist in imperial: inches, bounds rounded inward 11.9–98.4 in, 1 decimal, stored cm. Steps: no conversion; shown with thousands separator ("6,240"); input text is plain digits.
- No designer pass. Copy follows the existing weight patterns (table below). `design/pages/log-sheet.md` gets updated to match.
- No new native library and no native config change, so no rebuild. The installed dev build works with Metro started from the worktree.

## Shared contract (both implementers code against this)

```ts
// src/hooks/useTrackerData.tsx (replaces useWeightData.tsx)
const { status, entries, goal, targetWaistCm, targetSteps, reload } = useTrackerData();
// entries: Record<MetricType, Measurement[]>, each date ASC
// targetWaistCm: number | null; targetSteps: number (10000 when unset or invalid)

// src/lib/units.ts (extend; keep existing weight exports working for WeightCard/GoalForm)
unitOf(type, units)          // 'kg'|'lb' · 'cm'|'in' · 'steps'
unitSpoken(type, units)      // 'kilograms'|'pounds' · 'centimetres'|'inches' · 'steps'
valueBounds(type, units)     // { min, max } in display units
parseValue(type, text, units)        // {kind:'empty'|'nan'|'range'} | {kind:'ok', value /* metric */}
resolveEditedValue(type, text, original, units) // untouched edit keeps stored value (no lb/in drift)
formatValue(type, value, units)      // "82.4" · "91.0" · "6,240"
inputText(type, value, units)        // edit prefill: "82.4" · "91.0" · "6240"
spokenValue(type, value, units)      // "82.4 kilograms" · "91.0 centimetres" · "6,240 steps"

// src/lib/saveOutcome.ts: input gains `type`, `kg` becomes `value`
// src/db/settings.ts
getTargets(db): Promise<{ targetWaistCm: number | null; targetSteps: number }>
saveTargetSteps(db, n)   // whole 1–100,000, else RangeError
saveTargetWaist(db, cm)  // 30–250, else RangeError
clearTargetWaist(db)
DEFAULT_TARGET_STEPS = 10000

// LogForm / LogSheet props
type: MetricType                // new: initial type; edit: fixed type
editDate?: string               // edit mode: the entry's date (any day, not just today)
entries: Record<MetricType, Measurement[]>
onSaved(outcome, row: { type, date, value })
onDeleted(row: Measurement)     // unchanged
```

Parsing rules: weight and waist accept `,` or `.`, round to 1 decimal, range-check after rounding (as `parseWeight` does now). Steps accept digits only; anything else is `nan`.

## Copy

| Where | Weight | Waist | Steps |
|---|---|---|---|
| Tabs | Weight | Waist | Steps |
| Title edit | Edit weight | Edit waist | Edit steps |
| Helper empty | Weight in kg | Waist in cm | Steps for the day |
| Helper last | Last: 82.6 kg, yesterday | Last: 91.0 cm, Mon 23 Nov | Last: 6,240 steps, yesterday |
| Range error | Enter a weight between 20 and 400 kg. | Enter a waist between 30 and 250 cm. | Enter steps between 0 and 100,000. |
| NaN error | Enter a number, like 82.4. | Enter a number, like 91.5. | Enter a whole number, like 8000. |
| Conflict | You already logged 82.6 kg for this day. Saving replaces it. | …91.0 cm… | …6,240 steps… |
| Snackbar | Weight saved: 82.4 kg for yesterday | Waist saved: 91.0 cm for yesterday | Steps saved: 6,240 for yesterday |
| Delete body | Weight 82.4 kg for Mon 30 Nov will be removed. This can't be undone. | Waist … | Steps 6,240 for … |
| Delete a11y | Delete this weight entry | Delete this waist entry | Delete this steps entry |

Imperial uses lb/in with the converted bounds. "updated" replaces "saved" exactly as now.

## Work, by role (in worktree `C:\_work\Tracker-core`, branch `feat/core-metrics` from `main`)

0. **Setup** (me): `git worktree add ../Tracker-core -b feat/core-metrics main`, `npm ci` there. Save this design as `docs/superpowers/specs/2026-12-03-core-metrics-design.md`.

1. **backend-implementer** (parallel with 2), test-first:
   - `src/lib/units.ts`: generic per-metric functions above, waist constants. Existing `parseWeight`/`formatKg`/etc. keep working; they may delegate.
   - `src/lib/saveOutcome.ts`: per-type copy.
   - `src/db/settings.ts`: `getTargets`, `saveTargetSteps`, `saveTargetWaist`, `clearTargetWaist`.
   - `src/db/measurements.ts`: `listAllMeasurements(db)`, one query ordered by date.
   - `src/hooks/useTrackerData.tsx`: rename of `useWeightData.tsx`, with the same latest-request-wins and splash behaviour; loads all entries split by type, plus goal and targets. Delete the old file.
   - Tests: `units.test.ts`, `saveOutcome.test.ts`, `settings.test.ts`, `measurements.test.ts` (extend existing files).

2. **frontend-implementer** (parallel with 1, codes against the contract):
   - `src/components/RangeTabs.tsx` per DESIGN.md §5.7 (generic items, tablist/tab roles, sliding thumb `spring-spatial-fast`, reduced motion instant). Test: select + selected state.
   - `src/components/NumericInput.tsx`: add a `keyboardType` prop (steps `number-pad`), maxLength 6 for steps.
   - `src/features/log/LogForm.tsx` + `LogSheet.tsx`: `type` state (switch only in new mode), clear value on switch, `editDate` (find `entries[type]` by that date; initial chip = Today / Yesterday / Other with that date), per-type parse/format/copy/conflict, title from mode + type.
   - `src/app/(tabs)/index.tsx`, `settings.tsx`, `_layout.tsx`: use `useTrackerData` / `entries.weight`. Dashboard `+` opens the new sheet with Weight selected (label "Log entry"). The log-card change and motion only count when `type === 'weight'`.
   - Tests: `LogForm.test.tsx` covering the switch clearing the value, steps rejecting a decimal, waist range error in cm and in, edit of a past-day waist entry (date chip preselected), move of a past entry, conflict per type.
   - Brief says: no phone, emulator or adb. End the report with a "Check by hand" list.

3. **Glue** (me): run the full `npm test`, `npx tsc --noEmit`, `npx expo lint`; fix what breaks.
4. **code-reviewer** on the whole diff vs this spec, then **security-auditer**. Send findings to the owning implementer.
5. **Docs**: update `CLAUDE.md` (current state, `useTrackerData`, `RangeTabs`, LogForm props), `design/pages/log-sheet.md` (type control rendered, per-type copy), then run `graphify update .` and the graphify skill `. --update` for the docs.
6. **Hand check by user**: `npx expo start` from `C:\_work\Tracker-core` on the installed dev build. No commit or push unless asked.

## Verification

- `npm test`, `npx tsc --noEmit`, `npx expo lint` all green in the worktree.
- By hand on the phone:
  - Log each type for today and for a past date.
  - Switch type mid-entry: the value clears and the date stays.
  - Steps keypad has no decimal.
  - Out-of-range errors appear per type, in kg/cm and in lb/in.
  - The conflict notice appears per type.
  - Edit today's weight from the log card.
  - Delete + Undo still work.
  - Dashboard weight motion is unchanged, and a waist/steps save does not animate the log card.
  - Light and dark themes for the range tabs.
