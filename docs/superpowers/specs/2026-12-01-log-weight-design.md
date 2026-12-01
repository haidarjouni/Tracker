# Phase 1: Log weight (design)

Parent spec: `2026-11-30-tracker-v1-design.md`. Builds on `2026-12-01-foundations-design.md`.
Existing screen specs this phase revises: `design/pages/log-sheet.md`, `design/pages/dashboard.md`, `design/DESIGN.md` §4 (motion) and §5 (components).

## Intent

First real feature slice: log today's (or a past day's) body weight and see the weight stats on the dashboard. No chart yet.

The owner opens the app every morning beside the scale. The app must feel calm, smooth and pleasant enough that logging becomes a ritual the owner wants to repeat: Material 3 Expressive motion, standard (no-bounce) springs, nothing over the top. Motion is a first-class requirement of this phase, not polish for later.

## Goals

- Log, edit and delete a weight entry for today or any past day, from a custom bottom sheet.
- Dashboard shows the log card and the weight card with four stats, coloured by goal direction.
- Set a goal (direction + target weight) from the dashboard through a small goal sheet.
- Motion everywhere listed under "Motion" below, with reduced-motion fallbacks.

## Non-goals (this phase)

- Waist and steps logging (the sheet's type switcher is not shown; the sheet is built so waist/steps plug in later).
- Weight chart, range tabs, readout row, now-dot (chart phase).
- Bottom navigation bar, History screen, Settings screen.
- Unit switching UI (kg only on screen; display goes through a units helper so lb drops in later).
- Target waist in the goal sheet, step target.
- Haptics (user decision: none).

## Anti-goals (failure even if it works)

- Bouncy, playful or "look at me" motion. Any visible overshoot anywhere.
- Motion that delays reading: the dashboard numbers must be readable within ~300 ms of the splash ending.
- Animation that stutters on device (anything on the JS thread during a save).
- A slower daily path: from app open to saved weight must stay at three taps (Log weight, type value, Save).

## Decisions made with the user (2026-12-01)

| Topic | Decision |
|---|---|
| Motion reference | Google Material 3 Expressive. |
| Adoption scope | M3 Expressive motion + pressed/selected shape morphs (e.g. Save button pill morphs toward a rounded rectangle on press, chips morph on select). Brand colours, Manrope, layout and type scale from DESIGN.md stay. |
| Springiness | M3 Expressive **standard** motion scheme everywhere. No bounce anywhere, including the save "landing" (replaces DESIGN.md `spring-land` overshoot). |
| Moments that move | Press feedback on buttons and tappable cards; odometer number roll after save; gentle card entrance on open; custom sheet with spring open/close and inner motion (chip selection slides, conflict notice and errors ease in). Plus calm transitions generally (sheet ↔ dashboard, log card state change). |
| Number change | Odometer: only digits that changed slide vertically to the new digit; unchanged digits stay still. Applies to today's weight and the weight stats after a save, edit or delete. Never on app open. |
| Entrance | Cards fade in + rise a few dp, lightly staggered, on **cold start only** (after splash). Not on resume from background, not after closing a sheet. Total under ~300 ms. |
| Haptics | None. |
| Sheet scope | Weight only. Type switcher hidden. |
| Edit / delete | Included: edit icon on the logged state, edit mode in the sheet, Delete entry with confirm dialog. Backdating via Yesterday / Other date. |
| Goal | New small goal sheet now: direction (lose / gain / maintain) + target weight. Opened from "Set a goal" and the weight card's goal meta. Settings reuses it later. |
| Navigation | Top app bar (logo + `+`) only. No bottom navigation bar. |
| Chart space | Weight card = header + 2×2 stats only. No placeholder. Chart slides in later. |
| Snackbar | Only for saves whose effect is not visible: backdated saves, edits of past days, deletes. No snackbar when today's weight visibly changes. |
| First run | Weight card hidden until the first weight entry; only the log card ("Log your first weight") shows. After the first save the weight card enters with the same calm entrance motion. |
| Past days | Edit and delete only for today's entry this phase (edit icon on the log card). Past days can be overwritten by backdating; full past-entry edit/delete arrives with History. |

## Approaches (sheet engine)

- **Own sheet on Reanimated + Gesture Handler (picked by the user):** full control of the M3 spring open/close, 1:1 drag, shape morphs and keyboard behaviour; both libraries already installed and run on the UI thread; one motion system shared with the dashboard. Cost: ~150 lines owned (drag-to-close, scrim, IME inset, Back, TalkBack focus).
- `@gorhom/bottom-sheet`: less code, but a new dependency whose support for Reanimated 4.7 / RN 0.88 / SDK 58 is unverified.
- Native `@expo/ui` `BottomSheet` (what `log-sheet.md` currently specifies): platform motion only, open/close feel cannot be tuned. Rejected because motion is the point of this phase.

The same sheet component hosts the log sheet and the goal sheet.

## Scope of screens

### Log sheet (revise `design/pages/log-sheet.md`)

- Weight only; title "Log weight" (new) / "Edit weight" (edit). Type switcher not rendered.
- Keeps: numeric input on underline, placeholder = last value, helper line, date chips (Today / Yesterday / Other date with `@expo/ui` `DateTimePicker`, `maximumDate` today), conflict notice, Save, Delete entry (edit mode), delete confirm dialog, validation and copy from the existing spec.
- Changes: own Reanimated sheet; M3 standard springs for open/close and drag release; shape morph on Save press and chip selection; chip selection indicator slides; notice and error helper ease in (height + opacity); dismiss with unsaved input discards silently.

### Dashboard (revise `design/pages/dashboard.md`, slice)

- Top app bar: logo + `+` (opens log sheet, weight, today). Fill change on scroll per existing spec.
- Log card: state A (not logged today: title, "Last: …" sub-line, filled "Log weight") and state B (today's value in `display` + edit icon). First-run copy per existing spec. A→B transition is a calm crossfade + height change with the odometer on the value.
- Weight card: title "Weight", goal meta ("Goal: lose to 78.0 kg"; tappable, opens goal sheet), 2×2 stats per existing spec (7-day average lead, To target, vs last week, 4-week rate) with goal-direction colouring, empty states ("—" + sub-labels "Needs last week's data", "Needs 4 weeks of data", "Set a goal" link that opens the goal sheet).
- Not in this phase: waist prompt, steps cards, waist card, chart block, bottom nav.

### Goal sheet (new spec `design/pages/goal-sheet.md`)

- Direction: three-way single select (Lose / Gain / Maintain).
- Target weight: same numeric input on underline as the log sheet, kg, validated 20–400.
- Save (filled amber), optional "Clear goal" when a goal exists. Writes `goal_direction` and `target_weight_kg` settings.
- Same sheet component and motion as the log sheet.
- My call: direction and target are both required; Save stays disabled until both are set, so a half-set goal never exists. "Clear goal" removes both settings. A target already reached (e.g. lose to 90 kg at an 82 kg average) is allowed and shows "Reached".

## Motion (designer specifies exact values)

- Rewrite DESIGN.md §4 tokens around M3 Expressive **standard** springs (spatial fast/default/slow and effects springs). Exact damping ratios and stiffnesses must be taken from Google's current M3 motion spec and mapped to Reanimated 4 `withSpring` config (`dampingRatio`, `stiffness` or `duration`), verified, not from memory.
- Each moving element gets: trigger, property, spring/duration token, delay, reduced-motion fallback.
- Keep from the existing specs: no stat count-up on open, no stagger beyond the cold-start entrance, scrub/finger-tracking stays 1:1.
- Reduced motion (Android "Remove animations"): every spatial motion becomes a short opacity fade or an instant cut; odometer becomes an instant swap.

## Constraints

- Expo SDK 58, RN 0.88, React 19, React Compiler on (no manual memo), NativeWind 4.2.7, Reanimated 4.7.1, Gesture Handler 3.3. No new dependencies unless the user approves.
- Tokens only from `src/theme/tokens.ts`; every `Text` needs `font-sans`.
- DB: existing `upsertMeasurement`, `listMeasurements`, `deleteMeasurement`, `getSetting`, `setSetting`. Stats are pure, unit-tested functions in `src/lib/stats.ts` (windows per parent spec "Trend math").
- Android only, portrait, light + dark.
- Accessibility per existing specs (TalkBack labels, 48 dp targets, live regions, font scale).

## Order of work

1. `ui-ux-designer` revises `log-sheet.md`, `dashboard.md` (phase slice section), DESIGN.md §4/§5, and writes `goal-sheet.md`, from this doc. User approves.
2. Implementation plan (superpowers writing-plans).
3. Backend: `src/lib/stats.ts`, `src/lib/dates.ts`, `src/lib/units.ts` test-first; any DB helpers needed (e.g. entry by date).
4. Frontend: sheet component, log sheet, goal sheet, dashboard log card + weight card, motion.
5. Review, then verify on the emulator by hand.

## Builder calls (from the review)

- The sheet is an in-tree overlay on the dashboard, not an expo-router route (keeps open/close motion fully in Reanimated).
- "Today" is recomputed when the app returns to the foreground, so the log card rolls over at midnight.
- Edit mode only reaches today's entry this phase; changing its date in edit mode moves it (delete + upsert in one transaction).

## Left to the designer

Exact spring values, delays and stagger, the shape-morph targets, odometer digit timing, entrance offsets, press-scale amounts, goal sheet layout and copy, any assumption the existing specs mark ASSUMPTION that this phase touches.
