# History

Revised 2026-12-03 for the History feature (user decisions of 2026-12-03: two delete paths, swipe-to-delete with Undo, no extras, type filter chips only). Motion is on the spring tokens (DESIGN.md §4); no retired token is used here.

## 1. Summary

- **Job:** see every entry, find one, fix or delete it.
- **Audience:** same person, occasionally (after a typo, after a missed day, when backdating). Scans by date.
- **Mode:** Operate.
- **Primary action:** tap an entry to edit it. Secondary: `+` to add a backdated entry; swipe a row left to delete it.
- **Design source:** `design/DESIGN.md`. Route `src/app/(tabs)/history.tsx`: a tab of the navigation bar (DESIGN.md §5.4) between Dashboard and Settings, Feather `list`, label "History". One more entry in the tab layout's `DESTINATIONS` list.
- **Platform:** Android, portrait, light + dark.
- **Out of scope (user decision):** change-vs-previous on rows, jump-to-date, month summaries, filters other than type.

## 2. Direction

A plain, fast ledger in the app's stroke language: no cards around rows, month headers as the only structure, numbers in tabular figures so the column reads like a measured line. The only colour at rest is the green check on goal-hit step days, the one place the list itself carries "goal reached". Delete shows its colour only while the finger asks for it: the row slides aside over a quiet slot, and the slot turns `danger` at the exact point where letting go will delete.

## 3. Layout

```
┌─────────────────────────────────────────┐
│ History                             [+] │  top app bar 64, title-lg
│ [All] (Weight) (Waist) (Steps)          │  filter chips, 48 row, pinned under the app bar
├─────────────────────────────────────────┤
│ December 2026                           │  month header 40 (caption, sticky)
│ ╭─────────────────────────────────────╮ │  row 72, inset 8, radius-sm
│ │82.4 kg                    Tue 1 Dec │ │  line 1: value + unit, trailing date
│ │Weight                               │ │  line 2: type
│ ╰─────────────────────────────────────╯ │
│ ╭─────────────────────────────────────╮ │
│ │12,480 steps ✓            Mon 30 Nov │ │  goal hit: check 16 positive
│ │Steps                                │ │
│ ╰─────────────────────────────────────╯ │
│ November 2026                           │
│ ╭─────────────────────────────────────╮ │
│ │91.0 cm                   Mon 23 Nov │ │
│ │Waist                                │ │
│ …                                       │
├─────────────────────────────────────────┤
│   Dashboard   [▮ History]   Settings    │  navigation bar 80
└─────────────────────────────────────────┘
```

The rounded row outline in the sketch is the pressable shape only; nothing is drawn at rest (rows sit on `bg`, no fill, no border).

Swipe in progress (row dragged left, past the delete point):

```
│ ╭──────────────────────────╮╭─────────╮ │
│ │82.4 kg         Tue 1 Dec ││ trash-2 │ │  row slides left; slot behind it turns danger
│ │Weight                    ││         │ │
│ ╰──────────────────────────╯╰─────────╯ │
```

- **Header block:** top app bar (§5.3) and the filter chip row form one pinned block. Both are `bg` at rest; when the list is scrolled away from its top, both take `surface` together (the §5.3 colour change, same spring). The chip row is 48 tall (chips 32 visual), horizontal padding `space-4`, chip gap `space-2`, `space-2` below it before the list. Fits 360 dp without scrolling at 1.0 font scale.
- **List:** virtualized and recycled (FlashList, up to about 11,000 rows: 10 years × 3 metrics). Row and month-header heights are measured by the list; a recycled row returns to rest for its new entry (no swipe offset or focus ring carried over).
- **Rows:** List row §5.14, inset variant (§5.14, the same shape Settings uses): the pressable sits 8 dp inside each screen edge with `radius-sm` corners, inner padding 8, so text sits on the 16 dp gutter. Two-line, min 72. Every row is a Swipe-to-delete row (§5.22).
- **Month headers:** 40 tall, `caption` `text-secondary` on the 16 dp gutter, sticky, `bg` fill (opaque, so rows scroll under it). The first row of a month starts directly under its header (no extra gap; the 40 dp header already separates).
- **Order:** newest date first; within a day, weight, waist, steps (fixed order, so a day reads the same every time).
- **Bottom padding:** navigation bar height + `space-12`.
- **No dividers** between rows; month headers and the 72 dp rhythm separate content.

## 4. Components

| Element | Component | Content / props |
|---|---|---|
| Top app bar | §5.3 | Title "History" (`title-lg`, header). Trailing icon button `plus`, label "Log entry": opens the log sheet in new mode, type = active filter (Weight when All), date today |
| Filter chips | §5.8 = Choice group §5.18 `hug` | Items All · Weight · Waist · Steps. Group label "Filter entries". Single select, always one selected, default All. Kept in memory while the app runs (not persisted; a cold start shows All) |
| Month header | List section header (§3 above) | "December 2026"; previous years the same form ("November 2025") |
| Entry row | List row §5.14 inset variant + Swipe-to-delete row §5.22 | Line 1: value `title` tnum + unit (`body-sm` 600 `text-secondary`, `space-0.5` gap); for steps ≥ current target, a `check` `icon-xs` 16 `positive` `space-1` after the unit. Line 2: type `body-sm` `text-secondary`. Trailing: date `body-sm` `text-secondary` |
| Edit | Log sheet, edit mode | Row tap. Opens locked to the row's type with `editDate` = the row's date |
| Delete, path A | Log sheet → Delete entry → confirm dialog | Already built (log-sheet.md §8) |
| Delete, path B | Swipe-to-delete row §5.22 | Swipe left past the delete point, or the TalkBack action "Delete entry" |
| Snackbar | §5.13 | After a delete (both paths), after a save that is not visible in place (§8) |
| Error | `DataError` (existing) | Read failure |

Rows show values in the current display units (converted from metric). The goal-hit check uses the current `targetSteps` from the data provider (10,000 when unset), matching the dashboard.

New in DESIGN.md with this spec: §5.22 Swipe-to-delete row, its gesture constants in §4.3 / §4.11. §5.8 Filter chips now points at the Choice group. §5.14's inset variant now serves History too.

## 5. Typography

| Element | Token | Colour |
|---|---|---|
| App bar title | `title-lg` | `text` |
| Chips | `label` | per Choice group §5.18 |
| Month header | `caption` | `text-secondary` |
| Row value | `title` tnum | `text` |
| Row unit | `body-sm` 600 | `text-secondary` |
| Row type, date | `body-sm` (date tnum) | `text-secondary` |
| Empty / error title | `title` | `text` |
| Empty / error body | `body-sm` | `text-secondary` |

Every text uses `font-sans` (Manrope) explicitly.

## 6. Spacing and color

- Screen `bg`; rows sit directly on `bg` (no card): a ledger, not tiles. While a row is being swiped its foreground takes an opaque `bg` fill (it is always `bg`; it just has to cover the slot behind it).
- Swipe slot (behind the row, same inset shape and `radius-sm`): `surface-sunken` with a `trash-2` `icon-md` in `text-secondary` before the delete point; `danger` with the icon in `on-danger` past it. Contrast: icon on slot 6.2 / 5.4 before, 8.3 / 5.4 after; the slot change itself is a luminance step (`danger` vs `surface-sunken` 6.3 dark / 4.5 light), so the "armed" state never relies on hue alone.
- Colour roles: `text`, `text-secondary`, `positive` (goal-hit check only), `accent-container` / `on-accent-container` (selected chip), `surface-sunken` and `danger` / `on-danger` (swipe slot only), `surface` (header block when scrolled).
- The only amber on screen at rest: the selected chip (container colour) and, in empty states, the one `filled` button. No amber anywhere in a row.

## 7. Responsive behavior

- Compact (< 600 dp): as sketched.
- ≥ 600 dp: navigation follows the rest of the app (rail, dashboard.md §7); list column and header block max 640, centered. Swipe distances are fractions of the row width, so they scale with it.
- Font scale ≥ 1.3: row height grows to fit (min 72); the date moves under the type line when value + date no longer fit on one line (never truncate values or dates). Chips wrap to a second row if needed (the Choice group then crossfades its indicator, §5.18).
- Landscape: not designed (the app is portrait).
- Long lists: virtualized; sticky month headers.

## 8. Interactions and motion

| Element | Default | Pressed | Focus-visible | Disabled | Selected |
|---|---|---|---|---|---|
| Filter chip | per Choice group §5.18 `hug`: 1 dp `outline` border, `text-secondary` | ripple + outline morphs to `radius-xs` + `press-scale` | 2 dp `focus` ring | n/a | indicator `accent-container`, 1 dp `on-accent-container` border, `radius-xs`, label `on-accent-container` |
| Entry row | no fill | ripple (`text` 12%, bounded to the `radius-sm` shape) + `press-scale-wide` | 2 dp `focus` ring inside the `radius-sm` shape | n/a | n/a |
| Entry row, swiping | follows the finger | press cancelled on drag start (ripple fades, scale returns) | — | — | — |
| `+` | `text` icon | ripple + icon `press-scale` | ring | n/a | n/a |

Behaviour:
- **Filter change:** (a slow build adds the pending state of "Filter pending state", option C.) The list content swaps on the same frame and the list jumps to its top (no scroll animation, no transition: a scanning control, used repeatedly). The chip indicator slides as every Choice group does. TalkBack announces "Showing waist entries, 14 entries" (All: "Showing all entries, 412 entries"; one: "1 entry").
- **Row tap:** opens the log sheet in edit mode for that row's type and date. The sheet opening dismisses a visible snackbar (DESIGN.md §5.13), which ends any running Undo window.
- **`+`:** log sheet in new mode, type = active filter (All → Weight), date today. The sheet's own type tabs still work.
- **Saves from History:** a value-only edit changes the row in place (instant text swap, no roll, no highlight); no snackbar, TalkBack "Weight updated: 82.4 kilograms for Monday 30 November." An edit that moves the entry to another day, and a new entry for a past day, re-sort the list (rows are not tracked or highlighted) and show the log sheet's snackbar ("Weight updated: 82.4 kg for Mon 30 Nov", "Waist saved: 91.0 cm for yesterday"). A new entry for today appears at the top with no snackbar and is announced only, as on the Dashboard (DESIGN.md §5.13 rule).
- **Delete, path A (sheet):** confirm dialog → dialog and sheet close → the row leaves (motion table row 7) → snackbar with Undo (§11). Same Undo as path B.
- **Delete, path B (swipe):** full spec in DESIGN.md §5.22. In short: leftward only; follows the finger 1:1; the slot turns `danger` at 40% of the row width (back below 32% it turns quiet again); release while armed, or a fast left fling past 20%, deletes at once with no dialog; any other release springs back. The write happens on release; the row slides out and leaves the list, the rows below slide up; snackbar with Undo.
- **Undo (either path):** restores the exact row (type, date, value; one upsert). The row reopens in place (row 9). No second snackbar; TalkBack "Entry restored." Undo works from the Dashboard tab too (the snackbar survives tab switches); the row is then simply present when the user returns.
- **Second delete while a snackbar is up:** the new snackbar replaces the old one at once (§5.13, no queue). The first delete becomes final; Undo on the new snackbar restores only the second row. Deliberately not batched: one Undo always means one row.
- **Delete write fails (swipe or action):** the row reopens (row 9) and a snackbar without action says "Couldn't delete this entry. Try again." Path A keeps the log sheet's own error (log-sheet.md §9).
- **Undo write fails:** "Couldn't undo. The entry is still deleted." (§5.13).
- **Back:** closes the sheet or dialog first; otherwise returns to the Dashboard (§5.4).

### Gestures and conflicts

| Gesture | Owner | Rule |
|---|---|---|
| Vertical drag | List scroll | Wins when the finger moves ≥ 10 dp vertically before 16 dp horizontally. Once scrolling, no row can start a swipe until the finger lifts |
| Leftward drag on a row | Swipe-to-delete | Starts after 16 dp leftward with < 10 dp vertical. While a row is dragged the list does not scroll. One row at a time; a second finger is ignored |
| Rightward drag on a row | nobody | Does nothing (the row has no action on its left). Once a swipe is active, dragging back right stops at rest (clamped at 0, no rubber band) |
| Drag starting in the system gesture area (either screen edge, gesture navigation) | Android | Back. The app sets no gesture-exclusion rects, so Back always works; a leftward drag that starts at the right edge is Back, not a delete. Rows begin 8 dp in and their content at 16 dp, so a swipe naturally starts on the row body |
| Drag on a month header, the chips or the app bar | — | No swipe there |
| Tap during momentum scroll | List | Stops the scroll (Android default); does not open the row |

### Motion

Gate (find-animation-opportunities): History is opened occasionally and scanned; swipes and deletes are rare, deliberate acts. Every survivor below is feedback for a finger, or bridges a row that would otherwise vanish or appear. Tokens: DESIGN.md §4. Delay is from the trigger.

| # | Element | Trigger | Property | Token | Delay | Reduced motion |
|---|---|---|---|---|---|---|
| 1 | Row foreground | Swipe drag | translateX follows the finger 1:1, clamped to [−row width, 0] | none (gesture) | — | same (user-driven) |
| 2 | Slot | Crosses the delete point (40% in, 32% out) | fill `surface-sunken` ↔ `danger`, icon `text-secondary` ↔ `on-danger` | `spring-effects-default` | 0 | instant |
| 3 | Row foreground | Release, not armed and no fling | translateX → 0 with the release velocity, `overshootClamping` | `spring-spatial-default` | 0 | instant snap to 0 |
| 4 | Row foreground | Release armed, or fling | translateX → −row width with the release velocity, clamped | `spring-spatial-default` | 0 | row and slot fade out together, `dur-quick` |
| 5 | Row slot (row + swipe slot together) | After row 4 | The row leaves the list at once; opacity → 0 (exit) while the rows below slide up to their new place (one layout transition on the UI thread; the row's own height no longer animates) | rows below `spring-spatial-default`; opacity `spring-effects-fast` | `delay-follow` (100) | instant: gap closes on the frame the fade ends |
| 6 | Month header | Its last row is deleted | leaves with row 5 (fades; the rows below move up by its height too) | as row 5 | as row 5 | instant |
| 7 | Row slot | Delete from the sheet (path A) | as row 5, with no slide | as row 5 | `delay-follow` after the sheet starts closing | instant |
| 8 | Snackbar | Any delete | enter per §5.13 | `spring-effects-default` + `spring-spatial-default` | 200 | `dur-quick` fade |
| 9 | Row slot (+ month header if it returns) | Undo, or a failed delete | the row returns to the list at once; opacity 0 → 1 (enter) while the rows below slide down to make room (one layout transition); translateX 0 (no slide back) | rows below `spring-spatial-default`; opacity `spring-effects-default` | 0 (Undo: when the write resolves) | instant |
| 10 | Empty state | List becomes empty by a delete | opacity 0 → 1 after row 5 settles | `spring-effects-default` | ≈ 300 | instant |
| 11 | Header block | List scrolls off / back to top | fill `bg` ↔ `surface` (§5.3) | `spring-effects-default` | 0 | instant |
| 12 | Chips, row press, `+` | Press / selection | as their components (§5.18, §5.14, §5.2) | — | — | as components |

Budget: the swipe delete is at rest about 100 + 195 ≈ 300 ms after release (inside DESIGN.md §4.3's 450 ms). A row that is leaving cannot be tapped or deleted again. A row restored or reopened off-screen (scrolled away, other tab) has no motion; it is simply there.

Rejected:
- Row entrance animations, filter-change transitions, scroll-to-top animation: a scanning tool used repeatedly in a session (§4.9).
- Icon scale-up, bounce or "pop" at the delete point: the colour step is the cue; bounce is banned (§4).
- A rubber band on the rightward drag: there is nothing on the left side to hint at.
- A staggered cascade of rows moving up after a delete: they move together on one spring.
- Odometer roll on an edited row: the odometer is for numbers the user is watching on the Dashboard; a list row just shows its new text.
- A one-time "swipe to delete" coach mark: the visible path (tap → Delete entry) already exists; swipe is an accelerator.

## 9. States

| State | What shows |
|---|---|
| Loading | The first time the tab opens, the skeleton shows at once and stays on top until the list has drawn its first rows (FlashList `onLoad`; FlashList mounts empty and draws rows a few hundred ms later, user 2026-12-04); it also shows while the data provider has not loaded yet (normally it has, from the Dashboard) with no 200 ms delay on that path. 6 skeleton rows (value bar 96 × 20, type bar 56 × 14, date bar 72 × 14, `radius-full` bars in `surface-sunken`) under one header bar 120 × 12. Content replaces it with a `dur-quick` fade (§5.16). Chips are live |
| Empty, first run (All, no entries at all) | Centered in the list area: the now-dot motif (10 dp `now-dot` resting at the right end of a 120 dp `line` stroke, the logo's tail and dot), title "No entries yet", body "Everything you log shows up here, newest first.", `filled` "Log entry" (opens the sheet, new, Weight, today; the only amber fill on screen) |
| Empty filter | Same motif. Weight: "No weight entries yet" · "Log weight to see it here." · `tonal` "Log weight". Waist: "No waist entries yet" · "Measure once a week to see your waist trend." · `tonal` "Log waist". Steps: "No steps logged yet" · "Log steps to see them here." · `tonal` "Log steps". Each opens the sheet with that type, today |
| 1 entry | Normal list with one header and one row |
| Many (years) | Virtualized, sticky month headers |
| Swiping | Row slid left over its slot; slot quiet or `danger` (§8) |
| Deleted (either path) | Row leaves (§8 rows 4–7) + snackbar with Undo |
| Restored | Row reopens in place (row 9), TalkBack "Entry restored." |
| Edit saved | In place (value only) or snackbar (moved / new), §8 |
| Delete failed | Row reopens + snackbar "Couldn't delete this entry. Try again." |
| Read error | `DataError`: centered `alert-circle` `danger`, "Couldn't load your entries", `tonal` "Try again" |

Overflow: the longest value is "100,000 steps" (`title` + unit) plus the check, the longest date "Wed 30 Sept 2025" (previous years add the year; month abbreviations are locale-dependent). Both fit on one line at 360 dp and 1.0 scale; at larger scales the date moves under the type line (§7). Snackbar messages wrap to two lines at most (§5.13): "Steps deleted: 100,000 for Wed 30 Sept 2025" fits.

## 10. Accessibility

- Landmarks and headings: "History" is a header; month headers are headers (TalkBack heading navigation jumps month to month).
- Filter chips: radio group "Filter entries", each chip a radio with checked state. Changing the filter announces the count (§8).
- Entry row: one focusable element, role `button`. Label: "Weight, 82.4 kilograms, Tuesday 1 December." Steps goal hit: "Steps, 12,480, goal hit, Monday 30 November." Hint: "Opens the entry to edit." The check icon is hidden (its meaning is in the label).
- **Non-drag delete path (WCAG 2.5.7):** each row has a custom accessibility action **"Delete entry"** (TalkBack's actions menu, Switch Access, and any assistive tech that lists actions). It does exactly what the swipe does: deletes at once, no dialog, and shows the same snackbar with Undo. Why not the dialog: a custom action is already a deliberate, two-step choice (open the actions menu, pick Delete), so it does not carry the swipe's risk of a slip; with TalkBack on the Undo snackbar never times out (§5.13), so Undo is always reachable; and the confirm dialog path still exists for anyone who wants it (double-tap the row → Delete entry). One model: the quick path deletes and offers Undo, the sheet path confirms.
- After a delete by the custom action, accessibility focus moves to the row that now fills the slot (the next row; the previous one if it was the last; the empty-state title if the list emptied). The snackbar's live region then speaks "Weight deleted: 82.4 kg for Mon 30 Nov. Undo available." Focus is never moved to the snackbar.
- Swipe and the custom action are the same operation for the data and the Undo; only the motion differs (an action delete plays rows 7–8 without the slide).
- After Undo, focus stays where it is; "Entry restored." is announced (polite).
- Focus order: app bar title → `+` → chips → list (month header, rows) → navigation bar.
- Focus return after the log sheet closes: to the row that opened it if it is still rendered in place; otherwise (moved, deleted) to the `+`.
- Empty-state motif is decorative (hidden).
- Touch targets: rows ≥ 72 tall, chips 48 touch rows, `+` 48.
- Contrast: all text ≥ 4.5:1 (DESIGN.md §1.3); `positive` check ≥ 3:1 both themes; swipe icon ≥ 4.5:1 in both slot states (§6); focus ring 10.8 / 17.3 on `bg`. Unselected chip outline on `bg` in light is 2.8:1: the chip is identified by its label (5.9:1), and the same pairing already ships in Settings; the selected state carries its own ≥ 3:1 border.
- Reduced motion: per the motion table; the swipe still tracks the finger.

## 11. UX copy

| Where | Copy |
|---|---|
| Title | History |
| `+` label | Log entry |
| Chips | All · Weight · Waist · Steps (group "Filter entries") |
| Row type | Weight · Waist · Steps |
| Dates | Today · Yesterday · Mon 30 Nov · Mon 30 Nov 2025 (previous years add the year) |
| Month header | December 2026 |
| Row action (TalkBack) | Delete entry |
| Row hint (TalkBack) | Opens the entry to edit. |
| Empty | No entries yet · Everything you log shows up here, newest first. · Log entry |
| Empty filter | No weight entries yet · Log weight to see it here. · Log weight / No waist entries yet · Measure once a week to see your waist trend. · Log waist / No steps logged yet · Log steps to see them here. · Log steps |
| Delete snackbar (both paths) | Weight deleted: 82.4 kg for Mon 30 Nov · Waist deleted: 91.0 cm for Mon 23 Nov · Steps deleted: 6,240 for yesterday — action: Undo (label "Undo delete") |
| Undo result | (no snackbar) TalkBack: Entry restored. |
| Failures | Couldn't delete this entry. Try again. · Couldn't undo. The entry is still deleted. |
| Save snackbars (moved / new) | Weight updated: 82.4 kg for Mon 30 Nov · Waist saved: 91.0 cm for yesterday (log sheet copy) |
| Announcements | Showing waist entries, 14 entries · Weight updated: 82.4 kilograms for Monday 30 November. · Entry restored. |
| Error | Couldn't load your entries · Try again |

The delete snackbar names the entry (unlike the Dashboard's "Entry deleted"): in a list of look-alike rows, a fast swipe can catch the wrong one, and the message is how the user notices. Date words follow the save snackbars ("yesterday", "Mon 30 Nov", "Mon 30 Nov 2025"); today reads "for today".

## 13. Assumptions and open decisions

Settled 2026-12-03 (user): All is the default filter, kept in memory only; type chips are the only filter; two delete paths (sheet + confirm, swipe + Undo); no change-vs-previous, jump-to-date or month summary. Settled by orchestrator call: tab route and position, `+` behaviour, row tap → edit. Settled here: inset row variant, swipe details (DESIGN.md §5.22), TalkBack action = immediate delete + Undo, named delete snackbar, replace-not-batch for a second delete.

- ASSUMPTION: rows grouped by month with sticky headers; within a day the order is weight, waist, steps.
- ASSUMPTION: the delete point (40% of the row width, about 158 dp on a 412 dp phone) and the fling rule (≥ 1.0 dp/ms leftward after ≥ 20%) are first values. Tune on device; change them only in DESIGN.md §4.3.
- Confirmed by the user 2026-12-03: the named delete snackbar ("Weight deleted: 82.4 kg for Mon 30 Nov") on History; the Dashboard keeps "Entry deleted".
- Builder must not decide alone: adding a confirm dialog to the swipe or the custom action; persisting the filter; any swipe to the right.

## Filter pending state

**Status: option C chosen (user, 2026-12-04), built in performance pass 2 (Stage 1b).** Options A, B, D and E stay below as considered, not built. The constants live in DESIGN.md §4.2 and §4.3 (`ease-sweep`, `pending-show-after`, `pending-min-visible`, `pending-dim`, `pending-sweep`). Mockups: `design/explorations/history-filter-pending.html` (all options side by side, wait 80 / 200 / 600 ms, light / dark, full / reduced motion).

### Why

After a chip tap the indicator moves on the next frame, then the screen builds the new list. That build blocks the JS thread for 410-570 ms in the dev build today. A release build, and FlashList (performance pass 2, §C), will cut it, possibly to 100 ms or less. During the wait the old list sits unchanged, so the tap reads as stuck (user, 2026-12-04). Settled by the user: the old list stays on screen until the new one is ready (never a blank list), and no skeleton flashes on every switch.

### Shared mechanics (every option)

- **Trigger:** the chip press itself, in the same handler where `ChoiceGroup` sets its local `picked` state (the small commit that starts the indicator spring). Never `onChange`: by then JS is about to block. Re-tapping the chip that is already selected starts nothing (`chooseFilter` ignores it too).
- **UI thread only:** the treatment is a shared value started from that handler: `withDelay(show-after, …)` on the UI thread. No JS timer, no `setState` while waiting, nothing that needs a JS tick. Any layer it shows (the progress line, the skeleton) is **always mounted** at opacity 0 with `pointerEvents="none"`, so showing it needs no React commit.
- **What is treated:** one wrapper around the content region under the header block (the list, or the empty state that replaces it). The top app bar and chip row are never dimmed. `DataError` is not a filter result and is not wrapped.
- **Show-after:** counted from the press. If the new list commits first, the scheduled show is cancelled and nothing is ever drawn. This is what keeps fast builds clean.
- **Release:** on the first commit that renders the new filter's list (a layout effect keyed on `filter`). A worklet compares the UI-frame time: not shown yet → cancel, nothing drawn; shown → hold until `shownAt + min-visible`, then play the option's out motion. The release is the landing: the new list is already in place under the treatment, and lifting the treatment is what brings it in. No row stagger, no row entrance (§4.9 stands).
- **Min visible:** once a treatment has started, it completes and stays at least this long, so a 160-200 ms wait never blinks.
- **Rapid taps:** taps made while JS is blocked are handled after the build, as a new pending cycle. A press that lands while a treatment is still shown or holding keeps it shown (no restart of show-after, no dip); it releases on the latest filter's commit. Springs retarget from where they are.
- **Scroll:** `chooseFilter` calls `scrollToOffset(0)` before the build renders, so the old list is at its top while pending (to be confirmed on device). The treatment covers that jump.
- **TalkBack:** unchanged: "Showing waist entries, 14 entries" is still the only announcement, spoken when the filter changes. No busy announcement: the wait is under 1 s, and the list cannot commit an `accessibilityState` while JS is blocked. Pending layers are hidden from accessibility (`importantForAccessibility="no-hide-descendants"`).
- **Contrast while pending:** dimmed text drops below 4.5:1 (A, C, D) for at most the wait plus the min-visible hold. Treated like a disabled state (exempt): the content is stale and not meant to be read in that moment.

### Option table

Thresholds are proposals; tune on device and change them in one place (DESIGN.md §4.3, after the pick).

| Option | What the user sees | Show-after / min visible | In | Out (landing) | Reduced motion | UI-thread cost |
|---|---|---|---|---|---|---|
| **A. Step back** (considered) | Old list fades back to 40%; new list rises to full strength under it | 150 / 250 ms | wrapper opacity 1 → 0.4, `spring-effects-default` | opacity 0.4 → 1, `spring-effects-default` | same values as `dur-quick` fades (`ease-standard`, `ReduceMotion.Never`) | one opacity |
| **B. Working line** (considered) | A 2 dp indeterminate line sweeps along the foot of the chip row; the list cuts over as today | 150 / 250 ms | line opacity 0 → 1, `spring-effects-default`; segment sweeps | line opacity → 0, `spring-effects-fast`; list swaps instantly | static full-width line (no sweep), `dur-quick` fade in and out | opacity + translateX on one small view |
| **C. Step back + working line** (chosen, user 2026-12-04) | A and B together: the list steps back (old), the line says "working"; new rows rise out of the dim | 150 / 250 ms | A and B start on the same frame | line out `spring-effects-fast` and list 0.4 → 1 `spring-effects-default`, same frame | A's fades + B's static line | A + B |
| **D. Soft focus** (blur look-alike, considered) | Old list fades to 55% and settles to 98% size from its top edge, reading as out of focus; new list grows back into focus | 150 / 250 ms | opacity 1 → 0.55 `spring-effects-default`; scale 1 → 0.98 `spring-spatial-default`, origin top centre | opacity → 1 `spring-effects-default`; scale → 1 `spring-spatial-default` | no scale; opacity as A (to 0.55) | opacity + scale; no blur |
| **E. Late skeleton** (considered) | Only past 200 ms: static skeleton bars, laid out like the rows (§9 sizes), fade in over the old list; the new list fades in from under them | 200 (the §5.16 rule) / 300 ms | skeleton layer (opaque `bg`, pre-mounted) opacity 0 → 1, `spring-effects-default` | skeleton opacity → 0, `dur-quick` (§5.16) | `dur-quick` both ways | one opacity on a static layer |

Option details:

- **B / C line:** sits on the bottom edge of the chip row's `space-2` padding (the boundary between header block and list), absolutely positioned, so nothing moves. Inset 16 (the gutter) each side, within the 640 column. Height `stroke-underline` (2 dp), `radius-full` ends. Track `line` (decorative); segment `on-accent-container`, the selected chip's own border colour (amber dark 10.8:1 on `bg`, Ink light 17.3:1), so it reads as "your selection is being applied". Segment 40% of the track, travels from fully off the left edge to fully off the right in 800 ms with `cubic-bezier(0.4, 0, 0.2, 1)`, looping while shown (new constant `pending-sweep`; this curve is new to the system, add it as `ease-sweep` if B or C is picked). At today's dev waits the user sees about one sweep.
- **A / C dim level:** 0.4 in both themes (checked in the mockup: readable as "still there", clearly not current). If Android shows overlap artifacts at partial opacity (the sticky month header over rows), set `needsOffscreenAlphaCompositing` on the wrapper; implementer to verify.
- **D real blur:** not proposed. `expo-blur` on Android is experimental and costly over a live list; a Skia blur needs `makeImageFromView` exactly when JS is busy, and the async snapshot may only land after the wait. The mockup's "Real blur" checkbox exists only to compare the look-alike against the real thing.
- **E skeleton:** the layer reuses `Skeleton` (§9: header bar 120 × 12, rows with 96 × 20, 56 × 14 and 72 × 14 bars, `surface-sunken`, `radius-full`), mounted permanently under the header block at opacity 0. Because the list is at its top, the bars line up with the old rows. **Override variant (not recommended):** a shimmer band on the bars (highlight `text` at about 6% over `surface-sunken`, 1100 ms linear sweep, off under reduced motion). It breaks DESIGN.md §5.16 "no shimmer" and §4.9; picking it means editing both.

### Recommendation

**C. Step back + working line.** The user's complaint is that nothing says "loading". Dimming alone (A) says "this is old" but can read as disabled; the line alone (B) says "working" but leaves stale rows at full strength right under it. Together they answer both questions with two opacity changes and one 2 dp sweep, all on the UI thread, with no new surface and no blur. It reads as Material (Android's own indeterminate line), keeps History a calm ledger, and in a fast release build it never appears at all. If the line feels like too much on device, A is the fallback: delete the line and keep everything else.

Motion gate (find-animation-opportunities): filter chips are tapped a few times per History visit, not hundreds of times a day. The purpose is state indication (a slow tap would otherwise read as broken). It only exists when the wait passes 150 ms, so fast builds get zero motion. Under the 300 ms UI budget except the hold, which is the min-visible rule doing its job.

Rejected:
- Old rows slide or fade out while new rows fade up in a stagger: §4.9 (no History row entrances); adds 200+ ms to every switch, even fast ones; a scanning control.
- A spinner inside the selected chip: changes the chip's width (layout shift) or crowds a 32 dp chip.
- A JS-driven progress count or timer: JS is blocked.
- A skeleton on every switch: settled by the user (no flash).

### Open (must not be decided by the implementer alone)

- Settled: option C (user, 2026-12-04). Below the show-after the filter change is still the instant swap of §8.
- Touches on the treated old list: a tap that lands during the wait is handled after the build, when the row under the finger may be a different entry. Proposal: the wrapper ignores touches while a treatment is shown (`pointerEvents` in the animated style on the UI thread; built that way, to be confirmed on device).
- Thresholds (150 / 250 ms; skeleton 200 / 300 ms) are first values, chosen against today's 410-570 ms dev waits and the ~100 ms release target. Tune on device in a release build.
