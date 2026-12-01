# Log sheet

## 1. Summary

- **Job:** record or correct one measurement (weight, waist or steps) for one day, in as few taps as possible.
- **Audience:** same person, mid-routine (on or beside the scale, or at the end of the day). One hand, keyboard open.
- **Mode:** Operate.
- **Primary action:** Save (amber `filled`, full width).
- **Design source:** `design/DESIGN.md`. Route `src/app/log.tsx`, presented as a modal bottom sheet (`@expo/ui` `BottomSheet`, auto-height).
- **Platform:** Android.
- **Entry points:** Dashboard `+` (type weight, today), Log weight (weight, today), Log waist (waist, today), Log steps (steps, today), edit icons on Dashboard (that entry), History row tap (that entry), History `+` (type = current filter, or weight when filter is All).

## 2. Direction

One big number on an underline: the input is drawn the way the logo is drawn, a single round-capped 2 dp stroke under the value, nothing boxed. Everything else is quiet: type and date as chips, one amber Save. The sheet is the shortest path from "I just stepped off the scale" to the dot landing on the chart.

## 3. Layout

```
┌─────────────────────────────────────────┐
│                 ────                    │  drag handle (16 from top)
│ Log entry                          [✕]  │  title-lg + close icon button
│ [ Weight ][ Waist ][ Steps ]            │  type: range-tab style segmented (new mode only)
│                                         │
│              82.4  kg                   │  display-lg + unit
│           ──────────────                │  underline 160 wide
│      Last: 82.6 kg, yesterday           │  helper / error line (body-sm)
│                                         │
│ [Today] [Yesterday] [📅 Other date]      │  date chips
│ ┌ ⓘ You already logged 82.6 kg for   ┐  │  inline notice (only on conflict)
│ │   this day. Saving replaces it.    │  │
│ └────────────────────────────────────┘  │
│ [               Save                 ]  │  filled, full width
│            Delete entry                 │  text-danger (edit mode only)
├────────────── keyboard ─────────────────┤
```

- Sheet padding `space-6` (24) sides, 16 top (above handle), 24 bottom plus IME inset; the sheet always sits directly above the keyboard.
- Vertical rhythm: handle → 16 → title row (48) → `space-3` → type control (48) → `space-6` → input block (64 value + 8 + 2 underline) → `space-2` → helper (20) → `space-6` → date chips (48) → `space-3` → notice (if any) → `space-6` → Save (48) → `space-2` → Delete (48, edit only).
- Edit mode replaces the type control with a static line: `title` "Weight" / "Waist" / "Steps" in `text-secondary` beside the title, i.e. title reads "Edit weight".
- Height is content-driven (auto). On a 360 × 640 viewport with keyboard open the sheet may exceed the space: it becomes scrollable with Save kept visible (Save row pinned at the sheet bottom above the IME).

## 4. Components

| Element | Component | Content / props |
|---|---|---|
| Sheet | Bottom sheet §5.11 | Auto-height, drag handle, scrim |
| Title | `title-lg` | "Log entry" (new) / "Edit weight", "Edit waist", "Edit steps" (edit) |
| Close | Icon button §5.2 | `x`, label "Close" |
| Type control | Range tabs §5.7 (3 segments) | Weight / Waist / Steps. New mode only. Changing type clears the value and resets validation, keeps the date |
| Numeric input | Numeric input §5.9 | Unit suffix by type and units: kg / lb, cm / in, "steps". Keyboard `decimal-pad` (weight, waist) / `number-pad` (steps). Autofocus on open. Placeholder: last logged value of that type (new mode); prefilled value (edit mode) |
| Helper line | `body-sm` | Context or error (see §9) |
| Date chips | Date chips §5.10 | Today / Yesterday / Other date. Default: Today (new); the entry's date (edit, shown in the Other date chip unless it is today or yesterday) |
| Conflict notice | Inline notice §5.17 (new) | Shown when the chosen date already has an entry of this type (and, in edit mode, it is not the entry being edited) |
| Save | Button `filled` §5.1 | Disabled until the value parses. Loading state while writing |
| Delete entry | Button `text-danger` | Edit mode only. Opens confirm dialog |
| Delete confirm | Dialog §5.12 | See §11 |

## 5. Typography

| Element | Token | Colour |
|---|---|---|
| Title | `title-lg` | `text` |
| Value | `display-lg` tnum | `text`; placeholder `text-secondary` |
| Unit | `title` 600 | `text-secondary` |
| Helper | `body-sm` | `text-secondary`; error `danger` |
| Chips, segments, buttons | `label` | per component |
| Notice | `body-sm` | `text` |

## 6. Spacing and color

- Sheet `surface-raised`, scrim `scrim`, light theme adds `elevation-2`.
- Underline: `outline` at rest, `focus` while focused (it is focused whenever the sheet is open with the keyboard up), `danger` when invalid.
- The only amber fill is Save. The type control uses the neutral range-tab thumb (it is a mode switch, like range tabs). The selected date chip uses `accent-container`, the selection colour.
- Error colour only for the helper text, its icon and the underline.

## 7. Responsive behavior

- Compact: full-width sheet.
- Medium/expanded (≥ 600 dp): sheet max width 640, centered (Material 3 bottom sheet behavior).
- Font scale ≥ 1.3: value stays at `display-lg` capped 1.3×; date chips wrap to two rows; type segments keep one row.
- IME: sheet rises with the keyboard; never covered. Edge-to-edge insets applied.
- Hardware keyboard: Enter submits when Save is enabled.

## 8. Interactions and motion

| Element | Default | Pressed | Focus-visible | Disabled | Selected |
|---|---|---|---|---|---|
| Type segment | text `text-secondary` | ripple | ring | n/a | thumb `surface`, text `text` |
| Numeric input | underline `outline` → `focus` | — | underline `focus` + caret `focus` colour | n/a | — |
| Date chip | border `outline`, text `text-secondary` | ripple | ring | n/a | fill `accent-container`, text `on-accent-container`, leading `check` |
| Save | `accent` / `on-accent` | ripple | ring | `surface-sunken` / `text-disabled` | — |
| Delete entry | `danger` text | ripple | ring | n/a | — |
| Close | `text` icon | ripple | ring | n/a | — |

Behavior:
- Value parsing accepts `,` or `.` as decimal separator; trims spaces; weight and waist round to 1 decimal on save (display precision). Steps accept digits only.
- Validation runs on Save, then live after the first failed attempt (so the user is not scolded mid-typing). A value is out of range → error helper, underline `danger`, Save stays enabled so the error can be re-shown; focus returns to the input.
- Date: "Other date" opens the Material date picker, `maximumDate` = today. Future dates are impossible to pick. Picking today or yesterday in the picker selects the corresponding chip instead.
- Conflict: choosing a date that already has an entry of this type shows the inline notice (no blocking dialog; the spec says re-logging replaces).
- Save: write, close the sheet, then the source screen shows the confirmation (Dashboard landing motion + snackbar; History snackbar).
- Dismiss with unsaved input (swipe down, scrim, Back, Close): closes without asking. A single number is cheap to retype; a "discard?" dialog would slow the daily path. ASSUMPTION.
- Delete (edit mode): confirm dialog → on confirm, sheet closes and snackbar "Entry deleted".

### Motion

| Element | Trigger | Property | Duration | Easing | Reduced motion |
|---|---|---|---|---|---|
| Sheet | Open | translateY from bottom + scrim opacity 0→1 | `dur-sheet-in` 300 | `ease-decelerate` | `dur-quick` opacity fade, no slide |
| Sheet | Close (any) | translateY to bottom + scrim fade | `dur-sheet-out` 200 | `ease-accelerate` | `dur-quick` fade |
| Sheet | Drag | follows finger 1:1; release past 30% height or velocity > 0.11 dp/ms closes, otherwise springs back (`dur-standard`, `ease-standard`) | — | — | same (user-driven) |
| Type thumb | Type change | translateX | `dur-standard` | `ease-standard` | instant |
| Error helper | Validation fails | text swap + colour; no shake | instant | — | same |
| Conflict notice | Appears/disappears | opacity + height | `dur-standard` | `ease-standard` | instant |

If the native `@expo/ui` sheet is used, keep its platform motion; the values above are the target it already approximates. No shake on error (calm; colour + text + icon carry it). No motion on Save itself: the confirmation happens on the screen behind (dashboard §8 row 5).

## 9. States

| State | What shows |
|---|---|
| New, empty | Placeholder = last value of that type ("82.6"), helper "Last: 82.6 kg, yesterday". Save disabled |
| New, first ever of this type | Placeholder "0.0" (weight/waist) or "0" (steps), helper "Weight in kg" / "Waist in cm, measured at the navel" / "Steps for the whole day". Save disabled |
| Typing valid | Save enabled; helper unchanged |
| Out of range (weight) | Helper (error): "Enter a weight between 20 and 400 kg." (lb: "between 44.1 and 881.8 lb") |
| Out of range (waist) | "Enter a waist between 30 and 250 cm." (in: "between 11.8 and 98.4 in") |
| Steps invalid | "Enter a whole number from 0 to 100,000." |
| Not a number (pasted text) | "Enter a number, like 82.4." / steps: "Enter a whole number, like 8,412." |
| Conflict | Notice: "You already logged 82.6 kg for this day. Saving replaces it." |
| Edit mode | Title "Edit weight", value prefilled, date chip = entry date, Delete entry visible |
| Saving | Save shows spinner, inputs non-interactive (writes are local, typically < 50 ms; spinner only if > 200 ms) |
| Save failed | Sheet stays open, value kept, helper (error): "Couldn't save. Try again." Save enabled |
| Delete confirm | Dialog (copy §11) |
| Delete failed | Dialog closes, sheet stays, helper (error): "Couldn't delete this entry. Try again." |

Overflow: values are at most 6 characters ("881.8", "100000"), which fit at `display-lg` on 360 dp. The input does not accept more than 6 characters (weight/waist: 3 digits + separator + 1 decimal; steps: 6 digits).

## 10. Accessibility

- Sheet is a modal: focus moves to the title on open (then the input receives keyboard focus); TalkBack cannot reach content behind the scrim. Back closes.
- Labels: input "Weight in kilograms" (unit-aware, "Steps"); helper text is the input's hint; errors are announced assertively when set ("Error: enter a weight between 20 and 400 kilograms").
- Type control: tablist "Measurement type", tabs Weight / Waist / Steps with selected state.
- Date chips: radio group "Date", each chip a radio with checked state; "Other date, Tuesday 24 November, selected".
- Save disabled state exposed; Delete labelled "Delete this weight entry".
- Conflict notice is a polite live region when it appears.
- Touch targets ≥ 48 dp; chips 48 tall touch area.
- Contrast: all pairs ≥ 4.5:1 (DESIGN.md §1.3); underline ≥ 3:1 at rest.
- Reduced motion per table.

## 11. UX copy

| Where | Copy |
|---|---|
| Title | Log entry · Edit weight · Edit waist · Edit steps |
| Type | Weight · Waist · Steps |
| Units | kg · lb · cm · in · steps |
| Helpers | Last: 82.6 kg, yesterday · Weight in kg · Waist in cm, measured at the navel · Steps for the whole day |
| Date chips | Today · Yesterday · Other date (after picking: Tue 24 Nov) |
| Conflict | You already logged 82.6 kg for this day. Saving replaces it. |
| Save | Save |
| Delete | Delete entry |
| Delete dialog | Title: Delete this entry? · Body: Weight 82.4 kg on Mon 30 Nov will be removed. This can't be undone. · Actions: Cancel · Delete |
| Errors | see §9 |
| Snackbars (shown on the screen behind) | Weight saved: 82.4 kg for today · Weight updated: 82.4 kg for Mon 30 Nov · Steps saved: 6,240 for yesterday · Entry deleted |

## 13. Assumptions and open decisions

- ASSUMPTION: closing with unsaved input discards silently (no "discard?" dialog).
- ASSUMPTION: placeholder shows the last logged value as a hint; the field is never prefilled in new mode (prevents saving yesterday's number by accident).
- ASSUMPTION: changing the date in edit mode moves the entry; if the target day has an entry of the same type, the notice warns and saving replaces it.
- ASSUMPTION: waist helper copy "measured at the navel" is guidance text; remove if the user measures elsewhere.
- Implementation choice the builder must confirm, not redesign: `@expo/ui` `BottomSheet` and `DateTimePicker` (both already in `@expo/ui`, no new dependency) versus a JS sheet. Either way the visual spec above holds.
