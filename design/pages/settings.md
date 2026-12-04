# Settings

Phase 2 (brief: `docs/superpowers/specs/2026-12-02-settings-design.md`). This rewrite replaces the older v1 Settings spec in full. Waist, steps and the About footer are **not** part of this screen yet. Later features each add their own section using the parts in §4. They must not restructure the screen. The Backup section (export, import, the export celebration) is specified in §14 (brief: `docs/superpowers/specs/2026-12-03-backup-design.md`). The Goal section's second row, **Waist** (waist goal), is specified in §15 (brief: `docs/superpowers/specs/2026-12-03-waist-design.md`). The steps feature adds a third Goal row, **Daily steps**, and the daily steps target sheet: §16.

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
│ Waist               Lose to 34.6 in  ›  │  list row 56, waist goal (§15)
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

Order is fixed: Appearance, Units, Goal, Backup (§14). Later features insert their sections **between Goal and Backup** (Waist and Steps adds rows or sections). Backup is always the last section; only the About footer may sit below it. No placeholder is drawn for them now.

## 4. Components

| Element | Component (DESIGN.md) | Content / props |
|---|---|---|
| Top app bar | Top app bar §5.3 | Leading title "Settings" (`title-lg`, header). No trailing action. Fill `bg`, `surface` when content scrolls |
| Section header | **Section header §5.20 (new)** | "Appearance", "Units", "Goal". Role header |
| Theme picker | Choice group §5.18, variant `fill`, 3 items | System / Light / Dark. Group label "Theme". Always one selected (default System). Selecting changes the theme and may play the reveal (§8) |
| Units picker | Choice group §5.18, variant `fill`, 2 items | kg, cm / lb, in. Group label "Units". Always one selected (default kg, cm) |
| Goal row | List row §5.14, **Settings variant (new)**, one line | Label "Weight". Trailing: value (`body` tnum, `text-secondary`) + `chevron-right` `icon-sm` 20 `text-secondary`, gap `space-2`. Opens the existing goal sheet (`design/pages/goal-sheet.md`) over Settings: "Set a goal" when no goal exists, "Edit goal" otherwise |
| Waist goal row | List row §5.14, Settings variant, one line (§15) | Label "Waist". Same trailing value + chevron. Opens the goal sheet with `metric: 'waist'` (goal-sheet.md §14) |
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
| M1 | **Theme reveal** (DESIGN.md §4.12) | Theme item selected **and** the effective theme changes (dark ↔ light) | Full-window snapshot of the old theme on top. A circular hole, centred on the tapped item, grows from radius 0 to the farthest window corner + `reveal-overscan` (24 dp); the new theme shows through the hole. The overlay is removed on the frame the radius passes the farthest corner (about 510 ms), without waiting for the spring tail | `spring-reveal` | 0 after the snapshot is on screen (snapshot target < 100 ms) | **Instant switch**, no overlay |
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
- **Focus order:** Settings → Appearance → Theme group (System, Light, Dark) → Units → Units group (kg, cm; lb, in) → Goal → Goal row (Weight) → Waist row (§15) → Backup → navigation bar (Dashboard, Settings).
- **Theme group:** `radiogroup` labelled "Theme". Radios: "System, matches your phone", "Light", "Dark", each with checked state. TalkBack reads e.g. "Dark, radio button, checked, 3 of 3".
- **Units group:** `radiogroup` labelled "Units". Radios: "kg, cm. Kilograms and centimetres" / "lb, in. Pounds and inches". The visible text comes first, so the accessible name contains the visible label (WCAG 2.5.3, Voice Access). Checked state is exposed.
- **Goal row:** one focusable element, role `button`. Label "Weight goal, lose to 78.0 kilograms" / "Weight goal, gain to 180.8 pounds" / "Weight goal, maintain 80.0 kilograms" / "Weight goal, not set". Hint "Edit goal" (goal set) / "Set a goal" (not set). The chevron is decorative (hidden).
- **Reveal origin:** the circle grows from the centre of the item that became selected, whether it was chosen by touch, TalkBack double-tap, Switch Access or a keyboard (Enter/Space). The origin is that item's layout centre in window coordinates, never the last touch point. Focus stays on the selected item through the reveal. The reveal is not announced: the radio's new checked state is the announcement.
- **Touches during the reveal** are blocked (about 510 ms). TalkBack focus is not moved.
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
| Goal row labels | Weight · Waist (§15) |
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
- Design call: the reveal uses `spring-reveal` (stiffness 75, settles ≈ 600 ms; was `spring-spatial-slow`, slowed 2× on 2026-12-04), from radius 0 to the farthest corner + 24 dp. The overlay is removed when the radius passes the corner (about 510 ms), and the indicator jumps under the overlay instead of sliding.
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

---

## 14. Backup (export, import, celebration)

Brief: `docs/superpowers/specs/2026-12-03-backup-design.md` (product decisions fixed there: remembered folder, merge import, one JSON file, celebration after every export and every import (user decision 2026-12-03, replacing the earlier no-import-celebration non-goal), no undo after import). This part only adds the Backup section, its flows and the celebration. Sections §1–§13 are unchanged.

### 14.1 Summary

- **Job:** keep years of history safe. Export a copy to a folder the user picked; bring a copy back.
- **Audience and scene:** the owner, now and then (a "safety copy" every few weeks, a new phone once in years). Calm Settings visits; the export is the one moment the app throws a party.
- **Mode:** Operate for the section and the import flow. The celebration is a deliberate Experience moment inside an Operate app, allowed by the named exception in DESIGN.md §4.13.
- **Primary action:** none on the Settings screen (still no amber button there). Inside the celebration, the one `filled` button "Nice!".
- **Design source:** `design/DESIGN.md` (§5.14 Settings row incl. its two-line and busy states, §5.20 Section header, §5.12 Dialog incl. the one-action alert variant, §5.13 Snackbar, §5.11 overlay host, §4.13 Backup celebration, §4.11 tokens).
- **Platform:** Android phone, portrait, dark (reference) and light.

### 14.2 Direction

The section looks like the rest of Settings: three quiet rows, no icons, no cards. Errors explain themselves in the app's plain voice and always say that nothing was changed. The export is the reward: the screen fills with the background, a solid green check disc lands, and a burst of the logo's own shapes (round-capped strokes and dots) in amber, mint and green flies out from behind it while the counts of what was saved run up. It is loud once, then it waits for "Nice!". The confetti shapes are the logo's stroke and dot, so the party is Tracker's own, not a stock confetti cannon.

### 14.3 Layout (Backup section)

Appended below the Goal section (§3 sketch continues):

```
│ Goal                                    │
│ Weight             Lose to 172.0 lb  ›  │  one-line row 56
│                                         │  space-8
│ Backup                                  │  section header (caption, text-secondary)
│ Export data                             │  two-line row, min 72 (no chevron)
│ Saves a copy to your folder             │    second line body-sm text-secondary
│ Import data                          ›  │  two-line row, min 72
│ Restore from a backup file              │
│ Backup folder             Download   ›  │  one-line row 56 (value + chevron)
├─────────────────────────────────────────┤
│              navigation bar             │
```

- Header → first row: 0 (§5.20). Rows stack with no gap and no dividers, like the Goal row.
- Settings content height at 1.0× grows to about 610 dp; it still fits without scrolling on a 412 × 915 phone and scrolls on shorter ones.
- The brief's sketch writes "BACKUP"; the header is "Backup" (sentence case, DESIGN.md §2).

### 14.4 Components (Backup section)

| Element | Component (DESIGN.md) | Content / props |
|---|---|---|
| Section header | Section header §5.20 | "Backup" |
| Export row | Settings row §5.14, **two-line with description** | Label "Export data"; description "Saves a copy to your folder"; no trailing value; **no chevron** (it acts at once, opens nothing) |
| Import row | Settings row §5.14, two-line with description | Label "Import data"; description "Restore from a backup file"; no value; chevron |
| Folder row | Settings row §5.14, one line | Label "Backup folder"; value = folder name or "Not set"; chevron |
| Import confirm | Dialog §5.12 (two actions) | §14.8 |
| Import error | **Dialog §5.12, alert variant (new: one action)** | Title, body, one `text` button "OK" (§14.8) |
| Snackbars | Snackbar §5.13 | Export errors, folder lost, import write failure (§14.11) |
| Celebration | **Backup celebration (new, DESIGN.md §4.13 / §5.21)**, export and import variants | §14.9 |

`SettingsRow` needs two additions (recorded in DESIGN.md §5.14): an optional `description` (the second line under the label) and a `busy` state. No leading icons: the Settings direction (§2) keeps the list icon-free, and the labels name the actions.

Chevrons only on rows that open something: Import (file picker) and Backup folder (folder picker). Export has none because it saves at once (user decision, 2026-12-03).

### 14.5 Typography and colour

| Element | Token | Colour |
|---|---|---|
| Row labels | `body` | `text` |
| Row descriptions | `body-sm` | `text-secondary` |
| Folder value, "Not set" | `body` | `text-secondary` |
| Busy spinner | 20 dp indeterminate | `text-secondary` |
| Dialog title / body | `title-lg` / `body-sm` | `text` / `text-secondary` |

Celebration type and colour: §14.9.

### 14.6 States (Backup section)

| State | Export row | Import row | Folder row |
|---|---|---|---|
| **No folder** | as sketched | as sketched | value "Not set" |
| **Folder set** | as sketched | as sketched | value = folder name, e.g. "Download" |
| **Export running** (after the folder is known, until the write resolves) | the trailing 20 × 20 slot (empty on Export) shows the 20 dp spinner **only if it runs longer than 200 ms** (DESIGN.md §5.16 threshold); `accessibilityState.busy` | presses ignored | presses ignored |
| **Import reading** (file picked, reading and validating) | presses ignored | spinner after 200 ms, busy | presses ignored |
| **Import writing** | presses ignored | presses ignored | presses ignored (the confirm dialog is `busy`, §14.8) |
| **A system picker is open** | — (the app is covered) | — | — |

Rules:
- One backup operation at a time. While one runs, the other two rows ignore presses: no ripple, no scale (`Pressable` disabled) but **no colour change**: an operation lasts well under a second, and greying three rows for that long reads as flicker. TalkBack hears `disabled` on them.
- The spinner sits in the trailing 20 × 20 slot (replacing the chevron on Import), so nothing shifts. It appears and disappears with no fade (DESIGN.md §4.9: no motion on loading beyond its own rotation).
- Folder value overflow: never truncated. A long name moves the value to line 2 (§5.14 overflow rule).
- Folder name: show the last segment of `Directory.name` (text after the last `/` or `:`), so `primary:Download` shows "Download". ASSUMPTION: what `.name` returns is still to be checked on the phone (brief "To check on the phone"). If the result is empty, show "Folder set".

### 14.7 Export flow

```
Tap Export data
 ├─ no folder stored ─► folder picker ─┬─ cancel ─► nothing
 │                                     └─ picked ─► store, folder row value updates ─► continue below
 ├─ folder stored but gone (directory.exists false)
 │      ─► snackbar "Can't find your backup folder. Pick it again." ─► 800 ms ─► folder picker
 │             ├─ cancel ─► nothing more (the snackbar finishes its 4 s)
 │             └─ picked ─► store, continue below
 └─ write the file ─┬─ success ─► celebration (§14.9)
                    └─ any failure ─► snackbar "Couldn't save the backup. Try again, or pick another folder."
```

- The 800 ms before the picker reopens lets the snackbar be seen before the system picker covers the app.
- A picked folder continues the export the user asked for: no second tap.
- Every picker failure is treated as cancel (`pickDirectoryAsync` throws on cancel and the two cannot be told apart).
- A visible snackbar (e.g. "Goal cleared" with Undo) is dismissed when the celebration opens, as when a sheet opens (DESIGN.md §5.13).
- Folder row tap: picker; cancel = nothing; picked = stored, the value crossfades (out `spring-effects-fast`, in `spring-effects-default`, delay 0 after the picker returns), polite announcement "Backup folder: Download." No export.

### 14.8 Import flow

```
Tap Import data ─► file picker (application/json)
 ├─ cancel (or picker throws) ─► nothing
 └─ file ─► read + validate (row spinner after 200 ms)
       ├─ bad ─► error dialog (alert variant, one "OK"), nothing changed
       └─ good ─► confirm dialog "Import backup?"
              ├─ Cancel / Back ─► dialog closes, nothing changed
              └─ Import ─► dialog busy ─► one transaction
                     ├─ committed ─► dialog exits ─► theme + units apply, data reloads ─► celebration (§14.9)
                     └─ failed (rolled back) ─► dialog exits ─► snackbar "Couldn't import the backup. Nothing was changed."
```

**Bad file: error dialog, not a snackbar.** The user chose a file on purpose and needs to read why it failed and what to do next; a 4 s snackbar can vanish first (ui-ux guidance: errors on a deliberate action stay until dismissed). One title for every reason, the body names it:

| Reason | Title | Body |
|---|---|---|
| `too-big` (> 5 MB) | Can't import this file | It's too big to be a Tracker backup. Nothing was changed. |
| `not-json` | Can't import this file | Tracker can't read this file. It may be damaged, or not a backup. Nothing was changed. |
| `not-backup` | Can't import this file | This isn't a Tracker backup. Backups are named like tracker-backup-2026-12-03.json. Nothing was changed. |
| `newer-version` | Can't import this file | This backup was made by a newer version of Tracker. Update the app, then try again. Nothing was changed. |
| `invalid` | Can't import this file | Some entries or settings in this backup aren't valid, so Tracker can't use it. Nothing was changed. |
| read failure (`file.text()` throws) | Can't import this file | Tracker couldn't open this file. Try again, or pick another file. Nothing was changed. |

The example file name in `not-backup` uses today's local date. Button "OK" (`text` button), Back = OK. Focus returns to the Import data row.

**Confirm dialog.** Dialog §5.12, two `text` actions: "Cancel" and "Import" (not `filled-danger`: a merge is not a deletion; the body says what gets replaced). The body is one string with paragraphs separated by one blank line (`\n\n`), built by a pure helper:

```
Import backup?

Backup from Tue 24 Nov 2025: 365 weigh-ins, 52 waist and 340 step days.

12 of your entries will be replaced by the file's values. Your other entries stay.

Your theme, units and goal will be replaced too.

                                        Cancel    Import
```

Paragraph 1, the file:
- Date = the local calendar date of `exportedAt`: "today", "yesterday", otherwise `formatDayShort` ("Tue 24 Nov"), plus the year when it is not the current year ("Tue 24 Nov 2025").
- Counts in fixed order weight, waist, steps; **types with 0 entries are left out**. Joined with ", " and " and " before the last: "365 weigh-ins", "365 weigh-ins and 340 step days", "365 weigh-ins, 52 waist and 340 step days". Singular: "1 weigh-in", "1 waist", "1 step day". Numbers with grouping ("3,650").
- No entries at all: "Backup from today: settings only, no entries."

Paragraph 2, what gets replaced. N = file entries whose `(type, date)` already exists on the phone (entries, not calendar days: a phone weight and a file steps entry on the same day do not collide):
- N ≥ 2: "12 of your entries will be replaced by the file's values. Your other entries stay."
- N = 1: "1 of your entries will be replaced by the file's value. Your other entries stay."
- N = 0 and the file has entries: "None of your entries will be replaced. The file's entries are added."
- The file has no entries: paragraph 2 is left out.

Paragraph 3, always: "Your theme, units and goal will be replaced too."

Busy (after Import): the Import button shows its spinner (width locked, DESIGN.md §5.1), Cancel is disabled, and **Back and scrim taps are ignored** while busy (a running transaction cannot be cancelled). `Dialog` must guard `onCancel` while `busy`.

**After a committed import** (in this order):
1. The dialog exits (`spring-effects-fast`, ≈ 105 ms).
2. On its exit frame: theme and units apply **instantly** (no theme reveal, brief), preferences and tracker data reload. The Theme and Units indicators jump (no slide: the whole palette may flip on the same frame). The Goal row value crossfades if it changed (M8 values, delay 0). Dashboard values change while off screen, so nothing rolls there.
3. The import celebration opens (§14.9), in the restored theme from its first frame. It replaces the old result snackbar; the counts come from the backup file, with the same count rules as the dialog. A visible snackbar is dismissed first.
4. After the celebration closes, focus returns to the Import data row.

### 14.9 The backup celebration (export and import)

**Import variant** (same layout, confetti, count-up, timeline, reduced motion, Back and button as export; only these differ):
- Copy: headline "Data restored!", sub-line "Your progress is back.", counts from the backup file, no entries: "Your settings are restored.", button "Nice!".
- Icon: the same 112 dp `positive` disc and the same 8 dp round-capped, round-joined `bg` stroke, drawn by the same trim timing, but the stroke is a counter-clockwise "restore" arrow: an arc of radius 25 around the disc centre (56, 56) with a gap at the lower-left, and the arrowhead at the arc end (lower-left). The arc draws round first, the arrowhead last.
- Theme, units and data apply before it opens, so it plays in the restored theme from its first frame (no theme reveal).
- Focus returns to the Import data row on close (the Export data row after an export).

The rest of this section describes the export celebration; the import variant reuses it.

Full-window overlay rendered through `<Overlay modal>` (DESIGN.md §5.11 host, above the navigation bar and the snackbar, below the theme reveal). Mounts on the frame the file write resolves (import: after theme and data apply).

**Layout** (412 × 915 dp reference; all dp):

```
┌ status bar (transparent, over bg) ──────┐
│                                         │
│                                         │
│                 ⬤ ✓                     │  check disc 112 Ø, positive fill, check in bg colour
│                                         │  space-8 (32)
│            Data backed up!              │  display 40/48 600, text, centred
│                                         │  space-2 (8)
│          Your progress is safe.         │  body 16/24, text-secondary, centred
│                                         │  space-6 (24)
│ 365 weigh-ins · 52 waist · 340 step days│  title 16/24 600 tnum; " · " in text-secondary
│                                         │
│                                         │
│ ┌─────────────────────────────────────┐ │
│ │                Nice!                │ │  Button filled 48, full column width
│ └─────────────────────────────────────┘ │  space-6 + bottom system inset
└─────────────────────────────────────────┘
```

- **Backdrop:** full window, edge to edge (behind status bar, navigation bar and gesture area), opaque `bg`. It hides Settings and the navigation bar completely, so the moment owns the screen. No gradient, no blur, no scrim tint.
- **Column:** horizontal padding `space-6` (24), content max width 400, centred.
- **Stack** (disc, headline, sub-line, counts): centred vertically in the space between the top inset and the button's top edge minus `space-6`, then raised 24 dp (optical centre).
- **Check disc:** 112 dp circle, fill `positive`. Check mark: one path, round caps and joins, stroke 8 dp, colour `bg` (Ink on dark, Paper on light), points in disc coordinates (35, 57) → (50, 72) → (77, 44). Contrast of the check on the disc: 9.9 dark / 5.0 light. Hidden from TalkBack.
- **Headline:** "Data backed up!" `display` (40/48, 600, -0.02 em), `text`, `maxFontSizeMultiplier` 1.3 (DESIGN.md §2). Wraps to two centred lines on narrow phones; never truncated.
- **Sub-line:** "Your progress is safe." `body`, `text-secondary`.
- **Counts line:** `title` (16/24, 600) in `text`, tabular figures; separators " · " in `text-secondary`. Types with 0 entries are left out; singulars "1 weigh-in", "1 waist", "1 step day". No entries at all: the line reads "Your settings are saved." (no count-up). When the line (measured with the **final** values) does not fit the column, the counts stack one per line, centred, without separators, `space-1` apart.
- **No layout shift during the count-up:** each number sits in a box as wide as its final string (tabular figures), right-aligned, so the line never reflows while digits are added.
- **Button:** "Nice!" `filled` (`accent` / `on-accent`), full column width, pressed `press-scale-wide` + shape morph (§5.1). The one amber fill on the screen.
- **Large font:** if the content no longer fits (about 1.8× on 360 dp), the stack scrolls and the button stays pinned at the bottom.

| Region | Dark | Light |
|---|---|---|
| Backdrop | `bg` (Ink) | `bg` (Paper) |
| Disc / check | `positive` (#34D399 family) / `bg` | `positive` (deep green) / `bg` |
| Headline, counts numbers and labels | `text` | `text` |
| Sub-line, separators | `text-secondary` | `text-secondary` |
| Button | `accent` / `on-accent` | `accent` / `on-accent` |
| Confetti | `accent` 35%, `data` 30%, `positive` 20%, `text` 15% | `now-dot` 30%, `data` 30%, `positive` 25%, `accent` 15% |

Light confetti leans on the deep variants (mint and bright amber are near-invisible on Paper, DESIGN.md §1.3); `accent` stays at 15% for warmth. Confetti is decoration with no contrast duty.

**Confetti** (one Skia `Canvas` between backdrop and content, so pieces fly out from **behind** the disc and never cross the headline on top of it; one clock, closed-form positions per piece, no per-frame React state; random values drawn once at mount):

| Property | Value |
|---|---|
| Pieces | 80 in one burst. No second burst: the count-up is the second beat |
| Shapes (from the logo) | 50 **strokes**: round-capped segments 12 × 4 dp; 30 **dots**: circles 7 dp. Each size × random 0.75–1.25 |
| Origin | the disc centre, each piece offset by a random point within 24 dp (hidden behind the disc at spawn) |
| Start | t = 140 ms (timeline below) |
| Initial velocity | direction uniform 0–360°, speed uniform 600–1300 dp/s, then vy −= 300 dp/s (upward lift) |
| Gravity | g = 1200 dp/s² (down) |
| Drag | linear, k = 3 /s (terminal fall speed g/k = 400 dp/s: a paper flutter, not a drop) |
| Position (closed form) | x(t) = x0 + vx·(1 − e^(−kt))/k ; y(t) = y0 + (vy − g/k)·(1 − e^(−kt))/k + (g/k)·t |
| Rotation | start uniform 0–360°, spin ±(240–720)°/s (random sign), constant |
| Flutter (strokes only) | scaleY = cos(φ0 + ω·t), φ0 uniform 0–2π, ω uniform 8–14 rad/s (the strip flips like paper) |
| Lifetime | uniform 2000–2800 ms; opacity 1 → 0 linearly over the last 500 ms |
| End | the Canvas unmounts when the last piece's lifetime ends (≈ 2.94 s after mount) or on dismiss |

With these values the fastest upward pieces peak about 370 dp above the origin around 0.57 s and the burst spans the full screen width; most pieces have drifted below the button by 2.5 s.

**Timeline** (t = 0: the celebration mounts):

| t (ms) | Element | Motion | Token |
|---|---|---|---|
| 0 | Backdrop | opacity 0 → 1 | `spring-effects-default` (≈ 165 ms) |
| 60 | Disc | scale 0.4 → 1 + opacity 0 → 1 | `spring-spatial-default` / `spring-effects-default` |
| 140 | Confetti | burst (physics above) | `confetti` constants |
| 180 | Check stroke | path trim end 0 → 1 (draws left to right) | `spring-spatial-slow` (≈ 300 ms) |
| 240 | Headline | opacity 0 → 1 + translateY `entrance-rise` (8) → 0 | `spring-effects-default` / `spring-spatial-default` |
| 280 | Sub-line | same | same (+`stagger-entrance` 40) |
| 320 | Counts line | same entrance; numbers count 0 → final | count: `celebrate-count` 900 ms, `ease-standard`; all numbers land together at 1220 |
| 360 | Button | same entrance | same |

- Disc: no visible overshoot (DESIGN.md §4: no bounce anywhere); the pop comes from the 0.4 start scale and the confetti.
- Count-up: integer values only (floor during the run, exact final value), grouping separators appear as the number passes 1,000. Driven on the UI thread (e.g. animated text props), not React state. Not the Odometer: an odometer moves each digit once to its new value and never counts.
- Interaction is never blocked: "Nice!" and Back work from t = 0; a dismiss mid-entrance retargets every running motion to the exit.
- **No auto-dismiss.** It stays until "Nice!" or Back (TalkBack users need it to wait; the moment is the reward). No scrim tap (there is no scrim); taps on the backdrop do nothing.

**Exit** ("Nice!" or Back; Back commits straight to the exit, no predictive-back transform, like dialogs §5.12): the whole layer (backdrop, content, confetti) opacity → 0, `spring-effects-fast` (≈ 105 ms), no scale or slide; unmount at rest. Focus returns to the **Export data** row (import: the **Import data** row).

**Reduced motion:** no confetti. Backdrop and all content (disc with the check already drawn, text, final counts, button) fade in together, `dur-quick` (120 ms, `ease-standard`). Exit: `dur-quick` fade.

**System bars:** the backdrop is the screen's own `bg`, so status-bar and navigation-bar icon styles do not change (light icons in dark theme, dark in light). Content stays inside the safe areas; the backdrop extends behind both bars. The app's navigation bar is covered and hidden from TalkBack (modal layer).

**TalkBack:** the layer is `accessibilityViewIsModal`; Settings content and the navigation bar are hidden. On open, focus moves to the headline (role header), which reads "Data backed up!" (import: "Data restored!"); that read is the announcement (no extra `announce()`, which would double the speech). Swipe order: headline → sub-line → counts (one element, final values spoken, e.g. "365 weigh-ins, 52 waist measurements, 340 step days"; never the ticking values) → "Nice!" (role button, hint "Closes this screen"). Disc, check and confetti are hidden.

### 14.10 Accessibility (Backup section and flows)

- "Backup" is a header (`accessibilityRole="header"`). Focus order continues after the Goal row: Backup → Export data → Import data → Backup folder → navigation bar.
- Export row: role button, label "Export data, saves a copy to your folder". Hint: "Opens the folder picker first" when no folder is stored; none otherwise.
- Import row: role button, label "Import data, restore from a backup file".
- Folder row: role button, label "Backup folder, Download" / "Backup folder, not set". Hint "Change folder" / "Choose a folder". Chevrons hidden.
- Busy: the running row has `accessibilityState.busy`; the other two `disabled` (§14.6).
- Dialogs: focus to the title on open (§5.12). Confirm dialog Back = Cancel (ignored while busy). Error dialog Back = OK. Focus returns to the Import data row.
- Spoken counts (celebration counts): "weigh-ins", "waist measurements", "step days"; singular "1 weigh-in", "1 waist measurement", "1 step day".
- Announcements: folder picked "Backup folder: Download."; import and export result = the focused celebration headline
- Touch targets: rows ≥ 56 (two-line ≥ 72) full column width; "OK", "Cancel", "Import" 48; "Nice!" 48 × column width.
- Contrast: row text as §10; check on disc 9.9 / 5.0; headline `text` on `bg` 17.3 both themes; button 10.8.
- Reduced motion: §14.9; folder value swaps instantly.

### 14.11 UX copy

| Where | Copy |
|---|---|
| Section header | Backup |
| Rows | Export data · Saves a copy to your folder · Import data · Restore from a backup file · Backup folder · Not set |
| Folder lost (snackbar, 4 s, then picker after 800 ms) | Can't find your backup folder. Pick it again. |
| Export failed (snackbar, 4 s) | Couldn't save the backup. Try again, or pick another folder. |
| Import error dialog | Title "Can't import this file", bodies in §14.8, button "OK" |
| Confirm dialog | "Import backup?" · body per §14.8 · Cancel · Import |
| Import write failed (snackbar, 4 s) | Couldn't import the backup. Nothing was changed. |
| Celebration | Data backed up! · Your progress is safe. · 365 weigh-ins · 52 waist · 340 step days · Your settings are saved. (no entries) · Nice! |
| Import celebration | Data restored! · Your progress is back. · counts as export · Your settings are restored. (no entries) · Nice! |
| Announcements | Backup folder: Download. · (celebration: the focused headline) |

### 14.12 Motion (gate: find-animation-opportunities)

| # | Element | Frequency / purpose | Motion | Reduced motion |
|---|---|---|---|---|
| B1 | Export and import celebration | Rare (every few weeks); delight + success confirmation, the named exception | §14.9 | fade only, no confetti |
| B2 | Folder row value | Rare; prevents a jarring swap | crossfade, out `spring-effects-fast`, in `spring-effects-default` | instant |
| B3 | Dialogs (confirm, error) | Occasional; existing §5.12 motion | as §5.12 | `dur-quick` |
| B4 | Snackbars | existing §5.13 motion | as §5.13 | `dur-quick` |
| B5 | Row press | existing (M5 values) | `press-scale-wide` | ripple only |

Rejected:
- A theme reveal when an import changes the theme (brief: applies at once).
- Fading or greying rows while busy (sub-second; flicker).
- A second confetti burst, a pulsing ring, looping ambient motion, haptics.
- Auto-dismissing the celebration.

### 14.13 Assumptions and open decisions

- Design call: import validation errors use a one-action **dialog** (new alert variant of §5.12), not a snackbar, so the reason and the recovery stay until read. Export errors stay snackbars (brief).
- Design call: the "replaced" count is per entry (`type`, `date`), worded "entries", not "days".
- Design call: zero-count types are hidden in the dialog and the celebration; an empty backup reads "settings only" / "Your settings are saved." (export) / "Your settings are restored." (import)
- Design call: "52 waist" (user's example wording) on screen; TalkBack says "waist measurements".
- Design call: the check disc is solid `positive` with a `bg`-coloured check (a `positive-container` disc is invisible on light `bg`, 1.08:1).
- Design call: the celebration does not auto-dismiss and has no file name or folder line.
- Design call: after a lost-folder snackbar the picker reopens after 800 ms; a picked folder continues the export.
- Design call: no leading icons on the Backup rows (DESIGN.md §3.5 lists `download` / `upload`; not used, to keep Settings icon-free).
- ASSUMPTION: `Directory.name` returns something whose last `/` or `:` segment is the folder's display name (check on the phone).
- ASSUMPTION: export and import each finish in well under a second for ten years of data, so the 200 ms spinner rarely shows.
- Builder must not decide alone: adding a "last backup" line, a share option, an import undo, a different confetti palette, or auto-dismiss.

---

## 15. Waist goal row (Goal section)

Brief: `docs/superpowers/specs/2026-12-03-waist-design.md`. Adds one row to the Goal section and nothing else. Sections, order and the Backup section stay as they are. The sheet it opens is goal-sheet.md §14.

### 15.1 Placement and layout

Directly under the Weight row, inside the Goal section (not a new section; it is a goal). Rows stack with no gap and no divider, like the Backup rows.

```
│ Goal                                    │  section header
│ Weight             Lose to 172.0 lb  ›  │  list row 56
│ Waist               Lose to 34.6 in  ›  │  list row 56 (new)
│                                         │  space-8
│ Backup                                  │
```

Settings content grows by 56 dp (about 666 dp at 1.0×, from §14.3's 610). Phones that cannot fit it scroll; nothing else changes.

### 15.2 Component

List row §5.14, Settings variant, one line, identical to the Weight row: label `body` `text`, trailing value `body` tabular `text-secondary`, `chevron-right` 20 `text-secondary`, inset ripple shape, `press-scale-wide`. Tap opens `GoalSheet metric="waist"`: "Set a waist goal" when none is set, "Edit waist goal" otherwise.

**DECIDED (user, 2026-12-03): the label is "Waist", not "Target waist".** Under the header "Goal", the two rows then read as a pair, "Weight · Lose to 78.0 kg" and "Waist · Lose to 88.0 cm". "Target waist · Lose to 88.0 cm" says "target" twice and breaks the pattern. The brief's decision was the row's place and what it opens; the label was in its copy table, which the designer may change.

### 15.3 Value texts

Same rule as the Weight row (§11.1): the card tag's words without "Goal:", capital first letter, 1 decimal in the current unit.

| State | Metric | Imperial |
|---|---|---|
| Lose | Lose to 88.0 cm | Lose to 34.6 in |
| Maintain | Maintain 88.0 cm | Maintain 34.6 in |
| Not set | Not set | Not set |

A stored target with no direction (old data, old backups) reads as Lose. Longest value: "Maintain 250.0 cm" (17 characters), fits beside "Waist" at 360 dp with room to spare. At large font scale the row becomes two-line (§7): label on line 1, value on line 2.

### 15.4 Behaviour and motion

Same as the Weight row (§8.1, §8.2 M5–M9), with the waist sheet and waist copy:
- **Save:** the sheet closes; the row value crossfades (out `spring-effects-fast`, in `spring-effects-default`) at `delay-follow` 100. No snackbar. TalkBack: "Waist goal saved: lose to 88.0 centimetres." (current unit).
- **Clear goal:** the sheet closes; the value crossfades to "Not set" at 100; snackbar "Waist goal cleared" + Undo ("Undo clear waist goal") above the navigation bar at 200, held `snackbar-hold-action`.
- **Undo:** restores the previous direction and target in one transaction; the value crossfades back at 0 after the write resolves. TalkBack "Waist goal restored." Failure: snackbar "Couldn't undo. Your waist goal is still cleared." (4 s, no action).
- The snackbar belongs to the app (DESIGN.md §5.13): switching to the Dashboard keeps it and its Undo works there; the waist card's tag then fades back in (dashboard.md W7 d).
- **Unit change:** the value switches unit in place with no motion (§8.2 rejected list).
- **Reduced motion:** value swaps instantly; press is ripple only; snackbar `dur-quick` fade.

### 15.5 States

| State | What shows |
|---|---|
| Not set (default) | "Not set". Sheet opens as "Set a waist goal" |
| Lose / Maintain | value per §15.3. Sheet opens as "Edit waist goal" |
| No waist logged yet | Row unchanged. The sheet's helper reads "No waist logged yet." (goal-sheet.md §14.5) |
| Loading, database error | as the Weight row (§9) |

### 15.6 Accessibility

- One focusable element, role `button`. Label "Waist goal, lose to 88.0 centimetres" / "Waist goal, maintain 34.6 inches" / "Waist goal, not set". The name starts with the visible label "Waist" (WCAG 2.5.3). Hint "Edit waist goal" / "Set a waist goal". Chevron hidden.
- Focus order: Weight row → Waist row → Backup header.
- Focus returns to the Waist row when the sheet closes (it always exists).
- Touch target ≥ 56 tall, full row width.

### 15.7 UX copy

| Where | Copy |
|---|---|
| Row label | Waist |
| Row value | Lose to 88.0 cm · Maintain 88.0 cm · Not set (imperial: Lose to 34.6 in · Maintain 34.6 in) |
| Snackbars | Waist goal cleared [Undo] · Couldn't undo. Your waist goal is still cleared. |
| Announcements | Waist goal saved: lose to 88.0 centimetres. · Waist goal restored. |

---

## 16. Daily steps target (steps feature)

User decisions (2026-12-03): one target sheet, opened from a Settings row in the Goal section and from the Steps card's target meta on the Dashboard (`design/pages/dashboard.md` Steps slice); default 10,000; whole 1–100,000; stored with `saveTargetSteps`; no Undo, no reset-to-default, no haptics; units never affect steps. Sections §1–§14 are unchanged apart from the row added below.

### 16.1 Goal section, with the steps row

```
│ Goal                                    │  section header
│ Weight             Lose to 172.0 lb  ›  │  list row 56 (unchanged)
│ Waist               Lose to 34.6 in  ›  │  list row 56 (unchanged, §15)
│ Daily steps                  10,000  ›  │  list row 56 (new)
│                                         │  space-8
│ Backup                                  │
```

- The row sits directly under the Waist row (§15), no gap, no divider. Settings grows by 56 dp at 1.0×.
- Settings list row §5.14, one line. Label "Daily steps" (`body` `text`). Trailing value: the target with grouping, "10,000" (`body` tabular, `text-secondary`), then `chevron-right` 20. Always has a value (the default counts), so there is no "Not set".
- Overflow: "Daily steps" + "100,000" fits one line at 360 dp; at large font the value moves to line 2 (§5.14 overflow rule).
- Pressed: ripple + `press-scale-wide`, as the Goal row (M5). Opens the target sheet (§16.3) over Settings. Opening it dismisses a visible snackbar (DESIGN.md §5.13).
- After Save, the row value crossfades at `delay-follow` (100) after the sheet starts closing (out `spring-effects-fast`, in `spring-effects-default`; the M7 pattern). Reduced motion: instant. A unit change does nothing to this row.
- Accessibility: one element, role `button`, label "Daily steps target, 10,000 steps", hint "Edit target". The chevron is hidden. Focus order: Goal → Weight row → Waist row → Daily steps row → Backup.

### 16.2 Why one sheet, not a choice group or a stepper

The target is a free number in a wide range; presets would be a guess, and a +/− stepper would take dozens of taps for a real change. The goal sheet already sets a number the same way, so the target sheet is its twin with one field.

### 16.3 Target sheet

New composition: `TargetStepsForm` (tested directly, like `GoalForm`) inside a `TargetStepsSheet` wrapper (Bottom sheet §5.11). Rendered by whichever screen opens it, into that screen's overlay (Settings or Dashboard).

```
┌─────────────────────────────────────────┐
│                 ────                    │  drag handle
│ Daily steps target                 [✕]  │  title-lg + close, row 48
│                                         │  space-6
│             10000  steps                │  display-lg + unit (title 600, text-secondary)
│           ──────────────                │  underline 160
│   Your 7-day average is 8,105 steps.    │  space-2, helper (body-sm, centred)
│                                         │  space-6
│ [               Save                 ]  │  filled, full width
├────────────── keyboard ─────────────────┤
```

- Rhythm and padding as the log sheet: handle → 16 → title row (48) → `space-6` → input block (64 + 8 + 2) → `space-2` → helper (20, up to 2 lines) → `space-6` → Save (48). No field label: the title names the one field, as in the log sheet.
- **Input:** Numeric input §5.9, keyboard `number-pad`, max 6 digits, unit "steps". Prefilled with the current target as plain digits ("10000", the log sheet's `inputText` rule); placeholder when cleared: the current target. **Focused on open** with the caret at the end, so the keyboard rises with the sheet (the only thing to do here is type a number; the log sheet's edit pattern).
- **Helper (context):** "Your 7-day average is 8,105 steps." (the Steps card's stat, so the user can pick a target against their real level); with no steps in the last 7 days: "How many steps a day you aim for." Static while typing (no live preview).
- **Save:** `filled`, full width. Disabled while the field is empty. Spinner only if the write takes > 200 ms. Hardware Enter saves when enabled.
- No Clear, no reset to 10,000, no Delete.

Validation (on Save, then live after the first failed attempt, as the goal sheet):

| Input | Result |
|---|---|
| Empty | Save disabled (hint "Enter a target.") |
| `0` | Error "Enter steps between 1 and 100,000." |
| More than 100,000 (only by paste: max 6 digits) | same error |
| Not digits only (decimal, "10,000", letters: hardware keyboard or paste) | Error "Enter a whole number, like 10000." |
| Leading zeros ("08000") | Accepted as 8,000 |
| Same value as stored | Sheet closes; no write, no motion, no announcement |
| Valid and different | `saveTargetSteps`, sheet closes, the opener's screen updates (Settings: row crossfade; Dashboard: SP7.5) |
| Write fails | Sheet stays open, value kept, helper error "Couldn't save your target. Try again." |

Errors: helper in `danger` with `alert-circle` 16, underline `danger`, focus stays in the input, Save stays enabled (goal sheet rules).

Motion: the sheet's own (DESIGN.md §5.11; goal-sheet.md §8 rows 1–4 and 10–15, without the "Clear goal" parts). Nothing new. The keyboard rises with the open (row 2 applies, because the input is focused on open).

Accessibility:
- Modal; focus moves to the title on open, then the input holds keyboard focus. Focus order: title → Close → input (helper as hint) → Save.
- Input label "Daily steps target"; errors announced assertively ("Error: enter steps between 1 and 100,000.").
- After Save, polite announcement "Daily steps target saved: 12,000 steps." Unchanged: nothing.
- Focus returns to the control that opened the sheet: the Settings Daily steps row, or the Dashboard target meta. Both always exist.

### 16.4 Copy

| Where | Copy |
|---|---|
| Settings row | Daily steps · 10,000 (a11y "Daily steps target, 10,000 steps", hint "Edit target") |
| Sheet title | Daily steps target |
| Unit | steps |
| Helper | Your 7-day average is 8,105 steps. · How many steps a day you aim for. |
| Errors | Enter steps between 1 and 100,000. · Enter a whole number, like 10000. · Couldn't save your target. Try again. |
| Save, disabled hint | Save · Enter a target. |
| Announcement | Daily steps target saved: 12,000 steps. |

### 16.5 Assumptions

- ASSUMPTION: the sheet title "Daily steps target" and the row label "Daily steps" (the Goal section header already says "Goal").
- ASSUMPTION: the input is focused on open (unlike the goal sheet's edit mode), because the sheet has one field and a target always exists.
- ASSUMPTION: the helper quotes the 7-day average instead of a live preview of the `Goal hit` count.
- ASSUMPTION: an unchanged Save is silent (no announcement), as the goal sheet.
