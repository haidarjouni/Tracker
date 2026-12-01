# History

## 1. Summary

- **Job:** see every entry, find one, fix or delete it.
- **Audience:** same person, occasionally (after a typo, after a missed day, when backdating). Scans by date.
- **Mode:** Operate.
- **Primary action:** tap an entry to edit it. Secondary: `+` to add a backdated entry.
- **Design source:** `design/DESIGN.md`. Route `src/app/history.tsx`.
- **Platform:** Android.

## 2. Direction

A plain, fast ledger in the app's stroke language: no cards around rows, month headers as the only structure, numbers in tabular figures so the column reads like a measured line. The only colour is the green check on goal-hit step days, the one place the list itself carries "goal reached".

## 3. Layout

```
┌─────────────────────────────────────────┐
│ History                             [+] │  top app bar, title-lg
│ [✓ All] [Weight] [Waist] [Steps]        │  filter chips, 48 row, pinned under app bar
├─────────────────────────────────────────┤
│ December 2026                           │  month header (caption, sticky)
│ 82.4 kg                      Tue 1 Dec  │  row 72: value / type, date
│ Weight                                  │
│ 6,240 steps                  Mon 30 Nov │
│ Steps                                   │
│ 12,480 steps  ✓              Mon 30 Nov │  goal hit: check 16 positive
│ Steps                                   │
│ November 2026                           │
│ 91.0 cm                      Mon 23 Nov │
│ Waist                                   │
│ …                                       │
├─────────────────────────────────────────┤
│   Dashboard   [▮ History]   Settings    │
└─────────────────────────────────────────┘
```

- Filter chip row pinned under the top app bar (it scopes the list below it). Horizontal padding `space-4`, chip gap `space-2`; fits 360 dp without scrolling.
- List: virtualized (FlashList or FlatList with fixed row heights; ~11,000 rows max for 10 years of three metrics). Rows full-bleed ripple, content inset `space-4`.
- Month headers: 40 tall, `caption` `text-secondary`, sticky, `bg` fill. 8 above the first row of a group.
- Order: newest date first; within a day: weight, waist, steps (fixed order, so a day reads the same every time).
- Bottom padding: navigation bar + `space-12`.

## 4. Components

| Element | Component | Content / props |
|---|---|---|
| Top app bar | §5.3 | Title "History" (`title-lg`, header). Trailing `plus` "Log entry" → log sheet, type = active filter (weight when All), date today |
| Filter chips | §5.8 (new) | All (default) · Weight · Waist · Steps. Single select. Filter is kept while the app runs (in memory) |
| Month header | List section header | "December 2026" |
| Entry row | List row §5.14, two-line, 72 | Line 1: value `title` tnum + unit (`body-sm` 600 `text-secondary`); optional goal-hit `check` 16 `positive` after the value for steps ≥ target. Line 2: type `body-sm` `text-secondary`. Trailing: date `body-sm` `text-secondary` ("Today", "Yesterday", "Mon 30 Nov") |
| Edit | Log sheet in edit mode | Row tap |
| Delete | Delete entry in the log sheet → confirm dialog | No swipe-to-delete (avoids accidental deletes and a drag-only action) |
| Snackbar | §5.13 | After save / delete |

Rows show values in the current display units (converted from metric). The goal-hit check uses the current `target_steps`, matching the dashboard.

## 5. Typography

| Element | Token | Colour |
|---|---|---|
| App bar title | `title-lg` | `text` |
| Chips | `label` | per component |
| Month header | `caption` | `text-secondary` |
| Row value | `title` tnum | `text` |
| Row unit, type, date | `body-sm` | `text-secondary` |
| Empty-state title / body | `title` / `body-sm` | `text` / `text-secondary` |

## 6. Spacing and color

- Screen `bg`; rows sit directly on `bg` (no card): a ledger, not tiles. Pressed row fill `surface-sunken` under the ripple.
- No dividers between rows; month headers and 72 dp rhythm separate content.
- Colour roles: `text`, `text-secondary`, `positive` (goal-hit check only), `accent-container` (selected chip).

## 7. Responsive behavior

- Compact: as sketched.
- ≥ 600 dp: navigation rail; list column max 640 centered.
- Font scale ≥ 1.3: row height grows to fit (min 72); date moves under the type line when value + date no longer fit on one line (never truncate values or dates).
- Long lists: virtualized; sticky headers.

## 8. Interactions and motion

| Element | Default | Pressed | Focus-visible | Disabled | Selected |
|---|---|---|---|---|---|
| Filter chip | border `outline`, text `text-secondary` | ripple | ring | n/a | `accent-container` fill, `check` icon |
| Entry row | — | ripple + `surface-sunken` | 2 dp `focus` ring inset | n/a | n/a |
| `+` | `text` icon | ripple | ring | n/a | n/a |

- Changing the filter swaps list content instantly and scrolls to top. ASSUMPTION.
- After an edit that changes a row's date, the list re-sorts; the row is not tracked or highlighted.
- Back: closes sheet/dialog first, otherwise returns to Dashboard.

### Motion

| Element | Trigger | Property | Duration | Easing | Reduced motion |
|---|---|---|---|---|---|
| Deleted row | Delete confirmed | height → 0 + opacity → 0; rows below move up | `dur-standard` | `ease-accelerate` | instant removal |
| Snackbar | Save / delete | per DESIGN.md §5.13 | | | fade only |

Rejected: row entrance animations and filter-change transitions (scanning tool, used repeatedly in a session); swipe gestures.

## 9. States

| State | What shows |
|---|---|
| Loading (> 200 ms) | 6 skeleton rows (value bar 96 × 20, type bar 56 × 14, date bar 72 × 14) under one header bar |
| Empty, first run | Centered in the list area: the now-dot motif (10 dp `now-dot` resting at the right end of a 120 dp `line` stroke, the logo's tail and dot), title "No entries yet", body "Everything you log shows up here, newest first.", `filled` "Log entry" (only amber element on screen) |
| Empty filter | Same motif, title "No waist entries yet" (per type), body "Measure once a week to see your waist trend." / "Log weight to see it here." / "Log steps to see them here.", `tonal` "Log waist" / "Log weight" / "Log steps" (opens sheet with that type) |
| 1 entry | Normal list with one header and one row |
| Many (years) | Virtualized, sticky month headers |
| Edit saved | Snackbar "Weight updated: 82.4 kg for Mon 30 Nov" |
| Deleted | Row removal motion + snackbar "Entry deleted" |
| Read error | Centered `alert-circle` `danger`, "Couldn't load your entries", "Try again" (`tonal`) |

Overflow: the longest value string is "100,000 steps" (`title`) plus check, and the longest date "Wed 30 Sept" (locale-dependent); both fit at 360 dp at 1.0 scale; at larger scales the date wraps as in §7.

## 10. Accessibility

- Heading: "History" (header). Month headers are headers too.
- Filter chips: radio group "Filter entries", each radio with checked state.
- Row label (one focusable element): "Weight, 82.4 kilograms, Tuesday 1 December. Double-tap to edit." Steps goal hit: "Steps, 12,480, goal hit, Monday 30 November."
- Decorative check icon hidden (its meaning is in the label).
- Empty-state motif is decorative (hidden).
- Touch targets: rows 72 tall, chips 48 tall touch area, `+` 48.
- Announcements: snackbars are polite live regions; filter change announces "Showing waist entries, 14 entries".
- Contrast: all ≥ 4.5:1; check icon `positive` ≥ 3:1 in both themes.

## 11. UX copy

| Where | Copy |
|---|---|
| Title | History |
| Chips | All · Weight · Waist · Steps |
| Row type | Weight · Waist · Steps |
| Dates | Today · Yesterday · Mon 30 Nov · Mon 30 Nov 2025 (previous years add the year) |
| Empty | No entries yet · Everything you log shows up here, newest first. · Log entry |
| Empty filter | No weight entries yet · Log weight to see it here. · Log weight / No waist entries yet · Measure once a week to see your waist trend. · Log waist / No steps logged yet · Log steps to see them here. · Log steps |
| Snackbars | Weight updated: 82.4 kg for Mon 30 Nov · Entry deleted |
| Error | Couldn't load your entries · Try again |

## 13. Assumptions and open decisions

- ASSUMPTION: "All" is the default filter (the spec says "all entries"); the filter is not persisted across launches.
- ASSUMPTION: delete lives only in the edit sheet (tap row → Delete entry → confirm). No swipe or long-press delete.
- ASSUMPTION: rows grouped by month with sticky headers; within a day the order is weight, waist, steps.
