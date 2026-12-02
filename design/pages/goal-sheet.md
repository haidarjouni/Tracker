# Goal sheet

New in **Phase 1: Log weight** (brief: `docs/superpowers/specs/2026-12-01-log-weight-design.md`). Settings reuses this sheet later.

> **Phase 2 (Settings):** this sheet also opens from the Settings Goal row, where no weight may be logged yet. Changes: the no-weight copy, imperial copy (`design/pages/settings.md` §9 and §11.2), the overlay host covering the navigation bar (DESIGN.md §5.11), and the stacked `fill` layout at large font scale (DESIGN.md §5.18, which supersedes §7 "never two rows of items"). Focus returns to the control that opened it (goal meta, "Set a goal", or the Settings Goal row).

## 1. Summary

- **Job:** set, change or clear the weight goal: a direction (lose / gain / maintain) and a target weight. The goal drives the weight card's goal meta, `To target`, and the goal-direction colouring of the stats.
- **Audience:** the owner, rarely (first week, then when a goal changes). Calm, unhurried, often right after logging.
- **Mode:** Operate.
- **Primary action:** Save (amber `filled`, full width).
- **Design source:** `design/DESIGN.md`. Sheet = Bottom sheet §5.11 (the same component and motion as the log sheet).
- **Platform:** Android, portrait, light + dark.
- **Entry points:** the weight card's goal meta ("Goal: lose to 78.0 kg", edit) and the "Set a goal" link in the `To target` stat (new). Both live inside the weight card, which exists only after the first weight entry, so a 7-day average always exists when this sheet opens.
- **Writes:** settings `goal_direction` and `target_weight_kg`, both or neither.

## 2. Direction

The log sheet's twin: same sheet, same big number on the logo's underline, same single amber Save. The one new element is the direction picker, a three-way choice group whose selection slides and squares its corners like the date chips, so the two sheets feel like one tool. The helper line does the thinking for the user: it turns direction + target into the sentence the dashboard will show ("4.6 kg to go from your 7-day average of 82.6 kg."), which catches a wrong direction before it is saved.

## 3. Layout

```
┌─────────────────────────────────────────┐
│                 ────                    │  drag handle
│ Set a goal                         [✕]  │  title-lg + close (48 row)
│                                         │  space-6
│ Direction                               │  body-sm text-secondary
│ [   Lose    ][   Gain    ][ Maintain  ] │  choice group (fill), 40 visual / 48 touch
│                                         │  space-6
│ Target weight                           │  body-sm text-secondary
│              78.0  kg                   │  display-lg + unit
│           ──────────────                │  underline 160 wide
│ 4.6 kg to go from your 7-day average    │  helper (body-sm, centered,
│            of 82.6 kg.                  │  up to 2 lines)
│                                         │  space-6
│ [               Save                 ]  │  filled, full width
│               Clear goal                │  text button (only when a goal exists)
├────────────── keyboard ─────────────────┤
```

- Sheet padding as the log sheet: `space-6` sides, 16 top, 24 bottom; the bottom edge sits on the keyboard.
- Vertical rhythm: handle → 16 → title row (48) → `space-6` → "Direction" (20) → `space-2` → choice group (48 touch) → `space-6` → "Target weight" (20) → `space-2` → input block (64 + 8 + 2) → `space-2` → helper (20–40) → `space-6` → Save (48) → `space-2` → Clear goal (48, edit only).
- Field labels are left-aligned (form reading order); the number and its helper are centered, as in the log sheet.
- Small phone + keyboard + large font: the body scrolls; title row and Save stay pinned.

## 4. Components

| Element | Component | Content / props |
|---|---|---|
| Sheet | Bottom sheet §5.11 | Auto-height, drag handle, scrim, rides on the keyboard |
| Title | `title-lg` | "Set a goal" (no goal yet) / "Edit goal" (goal exists) |
| Close | Icon button §5.2 | `x`, label "Close" |
| Field labels | `body-sm`, `text-secondary` | "Direction", "Target weight". Plain labels, not eyebrows: they name the control directly under them |
| Direction picker | Choice group §5.18, variant `fill` | Lose / Gain / Maintain, equal widths. Group label "Direction". New: nothing selected. Edit: the saved direction |
| Target input | Numeric input §5.9 | Unit "kg" (through the units helper). Keyboard `decimal-pad`, `,` and `.`. New: empty, placeholder "0.0", focused on open. Edit: prefilled, not focused on open (the keyboard opens when the value is tapped) |
| Helper line | `body-sm`, centered, max 2 lines | Live preview or error (§9) |
| Save | Button `filled` §5.1, full width | Disabled until a direction is selected **and** the target parses |
| Clear goal | Button `text` §5.1 | Only when a goal exists. Removes both settings and closes. Neutral `text`, not `text-danger`: a goal is a setting, not logged data, and is retyped in seconds |

No new components: the direction picker is the Choice group added to DESIGN.md §5.18 for this phase.

## 5. Typography

| Element | Token | Colour |
|---|---|---|
| Title | `title-lg` | `text` |
| Field labels | `body-sm` | `text-secondary` |
| Direction labels | `label` | `text-secondary`; selected `on-accent-container` |
| Value | `display-lg` tnum | `text`; placeholder `text-secondary` |
| Unit | `title` 600 | `text-secondary` |
| Helper | `body-sm` | `text-secondary`; error `danger` |
| Buttons | `label` | per component |

Every text uses `font-sans` (Manrope) explicitly. Numbers in the helper use tabular figures.

## 6. Spacing and color

- Sheet `surface-raised`, scrim `scrim`, light theme adds `elevation-2`.
- The only amber fill is Save. The selected direction uses `accent-container` + 1 dp `on-accent-container` border (selection colour). Direction is never coloured by meaning (no green for "lose"): green means "toward the goal" on the dashboard only.
- Underline `outline` / `focus` / `danger` as the log sheet. Error colour only for the helper, its icon and the underline.

## 7. Responsive behavior

- Compact: full-width sheet. Medium/expanded (≥ 600 dp): max width 640, centered.
- 360 dp wide: each direction item is ~100 dp; "Maintain" (`label` 14 sp) fits with 16 dp padding up to font scale 1.3. Above 1.3 the group stays one row and the item height grows to fit a wrapped label (never truncate, never two rows of items).
- Font scale ≥ 1.3: value capped at 1.3×; helper may take 3 lines.
- IME: the sheet rides on the keyboard. Hardware keyboard: Enter saves when Save is enabled.

## 8. Interactions and motion

| Element | Default | Pressed | Focus-visible | Disabled | Selected |
|---|---|---|---|---|---|
| Direction item | 1 dp `outline`, `radius-full`, `text-secondary` | ripple + outline morphs to `radius-xs` + `press-scale` | ring | n/a | indicator `accent-container` + 1 dp `on-accent-container` border, `radius-xs`, label `on-accent-container` |
| Target input | underline `outline` → `focus` | — | underline `focus` + caret | n/a | — |
| Save | `accent` / `on-accent` | ripple + morph to `radius-xs` + `press-scale-wide` | ring | `surface-sunken` / `text-disabled`, no feedback | — |
| Clear goal | `text` label | ripple (bounded `radius-xs`) | ring | n/a | — |
| Close | `text` icon | ripple + `press-scale` | ring | n/a | — |

Behavior:
- Both fields are required. Save stays disabled until a direction is selected and the target parses as a number, so a half-set goal never exists.
- Validation (20–400 kg) runs on Save, then live after the first failed attempt. Out of range → error helper, underline `danger`, Save stays enabled; focus moves to the input.
- Tapping a direction never dismisses the keyboard.
- A target already reached is allowed (e.g. lose to 90 kg at an 82.6 kg average). The helper says so; Save is not blocked.
- Save: write both settings in one transaction, close the sheet; the weight card updates behind it (Dashboard Phase 1 slice, goal choreography). No snackbar: the change is visible.
- Save in edit mode with nothing changed: closes the sheet, no write, no dashboard motion.
- Clear goal: removes both settings at once and closes the sheet. No confirm dialog. The Dashboard shows the snackbar "Goal cleared" with **Undo** (DESIGN.md §5.13), which restores the previous direction and target exactly (both settings, one transaction).
- Back: with the keyboard up, the first Back hides it; with the keyboard hidden, Back is predictive (the sheet shrinks with the gesture, closes on release, settles back on cancel; DESIGN.md §5.11).
- Dismiss with unsaved changes: discards silently, as the log sheet.

### Motion

Same sheet motion as the log sheet (rows 1–7 there apply unchanged). Rows specific to this sheet:

| # | Element | Trigger | Property | Token | Delay | Reduced motion |
|---|---|---|---|---|---|---|
| 1 | Sheet + scrim | Open | translateY (clamped); scrim derived | `spring-spatial-slow` | 0 | `dur-quick` fade |
| 2 | Keyboard | Open, new mode only | system IME; sheet bottom follows frame by frame | system | 0 | system |
| 3 | Sheet + scrim | Close (Close, scrim, Back, Save, Clear goal) | translateY (clamped); keyboard dismissed same frame | `spring-spatial-default` | 0 (Save / Clear: when the write resolves) | `dur-quick` fade |
| 4 | Sheet | Drag / release | as log sheet rows 4–7 | as log sheet | — | as log sheet |
| 5 | Direction item | Press in / release | outline radius `radius-full` ↔ `radius-xs`; scale ↔ `press-scale` | `spring-effects-default`; `spring-spatial-fast` | 0 | none (ripple only) |
| 6 | Direction indicator | First selection | opacity 0 → 1 at the item, no slide | `spring-effects-default` | 0 | instant |
| 7 | Direction indicator | Selection change | translateX to the new item (equal widths, so no width change) | `spring-spatial-fast` | 0 | instant jump |
| 8 | Direction labels and outlines | Selection change | colour swap; new outline fades out, old fades in | `spring-effects-default` (out `spring-effects-fast`) | 0 | instant |
| 9 | Helper line | Preview text changes (direction or target changed) | text crossfade; height if line count changes | out `spring-effects-fast`, in `spring-effects-default`; height `spring-spatial-default` | 0; while typing, the preview updates after 300 ms without a keystroke, so it never flickers per character | instant |
| 10 | Helper line | Error set / cleared | text crossfade + colour + `alert-circle` | as row 9 | 0 | instant |
| 11 | Underline | Focus / invalid | colour | `spring-effects-default` | 0 | instant |
| 12 | Save | Disabled ↔ enabled | fill + label colour | `spring-effects-default` | 0 | instant |
| 13 | Save | Press | morph to `radius-xs`; scale `press-scale-wide` | `spring-effects-default`; `spring-spatial-fast` | 0 | none |
| 14 | Clear goal, Close | Press | ripple; Close icon `press-scale` | `spring-spatial-fast` | 0 | ripple only |
| 15 | Sheet | Predictive back (keyboard hidden): in progress / cancelled / committed | as log sheet rows 22–24 | gesture-driven / `spring-spatial-default` | — | no scale; commit `dur-quick` fade |
| 16 | Status / navigation bars | Sheet open | scrim covers the bars; icon style unchanged (no dialog in this sheet) | system | — | — |

## 9. States

| State | What shows |
|---|---|
| New (no goal) | Title "Set a goal". No direction selected. Target empty, placeholder "0.0", input focused, keyboard up. Helper "Your 7-day average is 82.6 kg." Save disabled. No Clear goal |
| Direction only | Helper unchanged. Save disabled |
| Target only (valid) | Helper "Choose lose, gain or maintain." Save disabled |
| Both set, lose, target below average | Helper "4.6 kg to go from your 7-day average of 82.6 kg." Save enabled |
| Both set, gain, target above average | Helper "2.4 kg to go from your 7-day average of 82.6 kg." |
| Both set, maintain | Helper "Within 1.0 kg of 80.0 kg counts as on target." |
| Target already reached (lose: target ≥ average; gain: target ≤ average; maintain: within 1.0 kg) | Helper "Your 7-day average of 82.6 kg already meets this goal." (maintain: "Your 7-day average of 82.6 kg is already on target.") Save enabled |
| Edit (goal exists) | Title "Edit goal". Saved direction selected, target prefilled, input not focused, no keyboard. Helper = live preview for the saved values. Clear goal visible |
| Out of range | Helper (error): "Enter a target between 20 and 400 kg." |
| Not a number | "Enter a number, like 78.0." |
| Saving | Local write (< 50 ms typical). Spinner on Save only if > 200 ms |
| Save failed | Sheet stays open, values kept, helper (error): "Couldn't save your goal. Try again." |
| Clear failed | Sheet stays open, helper (error): "Couldn't clear your goal. Try again." |

The "reached" rules are the dashboard's (dashboard.md §8 goal-direction colouring) so the sheet and the card always agree. The preview compares in stored kg.

Overflow: target at most 5 characters ("400.0"). Preview sentence longest case at 360 dp, 1.0×: two lines; at 2.0×: up to four lines, the body scrolls if needed.

## 10. Accessibility

- Modal sheet: focus moves to the title on open; content behind is hidden. Back closes (after the keyboard); the predictive scale is visual only.
- Focus order: title → Close → Direction group → target input → helper (as the input's hint) → Save → Clear goal.
- Direction: radio group "Direction", radios "Lose weight", "Gain weight", "Maintain weight" with checked state.
- Target input: label "Target weight in kilograms"; the helper is its hint; errors announced assertively ("Error: enter a target between 20 and 400 kilograms").
- Preview helper changes are not announced on every change (they are read with the input's hint), to avoid chatter while typing.
- Save disabled state exposed with the reason as hint: "Choose a direction and enter a target weight." Clear goal labelled "Clear goal".
- After Save, announce politely: "Goal saved: lose to 78.0 kilograms." After Clear goal the snackbar's live region reads "Goal cleared. Undo available."; after Undo: "Goal restored." Focus returns to the weight card's goal meta (or, after Clear, to the "Set a goal" link; after Undo it stays where it is).
- Touch targets ≥ 48 dp. Contrast: all text ≥ 4.5:1; selected item border ≥ 3:1 in both themes.
- Reduced motion per the motion table.

## 11. UX copy

| Where | Copy |
|---|---|
| Title | Set a goal · Edit goal |
| Field labels | Direction · Target weight |
| Direction | Lose · Gain · Maintain |
| Unit | kg |
| Helper (context) | Your 7-day average is 82.6 kg. · Choose lose, gain or maintain. |
| Helper (preview) | 4.6 kg to go from your 7-day average of 82.6 kg. · Within 1.0 kg of 80.0 kg counts as on target. · Your 7-day average of 82.6 kg already meets this goal. · Your 7-day average of 82.6 kg is already on target. |
| Errors | Enter a target between 20 and 400 kg. · Enter a number, like 78.0. · Couldn't save your goal. Try again. · Couldn't clear your goal. Try again. |
| Buttons | Save · Clear goal |
| Snackbar (on the Dashboard) | Goal cleared [Undo] · Couldn't undo. Your goal is still cleared. |
| Announcements | Goal saved: lose to 78.0 kilograms. · Goal saved: maintain 80.0 kilograms. · Goal restored. |

## 13. Assumptions and open decisions

- Decided (brief): direction and target both required; Save disabled until both set; Clear goal removes both; a reached target is allowed; kg only; validated 20–400 kg.
- Decided (user, 2026-12-01): Clear goal is instant, no confirm dialog; protection is the "Goal cleared" snackbar with Undo (10 s, DESIGN.md §5.13).
- ASSUMPTION: the live preview helper (distance to go / already met) is part of this sheet. It adds no stat or action; it repeats the dashboard's `To target` logic so a wrong direction is caught before saving.
- ASSUMPTION: edit mode does not focus the input on open (most edits change one thing; the keyboard would cover nothing but adds a motion).
- ASSUMPTION: the preview waits 300 ms after the last keystroke before updating.
- Builder must not decide alone: adding a goal date, a start weight or a progress percentage (the data model stores none).
