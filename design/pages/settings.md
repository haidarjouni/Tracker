# Settings

Phase 2 (brief: `docs/superpowers/specs/2026-12-02-settings-design.md`). This rewrite replaces the older v1 Settings spec in full. Waist, steps, backup and the About footer are **not** part of this screen yet. Later features each add their own section using the parts in §4. They must not restructure the screen.

## 1. Summary

- **Job:** choose the theme, the units, and set or change the weight goal.
- **Audience and scene:** the owner, rarely. In the first days of use, again when a goal changes, sometimes at night to switch the theme. Calm, unhurried visits of a few seconds.
- **Mode:** Operate.
- **Primary action:** none dominant. Each section is its own small task, so the screen has **no amber `filled` button**. Amber appears only as selection (choice-group indicators, nav indicator).
- **Design source:** `design/DESIGN.md` (§5.18 Choice group, §5.14 List row, §5.20 Section header, §5.4 Navigation bar, §4.12 Theme reveal). Route `src/app/(tabs)/settings.tsx`.
- **Platform:** Android phone, portrait, dark (reference) and light.
- **Entry:** the Settings tab of the navigation bar, the only way in. The Dashboard top app bar gets no settings icon.

## 2. Direction

A short, quiet list on the background, built only from parts the app already has. The two choices are the goal sheet's Direction picker reused: outlined pills with one amber-container indicator that slides and squares its corners. So picking a theme feels like picking a goal direction. There are no cards or icons and only one chevron. One authored moment: when the theme changes, the new theme grows as a circle out of the option the user just tapped and covers the whole screen, bar included. Everything else on the screen is still.

## 3. Layout

Single scrolling column inside safe areas, edge-to-edge behind transparent system bars. Gutter `space-4`, content max width 640 centered. The navigation bar is fixed at the bottom. The scroll content ends with `space-12` padding plus the navigation bar height (80) plus the bottom inset.

```
┌ status bar (transparent) ───────────────┐
│ Settings                                │  top app bar 64, title-lg, no actions
│                                         │  space-4
│ Appearance                              │  section header (caption, text-secondary)
│                                         │  space-2
│ (  System  ) [▮  Light ▮] (   Dark   )  │  choice group fill, 3 items, 40 visual / 48 touch
│                                         │  space-8
│ Units                                   │  section header
│                                         │  space-2
│ (     kg, cm     ) [▮    lb, in    ▮]   │  choice group fill, 2 items
│                                         │  space-8
│ Goal                                    │  section header
│ Weight             Lose to 172.0 lb  ›  │  list row 56 (Settings variant, inset ripple)
│                                         │
├─────────────────────────────────────────┤
│        ▭                 [▮ ⚙ ▮]        │  navigation bar 80 + bottom inset
│    Dashboard             Settings       │
└─────────────────────────────────────────┘
(  ) unselected pill, 1 dp outline   [▮ ▮] selected: accent-container rect, radius-xs
```

Vertical rhythm, top to bottom:
- App bar (64) → `space-4` → first section header.
- Section header: one line of `caption` (16 tall), `space-8` above it except the first one.
- Header → choice group (48 touch row): `space-2`. The pill is 40 visual, so the visible gap is 8 + 4 = 12.
- Header → list row: 0. The row's own vertical centering puts the label 16 below the header, which matches the 12 visual gap above a choice group closely enough to read as one rhythm.
- Choice groups span the full column width (gutter to gutter). Item gap `space-2`, items equal width. At 360 dp each theme item is about 104 dp and each units item about 160 dp.
- The Goal row's pressable area runs from 8 dp to 8 dp inside the screen edges with 8 dp of inner padding. Its text therefore lines up with the 16 dp gutter, like the headers and choice groups (§4).

Total content height at 1.0× is about 360 dp, so Settings does not scroll on any phone at default font size. It scrolls only at large font scales.

Order is fixed: Appearance, Units, Goal. Later features append sections **below** Goal in their own order (Waist and Steps adds rows or sections; Backup and About come last). No placeholder is drawn for them now.

## 4. Components

| Element | Component (DESIGN.md) | Content / props |
|---|---|---|
| Top app bar | Top app bar §5.3 | Leading title "Settings" (`title-lg`, header). No trailing action. Fill `bg`, `surface` when content scrolls |
| Section header | **Section header §5.20 (new)** | "Appearance", "Units", "Goal". Role header |
| Theme picker | Choice group §5.18, variant `fill`, 3 items | System / Light / Dark. Group label "Theme". Always one selected (default System). Selecting changes the theme and may play the reveal (§8) |
| Units picker | Choice group §5.18, variant `fill`, 2 items | kg, cm / lb, in. Group label "Units". Always one selected (default kg, cm) |
| Goal row | List row §5.14, **Settings variant (new)**, one line | Label "Weight". Trailing: value (`body` tnum, `text-secondary`) + `chevron-right` `icon-sm` 20 `text-secondary`, gap `space-2`. Opens the existing goal sheet (`design/pages/goal-sheet.md`) over Settings: "Set a goal" when no goal exists, "Edit goal" otherwise |
| Goal sheet | Bottom sheet §5.11, existing | Unchanged, apart from unit-aware copy (§11.2) and the no-weight-yet copy (§9) |
| Snackbar | Snackbar §5.13 | "Goal cleared" + Undo; write failures (§11). Sits 16 dp above the navigation bar |
| Navigation bar | Navigation bar §5.4 | Settings selected |
| Theme reveal | Theme reveal §4.12 (overlay above everything) | Plays only when the visible theme changes |

Why a choice group and not the segmented range tabs (§5.7): DESIGN.md defines range tabs as a *mode switch for a view* with a neutral thumb, and a choice group as *picking a value*. Theme and units are stored values. The choice group already exists in code (`ChoiceGroup`, radio semantics, sliding indicator) and the goal sheet already uses it. Its selected state also passes 3:1 in both themes (a 1 dp `on-accent-container` border). The range-tab thumb on light is 2.6:1 against its track. One picker style for every stored choice keeps Settings and the goal sheet one tool.

Reusable parts for later worktrees (no new code shape needed to add a section): Section header (§5.20), Settings list row (§5.14, one- and two-line, trailing value, chevron), and Choice group `fill` (2 or 3 items).

## 5. Typography

| Element | Token | Colour |
|---|---|---|
| App bar title | `title-lg` | `text` |
| Section headers | `caption` | `text-secondary` |
| Choice labels | `label` | `text-secondary`; selected `on-accent-container` |
| Row label ("Weight") | `body` | `text` |
| Row value ("Lose to 172.0 lb", "Not set") | `body`, tabular figures | `text-secondary` |
| Navigation labels | `label` weight at 12/16 sp | per §5.4 |

Every text uses `font-sans` (Manrope) explicitly. Sentence case. No eyebrow labels: each section header names the controls directly under it.

## 6. Spacing and colour

Spacing per region: as §3. Colour roles (semantic tokens only):

| Region | Dark | Light |
|---|---|---|
| Screen, app bar at rest | `bg` (Ink) | `bg` (Paper) |
| App bar scrolled | `surface` | `surface` |
| Choice item, unselected | 1 dp `outline` border, label `text-secondary`, no fill | same tokens |
| Choice item, selected | indicator `accent-container` + 1 dp `on-accent-container` border (amber on dark amber), label `on-accent-container` | indicator `accent-container` (pale amber) + 1 dp `on-accent-container` border (Ink), label Ink |
| Goal row pressed | ripple `text` 12% in the inset `radius-sm` shape | same |
| Chevron, row value | `text-secondary` | `text-secondary` |
| Navigation bar | `surface` + top `stroke-hairline` `line`; indicator `accent-container` | same tokens |
| Snackbar | `inverse-surface` / `inverse-text` | same tokens |

No fills behind sections, no cards, no dividers between sections. Section headers and `space-8` are the only structure. Light theme uses no elevation on this screen (the snackbar keeps `elevation-2`).

## 7. Responsive behavior

- **Compact phones (360–599 dp):** as sketched. Wide windows (≥ 600 dp, navigation rail) are out of scope for this phase: the column stays 640 max, centered, and the bar stays a bottom bar.
- **Orientation:** portrait only.
- **Safe areas:** app bar below the status-bar inset. The navigation bar absorbs the bottom inset (its fill extends behind the gesture area). Content scrolls behind neither.
- **Font scale:**
  - Choice labels never truncate. When any label in a `fill` group would break inside a word, the group stacks its items vertically: full width, 48 touch / 40 visual each, gap `space-2`. The indicator then fades between items instead of sliding (DESIGN.md §5.18, stacked rule). "System" reaches this at about 1.5× on a 360 dp phone and about 1.8× on 412 dp. "kg, cm" / "lb, in" stay in one row up to 2.0×.
  - Goal row: when label and value no longer fit on one line, the row becomes two-line (min 72). The label is on line 1, the value on line 2 (`body`, `text-secondary`), and the chevron stays vertically centered. The value is never truncated.
  - Navigation labels scale with the system. The bar grows taller when they do; the indicator pill stays 64 × 32.

## 8. Interactions and motion

### 8.1 Interactive elements

| Element | Default | Pressed | Focus-visible | Disabled | Selected |
|---|---|---|---|---|---|
| Choice item (theme, units) | 1 dp `outline` pill, `text-secondary` | ripple + outline morphs to `radius-xs` + `press-scale` | 2 dp `focus` ring offset 2, follows shape | not used | indicator `accent-container` + 1 dp `on-accent-container` border, `radius-xs`, label `on-accent-container` |
| Goal row | label + value + chevron | ripple in the inset `radius-sm` shape + `press-scale-wide` | 2 dp `focus` ring inset, `radius-sm` | n/a | n/a |
| Navigation item | icon + label `text-secondary` | ripple bounded to the 64 × 32 indicator area, no scale | ring around the indicator area | n/a | indicator pill, icon `on-accent-container`, label `text` |
| Snackbar Undo | `inverse-text` label | ripple (`radius-xs`), no scale | ring | n/a | n/a |

Behaviour:
- **Theme:** selecting an item saves the setting and applies it at once, everywhere (screens, navigation bar, status and navigation bar icons, the Compose date picker). There is no confirmation and no snackbar. Tapping the selected item does nothing: no write and no reveal.
- **Units:** selecting saves and applies at once everywhere. The Goal row value switches unit in place, and the Dashboard, log sheet and goal sheet show and accept the new unit the next time they are seen. Stored data is never changed. There is no confirmation and no snackbar.
- **Goal row:** opens the goal sheet (same save, clear and Undo behaviour as on the Dashboard). Save closes the sheet, and the row value changes behind it. Clear goal closes the sheet: the row becomes "Not set" and the snackbar "Goal cleared" + Undo appears above the navigation bar. Undo restores the goal, and the row value returns.
- **Save failures (theme or units):** the write is local and is expected to succeed. If it fails, the previous choice comes back instantly (no reveal) and the snackbar shows (copy in §11).
- **Back:** from Settings, Back goes to the Dashboard tab (instant, no transition). With the goal sheet open it follows the sheet's rules (keyboard first, then predictive close). During a theme reveal, Back first ends the reveal (the overlay is removed on that frame), then acts normally.
- **Tab state:** Settings keeps its scroll position when the user leaves and returns. A visible snackbar with Undo survives a tab switch and its Undo still works (DESIGN.md §5.13).
- **Phone theme changes while System is selected** (scheduled dark mode, quick settings): the app follows instantly with no reveal. The user did not tap anything here, so there is no origin to grow from.

### 8.2 Motion

Gate (find-animation-opportunities): Settings is visited rarely, so it may carry one authored moment (the reveal). Everything high-frequency or merely informational stays still.

| # | Element | Trigger | Property | Token | Delay | Reduced motion |
|---|---|---|---|---|---|---|
| M1 | **Theme reveal** (DESIGN.md §4.12) | Theme item selected **and** the effective theme changes (dark ↔ light) | Full-window snapshot of the old theme on top. A circular hole, centred on the tapped item, grows from radius 0 to the farthest window corner + `reveal-overscan` (24 dp); the new theme shows through the hole. The overlay is removed on the frame the radius passes the farthest corner (about 250 ms), without waiting for the spring tail | `spring-spatial-slow` | 0 after the snapshot is on screen (snapshot target < 100 ms) | **Instant switch**, no overlay |
| M2 | Theme indicator during M1 | same | jumps to the new item under the overlay. The circle reveals it already in place, so the reveal is the only motion | none | — | instant |
| M3 | Choice indicator (units; theme when nothing visibly changes) | Selection change | translateX to the new item; labels and outlines swap colour per §5.18 | `spring-spatial-fast`; colours `spring-effects-default` (outgoing outline `spring-effects-fast`) | 0 | indicator jumps, colours instant |
| M4 | Choice item press | Press in / release | outline radius `radius-full` ↔ `radius-xs`; scale ↔ `press-scale` | `spring-effects-default`; `spring-spatial-fast` | 0 | ripple only |
| M5 | Goal row press | Press in / release | scale ↔ `press-scale-wide` | `spring-spatial-fast` | 0 | ripple only |
| M6 | Goal sheet | Open / close / drag / predictive back | as goal-sheet.md §8 | as there | — | as there |
| M7 | Goal row value | Goal saved or cleared in the sheet | text crossfade ("Not set" ↔ "Lose to 78.0 kg" ↔ "Gain to …") | out `spring-effects-fast`, in `spring-effects-default` | `delay-follow` (100) after the sheet starts closing | instant |
| M8 | Goal row value | Undo of "Goal cleared" | same crossfade back | same | 0 after the restore write resolves | instant |
| M9 | Snackbar "Goal cleared" + Undo | Clear goal | enter per §5.13 (above the navigation bar) | `spring-effects-default` + `spring-spatial-default` | 200 | `dur-quick` fade |
| M10 | Top app bar fill | Content scrolls past 0 / back (large font only) | colour `bg` ↔ `surface` | `spring-effects-default` | 0 | instant |

The reveal is meant to feel like the new light (or dark) spreading out from the user's finger: one decelerating stroke and no bounce. Clamping is not needed, because the 0.15% overshoot of ζ 0.9 falls beyond the screen corner.

When there is **no reveal** (theme selection is instant): Reduced motion is on; the effective theme does not change (System picked and the phone's theme equals the current one, or Light picked while System already showed light, and the reverse for Dark); or the snapshot fails (switch instantly and show nothing to the user). In the second case the indicator still slides (M3).

Rejected (do not build):
- Motion on unit change. The Goal row value just changes; a roll or crossfade would suggest the goal itself changed.
- Navigation tab switch animation. It is high frequency (DESIGN.md §4.9).
- Section entrance on opening Settings. The app opens it to act, not to watch.
- A crossfade instead of the reveal under Reduced motion. The user asked for an instant switch.
- Haptics (a non-goal this phase).

## 9. States

| State | What shows |
|---|---|
| **Defaults (first run)** | Theme: System selected. Units: kg, cm selected. Goal: "Not set" |
| **Goal set: lose** | Goal row "Lose to 78.0 kg" (imperial "Lose to 172.0 lb") |
| **Goal set: gain** | "Gain to 82.0 kg" (imperial "Gain to 180.8 lb") |
| **Goal set: maintain** | "Maintain 80.0 kg" (imperial "Maintain 176.4 lb") |
| **Goal not set** | "Not set" in `text-secondary`. Tapping opens the goal sheet as "Set a goal" |
| **Imperial** | Units "lb, in" selected. The goal value shows in lb with 1 decimal, converted from stored kg (1 lb = 0.45359237 kg) at display time. Nothing on this screen shows cm / in yet |
| **Light / Dark chosen, phone differs** | The app shows the chosen theme everywhere, including status and navigation bar icons. Only the splash (build time) follows the phone (DESIGN.md §3.6) |
| **Goal sheet opened from Settings with no weight logged yet** | The sheet cannot quote a 7-day average. Context helper: "No weight logged yet." Lose or gain preview with a valid target: "Log a weight to see how far you have to go." Maintain preview is unchanged ("Within 1.0 kg of 80.0 kg counts as on target."). Everything else as goal-sheet.md |
| **Goal cleared** | Row → "Not set" (M7). Snackbar "Goal cleared" + Undo above the navigation bar. After Undo the row returns to the previous value (M8). TalkBack "Goal restored." |
| **Undo failed** | Snackbar (no action, 4 s): "Couldn't undo. Your goal is still cleared." |
| **Theme or units write failed** | Previous choice restored, no reveal. Snackbar (no action): "Couldn't save the theme. Try again." / "Couldn't save the units. Try again." |
| **Loading** | None. Theme and units are read before the splash hides (same gate as migrations). The goal comes from the same in-memory source the Dashboard uses. ASSUMPTION: the goal is loaded by the time Settings first renders. If not, the row value is blank until it arrives (no skeleton) |
| **Database error** | ASSUMPTION: Settings shows the Dashboard's database error block (dashboard.md §9: "Couldn't open your data" + "Try again") in place of its content. The navigation bar stays |
| **Large font** | Stacked choice group and two-line row per §7 |

Overflow: the longest row value is "Maintain 881.8 lb" (17 characters). At 360 dp and 1.0× it fits on one line beside "Weight" with about 120 dp to spare.

## 10. Accessibility

- **Landmarks and headings:** "Settings" (app bar title), "Appearance", "Units" and "Goal" are headers (`accessibilityRole="header"`), so TalkBack heading navigation jumps section to section.
- **Focus order:** Settings → Appearance → Theme group (System, Light, Dark) → Units → Units group (kg, cm; lb, in) → Goal → Goal row → navigation bar (Dashboard, Settings).
- **Theme group:** `radiogroup` labelled "Theme". Radios: "System, matches your phone", "Light", "Dark", each with checked state. TalkBack reads e.g. "Dark, radio button, checked, 3 of 3".
- **Units group:** `radiogroup` labelled "Units". Radios: "kg, cm. Kilograms and centimetres" / "lb, in. Pounds and inches". The visible text comes first, so the accessible name contains the visible label (WCAG 2.5.3, Voice Access). Checked state is exposed.
- **Goal row:** one focusable element, role `button`. Label "Weight goal, lose to 78.0 kilograms" / "Weight goal, gain to 180.8 pounds" / "Weight goal, maintain 80.0 kilograms" / "Weight goal, not set". Hint "Edit goal" (goal set) / "Set a goal" (not set). The chevron is decorative (hidden).
- **Reveal origin:** the circle grows from the centre of the item that became selected, whether it was chosen by touch, TalkBack double-tap, Switch Access or a keyboard (Enter/Space). The origin is that item's layout centre in window coordinates, never the last touch point. Focus stays on the selected item through the reveal. The reveal is not announced: the radio's new checked state is the announcement.
- **Touches during the reveal** are blocked (about 250 ms). TalkBack focus is not moved.
- **Units change:** no extra announcement. The checked state is read. Values elsewhere are re-labelled in the new unit ("pounds", "pounds per week").
- **Goal sheet:** as goal-sheet.md §10. Focus returns to the Goal row on close (it always exists). After Save, announce politely "Goal saved: lose to 172.0 pounds." (in the current unit). After Clear, the snackbar live region reads "Goal cleared. Undo available.", and after Undo "Goal restored."
- **Behind sheets and dialogs:** while the goal sheet or a dialog is open, the Settings content **and the navigation bar** are hidden from TalkBack (`importantForAccessibility="no-hide-descendants"`).
- **Navigation bar:** `tablist`. Items are role `tab`, labelled "Dashboard" / "Settings", with selected state.
- **Touch targets:** choice items 48 tall and ≥ 100 wide; Goal row ≥ 56 tall; navigation items the full bar height × half the width; Undo 48.
- **Contrast** (DESIGN.md §1.3): `text-secondary` on `bg` 8.2 / 5.9; `on-accent-container` on `accent-container` 7.9 / 16.0; selected border on `bg` ≥ 3:1 in both themes (dark 10.8). The unselected `outline` pill border on `bg` is 4.3 on dark but **2.85 on light**, just under 3:1. No meaning depends on that border: the label text identifies each option, and the selected item carries the ≥ 3:1 cue. The goal sheet places the same border on white, where it reaches 3.1.
- **Reduced motion:** reveal off (instant), indicator jumps, no press scale or morph, snackbar `dur-quick` fade.
- **Font scale:** to 200% with no truncation (§7).

## 11. UX copy

### 11.1 Settings screen

| Where | Copy |
|---|---|
| Title | Settings |
| Section headers | Appearance · Units · Goal |
| Theme items | System · Light · Dark |
| Units items | kg, cm · lb, in |
| Goal row label | Weight |
| Goal row value, metric | Lose to 78.0 kg · Gain to 82.0 kg · Maintain 80.0 kg · Not set |
| Goal row value, imperial | Lose to 172.0 lb · Gain to 180.8 lb · Maintain 176.4 lb · Not set |
| Snackbars | Goal cleared [Undo] · Couldn't undo. Your goal is still cleared. · Couldn't save the theme. Try again. · Couldn't save the units. Try again. |
| Announcements | Goal saved: lose to 78.0 kilograms. · Goal saved: lose to 172.0 pounds. · Goal restored. |
| Goal sheet, no weight logged | No weight logged yet. · Log a weight to see how far you have to go. |

Value rule: the value uses the same words as the Dashboard goal meta, without its "Goal:" prefix and with a capital first letter. Lose and gain read "to <target>"; maintain reads "Maintain <target>". The target has 1 decimal in the current unit.

### 11.2 Imperial copy elsewhere (applies when units = lb, in)

Every weight shown or spoken switches unit: `kg` → `lb`, `kg/wk` → `lb/wk`, "kilograms" → "pounds", "kilograms per week" → "pounds per week". Values are converted from stored kg at display time, with 1 decimal. Deltas are computed in kg and then converted. Examples use 82.6 kg = 182.1 lb, 78.0 kg = 172.0 lb, 82.4 kg = 181.7 lb.

| Surface | Metric (today) | Imperial |
|---|---|---|
| Dashboard first run | Weight is in kg. | Weight is in lb. |
| Dashboard log card | Last: 82.6 kg, yesterday | Last: 182.1 lb, yesterday |
| Dashboard goal meta | Goal: lose to 78.0 kg | Goal: lose to 172.0 lb |
| Dashboard stats | 82.6 kg · 4.6 kg to go · −0.4 kg · −0.3 kg/wk | 182.1 lb · 10.1 lb to go · −0.9 lb · −0.7 lb/wk |
| Dashboard snackbars | Weight saved: 82.4 kg for yesterday | Weight saved: 181.7 lb for yesterday |
| Log sheet unit, helper | kg · Weight in kg | lb · Weight in lb |
| Log sheet input label (TalkBack) | Weight in kilograms | Weight in pounds |
| Log sheet range error | Enter a weight between 20 and 400 kg. | Enter a weight between 44.1 and 881.8 lb. |
| Log sheet number error | Enter a number, like 82.4. | Enter a number, like 181.7. |
| Log sheet conflict | You already logged 82.6 kg for this day. Saving replaces it. | You already logged 182.1 lb for this day. Saving replaces it. |
| Delete dialog body | Weight 82.4 kg for today will be removed. … | Weight 181.7 lb for today will be removed. … |
| Goal sheet unit, input label | kg · Target weight in kilograms | lb · Target weight in pounds |
| Goal sheet range error | Enter a target between 20 and 400 kg. | Enter a target between 44.1 and 881.8 lb. |
| Goal sheet number error | Enter a number, like 78.0. | Enter a number, like 172.0. |
| Goal sheet preview | 4.6 kg to go from your 7-day average of 82.6 kg. | 10.1 lb to go from your 7-day average of 182.1 lb. |
| Goal sheet maintain | Within 1.0 kg of 80.0 kg counts as on target. | Within 2.2 lb of 176.4 lb counts as on target. |
| Announcements | Weight saved: 82.4 kilograms for today. | Weight saved: 181.7 pounds for today. |

The maintain tolerances (0.5 kg weekly, 1.0 kg on target) are still compared in stored kg. Only their display converts (≈ 1.1 lb, 2.2 lb).

## 12. Flow

```
Dashboard ⇄ (navigation bar, instant) ⇄ Settings
                                          │
                                          └─ Goal row ──► Goal sheet (overlay, covers the bar)
                                                             ├─ Save → sheet closes, row value crossfades
                                                             └─ Clear goal → sheet closes, row "Not set",
                                                                snackbar "Goal cleared" + Undo above the bar
```

- Entry: the Settings tab. Exit: the Dashboard tab, or Back (→ Dashboard).
- Back on the Dashboard with nothing open exits the app (unchanged).
- The goal sheet opened from Settings returns to Settings.

## 13. Assumptions and open decisions

- Decided (brief, user 2026-12-02): scope is Appearance, Units and Goal only. Theme System / Light / Dark, default System, with a reveal from the tapped option. Units "kg, cm" / "lb, in". The Goal row opens the existing goal sheet. Two navigation tabs. Snackbars sit above the bar. No settings icon on the Dashboard.
- Design call: the pickers are Choice group `fill` (§5.18), not the range-tab segmented style (§5.7). Reasons in §4. The brief's "segmented control" is this component.
- Design call: the reveal uses `spring-spatial-slow`, from radius 0 to the farthest corner + 24 dp. The overlay is removed when the radius passes the corner (about 250 ms), and the indicator jumps under the overlay instead of sliding.
- Design call: no motion on unit change. The goal row crossfades after a goal save, clear or undo, mirroring the Dashboard's G2.
- Design call: Settings rows use an inset ripple shape (8 dp from the screen edges, `radius-sm`), because DESIGN.md allows no square corners.
- Design call: a `fill` choice group stacks vertically when a label would break inside a word at large font scale. This also applies to the goal sheet's Direction picker, and supersedes goal-sheet.md §7 "never two rows of items".
- ASSUMPTION: the goal sheet's copy when no weight is logged yet (§9). Phase 1 could only open the sheet from the weight card, so this case did not exist before.
- ASSUMPTION: theme and units writes are applied optimistically. On failure the old choice returns and a snackbar explains.
- ASSUMPTION: Settings shows the Dashboard's database error block when the database cannot be read.
- ASSUMPTION: tapping the already selected navigation tab does nothing (no scroll-to-top) this phase.
- DECIDED (orchestrator call 2026-12-02, user may override): the row label is "Weight", so the Goal section reads "Weight · Lose to 78.0 kg" now and "Target waist" joins it later.
- Open (user): a two-destination navigation bar is below Material 3's three-destination minimum. This is accepted for this phase by the brief; History makes it three.
- Builder must not decide alone: adding settings, icons in the pickers, a confirmation on unit change, or any placeholder for later sections.
