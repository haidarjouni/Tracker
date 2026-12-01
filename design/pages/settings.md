# Settings

## 1. Summary

- **Job:** set units, the goal, the daily step target, and move data in and out as a JSON backup.
- **Audience:** same person; rarely (first days of use, when a goal changes, before a phone switch).
- **Mode:** Operate.
- **Primary action:** none dominant; each row is its own task. No amber `filled` button on this screen.
- **Design source:** `design/DESIGN.md`. Route `src/app/settings.tsx`.
- **Platform:** Android.

## 2. Direction

A standard Material settings list, kept in the app's stroke language: rows straight on the background, section headers as the only structure, neutral segmented controls. It ends on the stacked logo lockup as a quiet sign-off, the only place the full mark appears inside the app.

## 3. Layout

```
┌─────────────────────────────────────────┐
│ Settings                                │  top app bar
├─────────────────────────────────────────┤
│ Units                                   │  section header
│ [   kg, cm   ][   lb, in   ]            │  2-segment control (range-tab style)
│                                         │
│ Goal                                    │
│ Direction                               │  row label (body)
│ [ Lose ][ Maintain ][ Gain ]            │  3-segment control
│ Target weight                  78.0 kg ›│  row 56
│ Target waist          Optional · Not set›│  row 56
│                                         │
│ Steps                                   │
│ Daily step target               10,000 ›│  row 56
│                                         │
│ Backup                                  │
│ ⤓ Export backup                         │  row 72, two-line
│   1,284 entries and your settings       │
│ ⤒ Import backup                         │  row 72, two-line
│   Restore from a Tracker backup file    │
│                                         │
│              t• tracker                 │  stacked lockup 64 tall
│            Version 1.0.0                │
│     Your data stays on this device.     │
├─────────────────────────────────────────┤
│   Dashboard    History   [▮ Settings]   │
└─────────────────────────────────────────┘
```

- Single scrolling column, gutter `space-4`, max width 640.
- Section header: `caption` 600 `text-secondary`, `space-8` above, `space-2` below. First header `space-4` below the app bar.
- Segmented controls: full width minus gutters, 48 touch rows, `space-2` below the row label.
- About footer: `space-12` above, centered, `space-2` between lines, `space-12` + nav bar below.

## 4. Components

| Element | Component | Content / props |
|---|---|---|
| Top app bar | §5.3 | "Settings", no trailing action |
| Units | Range tabs §5.7, 2 segments | "kg, cm" / "lb, in". Accessible labels "Metric, kilograms and centimetres" / "Imperial, pounds and inches" |
| Goal direction | Range tabs §5.7, 3 segments | Lose / Maintain / Gain. May have no selection (goal not set) |
| Target weight | List row §5.14 + value sheet | Trailing value or "Not set", `chevron-right` 20 `text-secondary` |
| Target waist | List row + value sheet | Trailing "Optional · Not set" or value |
| Daily step target | List row + value sheet | Trailing "10,000" |
| Value sheet (new) | Bottom sheet §5.11 + Numeric input §5.9 + Button `filled` | Title = row name; helper = allowed range; Save; "Remove target" `text-danger` for target weight and target waist when set |
| Export backup | List row two-line, leading `download` 24 | Opens Android share sheet with the JSON file |
| Import backup | List row two-line, leading `upload` 24 | Opens the system document picker (JSON) |
| Import confirm / error | Dialog §5.12 | §11 |
| About footer | Logo `tracker-stacked-on-dark/-on-light.svg`, `caption` lines | Not interactive |
| Snackbar | §5.13 | Import result, export failure, saved targets |

The value sheet is the log sheet's numeric block without type and date (same component, new usage). It is listed in DESIGN.md under Numeric input and Bottom sheet; no new component is needed.

## 5. Typography

| Element | Token | Colour |
|---|---|---|
| App bar title | `title-lg` | `text` |
| Section header | `caption` 600 | `text-secondary` |
| Row label | `body` | `text` |
| Row value | `body` tnum | `text-secondary` |
| Row sub-line | `body-sm` | `text-secondary` |
| Segments | `label` | per component |
| Footer | `caption` | `text-secondary` |

## 6. Spacing and color

- Screen `bg`; rows directly on `bg`, pressed fill `surface-sunken`.
- Colour roles: `text`, `text-secondary`, `surface-sunken` (segment tracks), `surface` (segment thumb), `danger` (Remove target), `accent` (Save in value sheets only).
- No coloured icons; leading icons in `text`.

## 7. Responsive behavior

- Compact: as sketched. 360 dp: segment labels fit ("Maintain" is the longest at `label` 14 sp in a ~104 dp segment).
- ≥ 600 dp: navigation rail, column 640 centered.
- Font scale ≥ 1.3: rows grow (min 56); trailing values move under the label when they no longer fit beside it; segmented controls with 3 labels switch to a vertical radio list (48 rows) if a label would truncate.

## 8. Interactions and motion

| Element | Default | Pressed | Focus-visible | Disabled | Selected |
|---|---|---|---|---|---|
| Segments | text `text-secondary` | ripple | ring | n/a | thumb `surface`, text `text` |
| Rows | — | ripple + `surface-sunken` | inset `focus` ring | Export disabled only while a backup is being written | n/a |
| Value sheet Save | `accent` / `on-accent` | ripple | ring | until value parses | — |
| Remove target | `danger` text | ripple | ring | n/a | — |

Behavior:
- Units: applies immediately everywhere (display conversion only; stored data unchanged). No confirmation.
- Goal direction: applies immediately. Direction alone already colours "vs last week" on the dashboard; the goal line, "To target" and target-reached colouring need a target weight.
- Tapping the selected direction again does nothing (no un-select); clearing the goal = "Remove target" in the target weight sheet, which also clears the direction. ASSUMPTION.
- Value sheets validate like the log sheet; Save closes the sheet and shows a snackbar.
- Export: build the file, open the share sheet. No snackbar on success (Android does not report whether the user shared or cancelled).
- Import: pick file → validate whole file → valid: confirm dialog with count → Import → one transaction → snackbar. Invalid: error dialog, nothing changed. Picker cancelled: nothing.

### Motion

| Element | Trigger | Property | Duration | Easing | Reduced motion |
|---|---|---|---|---|---|
| Segment thumb | Selection change | translateX | `dur-standard` | `ease-standard` | instant |
| Value sheet | Open / close | as log sheet | `dur-sheet-in` / `dur-sheet-out` | `ease-decelerate` / `ease-accelerate` | `dur-quick` fade |
| Dialogs | Open / close | Material dialog default (fade + scale 0.9→1) | 200 / 150 | `ease-decelerate` / `ease-accelerate` | fade |

Nothing else animates on Settings.

## 9. States

| State | What shows |
|---|---|
| Defaults (first run) | Units kg, cm. Direction: no segment selected, helper under it (`body-sm` `text-secondary`): "Pick a direction to colour your weekly change. Add a target weight for the goal line." Target weight "Not set". Target waist "Optional · Not set". Step target "10,000". Export sub-line "No entries yet. Exports your settings." |
| Goal set | Selected direction; target values in current units |
| Value sheet: out of range | Target weight: "Enter a weight between 20 and 400 kg." · Target waist: "Enter a waist between 30 and 250 cm." (imperial bounds converted) · Step target: "Enter a whole number from 1,000 to 100,000." |
| Export in progress | Export row sub-line "Preparing backup…", row disabled (only if > 200 ms) |
| Export failed | Snackbar "Couldn't create the backup. Try again." |
| Import: picker cancelled | Nothing |
| Import: invalid file | Error dialog (copy §11), with one detail line naming the first problem when known |
| Import: valid | Confirm dialog with the entry count, split into replaced and new |
| Importing | Dialog's Import button shows a spinner; dialog not dismissible until done |
| Import succeeded | Dialog closes, snackbar "Imported 1,284 entries" |
| Import failed during write | Error dialog "Import failed" · "Nothing was changed. Try again." (transaction rolled back) |

## 10. Accessibility

- Headings: "Settings" and each section header are headers.
- Segmented controls: radio groups named "Units", "Goal direction"; radios expose checked state. With no direction selected TalkBack reads "Goal direction, not set".
- Rows: "Target weight, 78.0 kilograms, button" / "Target waist, optional, not set, button" / "Daily step target, 10,000 steps, button" / "Export backup, 1,284 entries and your settings, button".
- Dialogs: focus moves to the title; Back cancels (except while importing).
- Snackbars announced politely.
- Logo footer: image label "Tracker"; version and privacy line read as text.
- Touch targets ≥ 48; rows 56/72.
- Contrast: all ≥ 4.5:1 (DESIGN.md §1.3).

## 11. UX copy

| Where | Copy |
|---|---|
| Title | Settings |
| Sections | Units · Goal · Steps · Backup |
| Units | kg, cm · lb, in |
| Goal | Direction · Lose · Maintain · Gain · Target weight · Target waist · Optional · Not set |
| Goal helper (no direction) | Pick a direction to colour your weekly change. Add a target weight for the goal line. |
| Steps | Daily step target |
| Value sheets | Title: Target weight / Target waist / Daily step target · Helper: Between 20 and 400 kg / Between 30 and 250 cm / Between 1,000 and 100,000 steps · Save · Remove target |
| Export | Export backup · 1,284 entries and your settings · No entries yet. Exports your settings. · Preparing backup… |
| Export file name | tracker-backup-2026-12-01.json |
| Import | Import backup · Restore from a Tracker backup file |
| Import confirm | Title: Import 1,284 entries? · Body: 40 replace entries you already have on the same days. 1,244 are new. Entries on other days stay. (Omit the "replace" sentence when 0; omit "are new" when 0.) Your units, goal and step target will be replaced by the file's settings. · Actions: Cancel · Import |
| Import invalid | Title: Can't import this file · Body: This isn't a Tracker backup, or some values are outside the allowed ranges. Nothing was changed. · Detail (when known): First problem: weight 512 kg on 3 Mar 2024. / Unsupported backup version. / The file isn't valid JSON. · Action: OK |
| Import failed | Import failed · Nothing was changed. Try again. · OK |
| Snackbars | Imported 1,284 entries · Target weight saved: 78.0 kg · Step target saved: 10,000 · Target removed · Couldn't create the backup. Try again. |
| About | Version 1.0.0 · Your data stays on this device. |

## 13. Assumptions and open decisions

- ASSUMPTION: no goal on first run (direction unselected, no target). Direction alone colours weekly change; the target enables the goal line and "To target".
- ASSUMPTION: "Remove target" on target weight clears the whole goal (direction too); on target waist it clears only the waist target.
- ASSUMPTION: daily step target allowed range 1,000–100,000 (the spec gives only the default and the 0–100,000 entry range; 0 would make every day a goal hit).
- ASSUMPTION: About footer (logo, version, privacy line) added as the brief's "about lockup". It has no links or actions.
- DECIDED (user, 2026-12-01): the import confirm splits the count into entries that replace existing days and new entries.
