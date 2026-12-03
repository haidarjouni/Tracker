# Log sheet

> **Core metrics (2026-12-03, `docs/superpowers/specs/2026-12-03-core-metrics-design.md`):** the type control is now rendered. New mode: title "Log entry", `RangeTabs` (§5.7) Weight / Waist / Steps between the title row and the input (space-3 above, space-6 below); switching clears the value and keeps the date. Edit mode: no tabs, title "Edit weight" / "Edit waist" / "Edit steps", opens any day (`editDate`) with that day's date chip selected. Waist: cm / in, 1 decimal, 30-250 cm (11.9-98.4 in), `decimal-pad`. Steps: whole 0-100,000, `number-pad`, max 6 digits, shown as "6,240", input label "Step count". Per-type copy (helpers, errors, conflict, snackbars, delete dialog) is the Copy table in that spec; imperial waist empty helper reads "Waist in inches". Weight copy below is unchanged.

> **Phase 2 (Settings):** every kg string follows Settings → Units. The imperial copy (unit, helpers, errors 44.1–881.8 lb, conflict, delete dialog, labels) is in `design/pages/settings.md` §11.2. The sheet and its dialog cover the navigation bar (DESIGN.md §5.11).

Revised 2026-12-01 for **Phase 1: Log weight** (brief: `docs/superpowers/specs/2026-12-01-log-weight-design.md`). This phase renders the weight-only sheet. The component stays built for three types: waist and steps plug in later by adding the type control back (see §3, "Later phases"), with no change to anything below it.

## 1. Summary

- **Job:** record or correct today's (or a past day's) body weight in as few taps as possible.
- **Audience:** the owner, every morning beside the scale, one hand, often low light. The keyboard is open for the whole visit.
- **Mode:** Operate.
- **Primary action:** Save (amber `filled`, full width).
- **Design source:** `design/DESIGN.md`. Sheet = Bottom sheet §5.11 (own Reanimated + Gesture Handler component, in-tree overlay on the Dashboard, not a route).
- **Platform:** Android, portrait, light + dark.
- **Entry points (Phase 1):** Dashboard top app bar `+` (new, today), log card "Log weight" (new, today), log card edit icon (edit mode, today's entry). History entry points arrive with History.
- **Daily path:** Log weight → type value → Save. Three taps; nothing in this spec adds a step.

## 2. Direction

One big number on an underline: the input is drawn the way the logo is drawn, a single round-capped 2 dp stroke under the value, nothing boxed. Everything else is quiet: the date as chips, one amber Save. Motion is what makes it feel like a ritual rather than a form: the sheet rises with the keyboard as one movement, the Save button answers the thumb by squaring its corners, and the sheet sinks away so the dashboard can show the result. Nothing bounces.

## 3. Layout

```
┌─────────────────────────────────────────┐
│                 ────                    │  drag handle (16 from top, 48 drag zone)
│ Log weight                         [✕]  │  title-lg + close icon button (48 row)
│                                         │  space-6
│              82.4  kg                   │  display-lg + unit
│           ──────────────                │  underline 160 wide
│      Last: 82.6 kg, yesterday           │  helper / error line (body-sm)
│                                         │  space-6
│ [Today] [Yesterday] [▣ Other date]      │  choice group (hug)
│ ┌ ⓘ You already logged 82.6 kg for   ┐  │  inline notice (only on conflict)
│ │   this day. Saving replaces it.    │  │
│ └────────────────────────────────────┘  │
│ [               Save                 ]  │  filled, full width
│            Delete entry                 │  text-danger (edit mode only)
├────────────── keyboard ─────────────────┤
```

- Sheet padding `space-6` (24) sides, 16 top (above handle), 24 bottom; the sheet's bottom edge always sits on the keyboard.
- Vertical rhythm: handle → 16 → title row (48) → `space-6` → input block (64 value + 8 + 2 underline) → `space-2` → helper (20) → `space-6` → date chips (48 touch) → `space-3` → notice (if any) → `space-6` → Save (48) → `space-2` → Delete entry (48, edit only).
- Height is content-driven. On a 360 × 640 viewport with the keyboard open and large font the content can exceed the space: the body scrolls; title row and Save stay pinned (Delete entry scrolls with the body).
- **Later phases (not rendered now):** the type control (Range tabs §5.7, three segments Weight / Waist / Steps) slots in between the title row and the input block with `space-3` above and `space-6` below, and the title becomes "Log entry". Keep the layout so that inserting it changes nothing else.

## 4. Components

| Element | Component | Content / props |
|---|---|---|
| Sheet | Bottom sheet §5.11 | Auto-height, drag handle, scrim, rides on the keyboard |
| Title | `title-lg` | "Log weight" (new) / "Edit weight" (edit) |
| Close | Icon button §5.2 | `x`, label "Close" |
| Numeric input | Numeric input §5.9 | Unit "kg" (through the units helper; lb later). Keyboard `decimal-pad` (accept `,` and `.`). Focused on open. Placeholder: last logged weight (new mode); prefilled value, caret at end (edit mode) |
| Helper line | `body-sm` | Context or error (§9) |
| Date chips | Date chips §5.10 = Choice group §5.18 `hug` | Today / Yesterday / Other date. Group label "Date". Default: Today |
| Conflict notice | Inline notice §5.17 | Leading `alert-circle` 20 in `text-secondary`. Shown when the chosen date already has a weight entry (in edit mode: other than the entry being edited) |
| Save | Button `filled` §5.1, full width | Disabled until the value parses. Loading state while writing |
| Delete entry | Button `text-danger` §5.1 | Edit mode only. Opens the confirm dialog |
| Delete confirm | Dialog §5.12 | Copy in §11 |

No new components. The odometer and snackbar it triggers live on the Dashboard.

## 5. Typography

| Element | Token | Colour |
|---|---|---|
| Title | `title-lg` | `text` |
| Value | `display-lg` tnum | `text`; placeholder `text-secondary` |
| Unit | `title` 600 | `text-secondary` |
| Helper | `body-sm` | `text-secondary`; error `danger` |
| Chips, buttons | `label` | per component |
| Notice | `body-sm` | `text` |

Every text uses `font-sans` (Manrope) explicitly.

## 6. Spacing and color

- Sheet `surface-raised`, scrim `scrim`, light theme adds `elevation-2`.
- Underline: `outline` at rest, `focus` while focused (it is focused whenever the keyboard is up), `danger` when invalid.
- The only amber fill is Save. The selected date chip uses `accent-container` with its `on-accent-container` border (selection colour, §5.18).
- Error colour only for the helper text, its icon and the underline.

## 7. Responsive behavior

- Compact: full-width sheet.
- Medium/expanded (≥ 600 dp): sheet max width 640, centered.
- Font scale ≥ 1.3: value stays at `display-lg` capped 1.3×; date chips wrap to two rows (the indicator then crossfades between rows instead of sliding, §5.18).
- IME: sheet rides on the keyboard, never covered. Edge-to-edge insets applied.
- Hardware keyboard: Enter submits when Save is enabled.

## 8. Interactions and motion

| Element | Default | Pressed | Focus-visible | Disabled | Selected |
|---|---|---|---|---|---|
| Numeric input | underline `outline` → `focus` | — | underline `focus` + caret `focus` colour | n/a | — |
| Date chip | border `outline`, text `text-secondary`, `radius-full` | ripple + outline morphs to `radius-xs` + `press-scale` | ring | n/a | indicator `accent-container` + 1 dp `on-accent-container` border, `radius-xs`, text `on-accent-container` |
| Save | `accent` / `on-accent`, `radius-full` | ripple + morph to `radius-xs` + `press-scale-wide` | ring | `surface-sunken` / `text-disabled`, no feedback | — |
| Delete entry | `danger` text | ripple (bounded `radius-xs`) | ring | n/a | — |
| Close | `text` icon | ripple + icon `press-scale` | ring | n/a | — |

Behavior:
- Value parsing accepts `,` or `.` as decimal separator; trims spaces; rounds to 1 decimal on save (display precision). The input accepts at most 5 characters for weight (3 digits + separator + 1 decimal).
- Validation runs on Save, then live after the first failed attempt (no scolding mid-typing). Out of range → error helper, underline `danger`, Save stays enabled so the error can be re-shown; focus stays in the input.
- Date: "Other date" opens the Material date picker, `maximumDate` = today. Picking today or yesterday selects that chip instead.
- Conflict: choosing a date that already has a weight entry shows the inline notice (no blocking dialog; re-logging replaces).
- Edit mode: changing the date moves the entry (delete + upsert in one transaction). If the target day already has an entry, the notice warns and saving replaces it.
- Save: write, then close the sheet; the Dashboard shows the result (Dashboard Phase 1 slice, save choreography). No motion "on" Save beyond its press feedback: the confirmation is the dashboard changing behind the sheet.
- Dismiss with unsaved input (drag down, scrim, Back, Close): closes without asking, input discarded (brief decision).
- Delete (edit mode): confirm dialog → on confirm, dialog and sheet close together; the Dashboard runs its delete choreography and shows "Entry deleted" with **Undo** (DESIGN.md §5.13). Undo restores the exact row (same date, same value). The confirm dialog stays: Undo is the safety net after it, not a replacement.
- Back: with the keyboard up, the first Back hides the keyboard. With the keyboard hidden, the Back gesture is predictive: the sheet shrinks with the gesture and closes on release, or settles back if the gesture is cancelled (DESIGN.md §5.11).
- Keyboard taps: tapping a chip or Save never dismisses the keyboard (taps pass through while the keyboard stays up).

### Motion

Every row: trigger, property, token, delay, reduced-motion fallback. Tokens in DESIGN.md §4. Delay is from the trigger.

| # | Element | Trigger | Property | Token | Delay | Reduced motion |
|---|---|---|---|---|---|---|
| 1 | Sheet + scrim | Open | sheet translateY (sheet height → 0), clamped; scrim opacity derived from position | `spring-spatial-slow` | 0 | `dur-quick` opacity fade of sheet + scrim, no slide |
| 2 | Keyboard | Open (input focused on the first frame) | system IME animation; the sheet's bottom edge follows the IME inset frame by frame | system-owned | 0 | system (with "Remove animations" the IME also cuts) |
| 3 | Sheet + scrim | Close: Close, scrim tap, Back, Save success, Delete confirmed | translateY → sheet height, clamped; scrim derived; keyboard dismissed on the same frame | `spring-spatial-default` | 0 (Save: as soon as the write resolves) | `dur-quick` fade |
| 4 | Sheet | Drag down | translateY follows the finger 1:1 | none | — | same (user-driven) |
| 5 | Sheet | Drag up past rest | rubber band, 0.2 × finger, max 16 dp | none | — | same |
| 6 | Sheet | Release: velocity ≥ 0.5 dp/ms down, or ≥ 30% of height and not moving up | close, carrying the release velocity | `spring-spatial-default` | 0 | `dur-quick` fade from current position |
| 7 | Sheet | Release otherwise | return to rest, carrying the release velocity | `spring-spatial-default` | 0 | instant |
| 8 | Save | Press in / release | corner radius `radius-full` ↔ `radius-xs` | `spring-effects-default` | 0 | none (ripple only) |
| 9 | Save | Press in / release | scale 1 ↔ `press-scale-wide` | `spring-spatial-fast` | 0 | none |
| 10 | Save | Enabled ↔ disabled (value becomes parseable or empty) | fill and label colour | `spring-effects-default` | 0 | instant |
| 11 | Save | Write takes > 200 ms | label → spinner crossfade, width locked | out `spring-effects-fast`, in `spring-effects-default` | 200 | instant swap |
| 12 | Date chip | Press in / release | outline radius `radius-full` ↔ `radius-xs`; scale ↔ `press-scale` | `spring-effects-default`; `spring-spatial-fast` | 0 | none |
| 13 | Date indicator | Selection change | translateX + width to the new chip | `spring-spatial-fast` | 0 | instant jump |
| 14 | Date chips | Selection change | label colours; outline of new chip fades out, old fades in | `spring-effects-default` (out: `spring-effects-fast`) | 0 | instant |
| 15 | Other date chip | Date picked | label → date (`Tue 24 Nov`); chip width + indicator width | `spring-spatial-fast` | after the picker closes | instant |
| 16 | Conflict notice | Appears | height 0 → content (sheet top edge rises); opacity 0 → 1 | `spring-spatial-default`; `spring-effects-default` | 0 | instant |
| 17 | Conflict notice | Disappears | opacity → 0; height → 0 | `spring-effects-fast`; `spring-spatial-default` | 0 | instant |
| 18 | Helper line | Validation fails / clears, Save failed | text crossfade (old out, new in); colour `text-secondary` ↔ `danger`; `alert-circle` fades in with the text; height if the line count changes | out `spring-effects-fast`, in `spring-effects-default`; height `spring-spatial-default` | 0 | instant |
| 19 | Underline | Focus / invalid | colour `outline` → `focus` → `danger` | `spring-effects-default` | 0 | instant |
| 20 | Close icon | Press in / release | icon scale ↔ `press-scale` | `spring-spatial-fast` | 0 | none |
| 21 | Delete dialog | Open / close | DESIGN.md §5.12 | `spring-effects-default` + `spring-spatial-default` / `spring-effects-fast` | 0 | `dur-quick` fade |
| 22 | Sheet | Predictive back gesture in progress (keyboard hidden) | scaleX to 1 − 48/width, scaleY to 1 − 24/height × eased progress, origin bottom center; content counter-scales; scrim unchanged | gesture-driven, progress eased cubic-bezier(0.1, 0.1, 0, 1) | — | no scale |
| 23 | Sheet | Predictive back cancelled | scale back to 1 | `spring-spatial-default` | 0 | nothing to undo |
| 24 | Sheet | Predictive back committed | close as row 3, keeping the current scale | `spring-spatial-default` | 0 | `dur-quick` fade |
| 25 | Status / navigation bars | Sheet or dialog open | scrim covers the bars; status icons switch to light only in light theme when the delete dialog is over the sheet | system (instant), at 50% of the dialog scrim fade | — | instant |

Not animated: typing (characters appear instantly), the placeholder, the error (no shake: colour, text and icon carry it), the Delete entry row (present from open in edit mode).

## 9. States

| State | What shows |
|---|---|
| New, empty | Placeholder = last weight ("82.6"), helper "Last: 82.6 kg, yesterday" (older: "Last: 82.6 kg, Sat 28 Nov"). Save disabled |
| New, first ever weight | Placeholder "0.0", helper "Weight in kg". Save disabled |
| Typing valid | Save enabled; helper unchanged |
| Out of range | Helper (error): "Enter a weight between 20 and 400 kg." (lb later: "between 44.1 and 881.8 lb") |
| Not a number (pasted text) | "Enter a number, like 82.4." |
| Conflict | Notice: "You already logged 82.6 kg for this day. Saving replaces it." |
| `+` when today is already logged | New mode, Today selected, so the conflict notice shows from the first frame (no notice animation on open; it is part of the opening layout) |
| Edit mode | Title "Edit weight", value prefilled, Today selected, Delete entry visible |
| Saving | Writes are local (typically < 50 ms). Spinner only if > 200 ms; inputs non-interactive while writing |
| Save failed | Sheet stays open, value kept, helper (error): "Couldn't save. Try again." Save enabled |
| Delete confirm | Dialog (copy §11) |
| Delete failed | Dialog closes, sheet stays, helper (error): "Couldn't delete this entry. Try again." |

Overflow: weight is at most 5 characters ("400.0"), which fits at `display-lg` on 360 dp, also at 1.3× scale.

## 10. Accessibility

- Sheet is a modal: focus moves to the title on open, then the input takes keyboard focus; TalkBack cannot reach content behind the scrim. Back closes (after the keyboard); the predictive scale is visual only and changes nothing for TalkBack.
- Focus return on close: to the control that opened the sheet. After a first save today the "Log weight" button no longer exists: focus goes to the log card's edit icon ("Edit today's weight, 82.4 kilograms"). After a delete from edit mode: to the "Log weight" button.
- Labels: input "Weight in kilograms"; helper text is the input's hint; errors are announced assertively when set ("Error: enter a weight between 20 and 400 kilograms").
- Date chips: radio group "Date", each chip a radio with checked state; "Other date, Tuesday 24 November, selected".
- Save disabled state exposed; Delete labelled "Delete this weight entry". Close labelled "Close".
- Conflict notice is a polite live region when it appears.
- Touch targets ≥ 48 dp; chips 48 tall touch area.
- Contrast: all text pairs ≥ 4.5:1 (DESIGN.md §1.3); underline ≥ 3:1 at rest; selected chip border ≥ 3:1.
- Reduced motion per the motion table.

## 11. UX copy

| Where | Copy |
|---|---|
| Title | Log weight · Edit weight |
| Unit | kg |
| Helpers | Last: 82.6 kg, yesterday · Last: 82.6 kg, Sat 28 Nov · Weight in kg |
| Date chips | Today · Yesterday · Other date (after picking: Tue 24 Nov) |
| Conflict | You already logged 82.6 kg for this day. Saving replaces it. |
| Save | Save |
| Delete | Delete entry |
| Delete dialog | Title: Delete this entry? · Body: Weight 82.4 kg for today will be removed. This can't be undone. · Actions: Cancel · Delete |
| Errors | Enter a weight between 20 and 400 kg. · Enter a number, like 82.4. · Couldn't save. Try again. · Couldn't delete this entry. Try again. |
| Snackbars (on the Dashboard, only when the change is not visible) | Weight saved: 82.4 kg for yesterday · Weight saved: 82.4 kg for Mon 30 Nov · Weight updated: 82.4 kg for Mon 30 Nov · Entry deleted [Undo] |

## 13. Assumptions and open decisions

- Decided (brief): closing with unsaved input discards silently.
- ASSUMPTION (kept): placeholder shows the last logged value as a hint; the field is never prefilled in new mode (prevents saving yesterday's number by accident).
- ASSUMPTION: release-to-close thresholds are 0.5 dp/ms downward, or 30% of the sheet height while not moving up. The previous 0.11 dp/ms closed on slow drags; 0.5 needs a deliberate flick. Tune on device if it feels sticky.
- ASSUMPTION: the sheet opens on `spring-spatial-slow` so it arrives with the keyboard. If on device the IME is clearly faster or slower than ~300 ms, keep the spring (do not invent a curve) and tell the designer.
- ASSUMPTION: the delete dialog body for today's entry reads "for today" (the existing copy used a date; today is the only deletable entry this phase).
- Decided (user, 2026-12-01): IME tracking: try without a new library first; `react-native-keyboard-controller` is approved if needed. The spec stays library-neutral.
- Decided (user, 2026-12-01): predictive back on the sheet, Undo on delete. Feasibility check for predictive back in DESIGN.md §5.11.
- Builder must not decide alone: any added confirmation step on the daily path.
