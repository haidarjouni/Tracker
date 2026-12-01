# Dashboard

## 1. Summary

- **Job:** answer "which way am I really trending?" in one glance, and log today's numbers in two taps.
- **Audience:** the owner (and people who clone the repo), daily, early morning beside the scale and again in the evening for steps. Often low light, one hand, short visits (10–30 s).
- **Mode:** Operate.
- **Primary action:** log today's weight (amber `filled` button in the log card until logged).
- **Design source:** `design/DESIGN.md` (tokens, components, chart grammar). Direction: `design/direction.md`.
- **Platform:** Android phone (portrait-locked in `app.json`). Route `src/app/index.tsx`.

## 2. Direction

The Dashboard is the logo at work: one round-capped mint trend line per metric, each ending on the amber now-dot a small gap after the line, exactly like the t's tail and its dot. Neutral cards, no tiles, no rings, no gradients. The only amber on screen is the one thing to do next (the Log button) and the now-dots marking "today" on each chart.

## 3. Layout

Single scrolling column inside safe areas, edge-to-edge behind transparent system bars. Gutter `space-4` (16). Cards stacked with `space-3` (12) gaps. Bottom padding `space-12` above the navigation bar. Content max width 640, centered.

Section order (fixed by the product spec; conditional cards collapse with no gap left behind):

1. Log-weight card (always; two states)
2. Waist prompt card (only when due)
3. Weight card (stats + range tabs + chart)
4. Steps today card
5. Steps card (stats + range tabs + chart)
6. Waist card (stats + range tabs + chart)

Compact phone (360–599 dp wide):

```
┌ status bar (transparent) ───────────────┐
│ [t• tracker]                        [+] │  top app bar 64
├─────────────────────────────────────────┤
│ ┌ Today's weight ─────────────────────┐ │
│ │ Last: 82.6 kg, yesterday            │ │  log card
│ │ [            Log weight           ] │ │  filled (amber)
│ └─────────────────────────────────────┘ │
│ ┌ Time to measure your waist ─────────┐ │  waist prompt (when due)
│ │ Last measured 9 days ago: 91.0 cm   │ │
│ │ [ Log waist ]                       │ │  tonal
│ └─────────────────────────────────────┘ │
│ ┌ Weight            Goal: lose to 78.0┐ │
│ │ 7-day average        To target      │ │
│ │ 82.6 kg              4.6 kg         │ │  stats row 1
│ │ vs last week         4-week rate    │ │
│ │ −0.4 kg              −0.3 kg/wk     │ │  stats row 2
│ │ [1W][1M][3M][1Y][All]               │ │  range tabs
│ │ Today · 82.4 kg · trend 82.6        │ │  readout row 32
│ │ 84 ─────────────────────────────    │ │
│ │     ·  ·`~-._ ·   ·                 │ │
│ │ 83 ──────────`~--.__ ·──────────    │ │  chart 184
│ │          ·      ·   `~--.._  •      │ │  ← line stops, gap, amber dot
│ │ - - - - - - - - - - - - Goal 78.0   │ │  (pinned label if far)
│ │ 2 Nov   9 Nov   16 Nov   23 Nov     │ │  x labels
│ └─────────────────────────────────────┘ │
│ ┌ Steps today ────────────────────[✎]┐ │
│ │ 6,240 of 10,000                     │ │
│ │ ━━━━━━━━━━━━────────────            │ │  progress 8 dp
│ └─────────────────────────────────────┘ │
│ ┌ Steps ──────────────────────────────┐ │
│ │ 7-day average  vs last week  Goal hit│ │
│ │ 8,105          +820          4 of 7  │ │
│ │ [1W][1M][3M][1Y][All]               │ │
│ │ Today · 6,240 steps · avg 8,105     │ │
│ │  ▮ ▮ ▯ ▮ ▯ ▮ ▯  - - - Target 10,000 │ │  bars + avg line
│ └─────────────────────────────────────┘ │
│ ┌ Waist ──────────────────────────────┐ │
│ │ Latest     vs previous   To target   │ │
│ │ 91.0 cm    −1.0 cm       3.0 cm      │ │
│ │ [1W][1M][3M][1Y][All]               │ │
│ │ Latest Mon 23 Nov · 91.0 cm          │ │
│ │  •───•───•────• gap •               │ │
│ └─────────────────────────────────────┘ │
├─────────────────────────────────────────┤
│  [▮ Dashboard]   History    Settings    │  navigation bar 80
└─────────────────────────────────────────┘
```

First viewport on a 412 × 915 dp phone: app bar, log card, and the weight card through its chart. On a 360 × 800 phone the chart's top half is visible.

Medium / expanded width (≥ 600 dp, foldables unfolded, tablets): navigation bar becomes a Material navigation rail (80 wide, same three destinations), content column stays max 640 and centers in the remaining width. No second column in v1.

## 4. Components

| Element | Component (DESIGN.md) | Content / props |
|---|---|---|
| Top app bar | Top app bar §5.3 | Leading: horizontal lockup (`tracker-horizontal-on-dark/-on-light.svg`, 24 dp tall), not tappable. Trailing: icon button `plus`, label "Log entry", opens log sheet (type weight, date today) |
| Log-weight card | Card §5.5 + Button `filled` §5.1 | State A (not logged today): title, sub-line, full-width `filled` "Log weight". State B (logged): title, value in `display` + unit, trailing icon button `edit-2` "Edit today's weight" |
| Waist prompt card | Card + Button `tonal` | Title, sub-line, `tonal` "Log waist" (left-aligned, hugs label). Opens log sheet type waist, date today |
| Weight card | Card + Stat row §5.6 + Range tabs §5.7 + Chart (line mode) §6 | Header row: title "Weight", trailing `caption` goal meta. Stats in a 2 × 2 grid (equal columns): row 1 lead `7-day average` (`headline`) + `To target` (`stat`); row 2 `vs last week` (`stat`, kg) + `4-week rate` (`stat`, kg/wk). Default range `1M` |
| Steps today card | Card + Progress bar §5.15 + Button `tonal` | Value `display` "6,240" + "of 10,000" (`title`, `text-secondary`), progress bar. Not logged: "Log steps" `tonal`. Logged: trailing `edit-2` "Edit today's steps" |
| Steps card | Card + Stat row + Range tabs + Chart (bars mode) | Stats: `7-day average` (lead, `headline`), `vs last week`, `Goal hit`. Default range `1M` |
| Waist card | Card + Stat row + Range tabs + Chart (line mode, points) | Stats: `Latest` (lead, `headline`), `vs previous`, `To target`. Default range `3M` (weekly cadence: `1M` shows only 4–5 points) |
| Snackbar | Snackbar §5.13 | After any save from this screen |
| Navigation bar | Navigation bar §5.4 | Dashboard selected |

No new components beyond those already added to DESIGN.md (top app bar, navigation bar, stat, range tabs, progress bar).

Chart specifics per metric (grammar in DESIGN.md §6):

| | Weight | Steps | Waist |
|---|---|---|---|
| Mode | line | bars | line |
| Marks | `data-raw` dots + `data` trend (7-day trailing mean) | `data-quiet` / `positive` bars + `data` 7-day average line on casing | `data` line through entries + 6 dp `data` points |
| Reference line | Goal (target weight), if set | Target (`target_steps`), always | Target waist, if set |
| Now-dot | On the trend line's latest day | On the average line at the latest day | On the latest entry |
| Readout (resting) | `Today · 82.4 kg · trend 82.6` (or `Latest Sat 28 Nov · …` if today has no entry) | `Today · 6,240 steps · avg 8,105` | `Latest Mon 23 Nov · 91.0 cm` |
| Readout (scrub) | `Mon 23 Nov · 83.0 kg · trend 82.9` | `Tue 24 Nov · 11,204 steps · Goal hit` / `· 3,900 below target` | `Mon 16 Nov · 92.0 cm` |
| Scrub snaps to | days with a weight entry | days with a steps entry | waist entries |

## 5. Typography

| Element | Token | Colour |
|---|---|---|
| Card titles ("Weight", "Today's weight") | `title` | `text` |
| Card meta ("Goal: lose to 78.0 kg") | `caption` | `text-secondary` |
| Card sub-lines ("Last: 82.6 kg, yesterday") | `body-sm` | `text-secondary` |
| Today's weight / steps value | `display` (tnum), unit `title` | `text` / unit `text-secondary` |
| Lead stat value | `headline` (tnum), unit `title` | `text` or `positive` |
| Other stat values | `stat` (tnum), unit `body-sm` 600 | `text` or `positive` |
| Stat labels and sub-labels | `caption` | `text-secondary` |
| Range tab labels | `label` | `text` selected / `text-secondary` |
| Readout row | `caption` for the date part, `body-sm` 600 tnum for values | `text-secondary` / `text` |
| Axis labels, goal label | `caption` tnum | `text-secondary` / `chart-goal` |
| Empty-state line inside a chart | `body-sm` | `text-secondary` |

## 6. Spacing and color

- Screen: `bg`. Cards: `surface`, `radius-card`, padding `space-5`.
- Inside a metric card, vertical rhythm: header row (48) → `space-2` → stats row → `space-5` → range tabs (48 touch) → `space-3` → readout row (32) → plot (184) → `space-1` → x labels (16).
- Log card: title → `space-1` → sub-line → `space-4` → button.
- Steps today card: title row (48) → value → `space-3` → progress bar → (button: `space-4` above).
- Colour roles in use: `accent` (Log weight button only), `now-dot`, `data`, `data-raw`, `data-quiet`, `positive`, `chart-goal`, `line` (gridlines), `text`, `text-secondary`, `surface-sunken` (tabs track, tonal buttons, progress track).
- Light theme: identical layout, light token values; cards white on Paper with no shadow.

## 7. Responsive behavior

- Compact (< 600 dp): as sketched. Charts use the full card width. 360 dp phones: stat row columns are ~100 dp each; values fit at `stat` 20 sp up to "−12.4 kg/wk". If a value would overflow, the unit drops to its own line under the value (never truncate a number).
- Medium/expanded (≥ 600 dp): navigation rail, 640 dp column.
- Font scale ≥ 1.3: stats rows switch to vertical (label left, value right, 48 rows); readout row may wrap to two lines (its height grows to fit, set once per scale, not per scrub). Range tabs keep one row (labels are 2–3 characters).
- Safe areas: top app bar below the status bar inset; scroll content padded by the navigation bar height + bottom gesture inset.
- Orientation: portrait only (`app.json`). Foldable unfolded counts as medium width.

## 8. Interactions and motion

### Interactive elements

| Element | Default | Pressed | Focus-visible | Disabled | Selected |
|---|---|---|---|---|---|
| `+` (app bar) | `text` icon | ripple circle | 2 dp `focus` ring | n/a | n/a |
| Log weight (`filled`) | `accent` / `on-accent` | ripple `on-accent` 12% | ring | n/a (always enabled) | n/a |
| Log waist / Log steps (`tonal`) | `surface-sunken` / `text` | ripple | ring | n/a | n/a |
| Edit icon buttons | `text-secondary` icon | ripple circle | ring | n/a | n/a |
| Range tabs | track `surface-sunken` | ripple inside segment | ring around segment | n/a | thumb `surface`, text `text` |
| Chart | — | scrub marker shows | ring around plot | n/a | marker on selected day |
| "To target" stat when no goal is set | `caption` link "Set a goal" in `text`, underlined | ripple | ring | n/a | n/a |

Tap targets: the log card's sub-line is not tappable; only buttons are.

### Gestures

- Chart: horizontal pan to scrub (DESIGN.md §6.4). Vertical drags scroll the page. Tap a point to place the marker. Marker clears 1.5 s after release.
- Pull-to-refresh: none (local data, always current).
- System Back on Dashboard exits the app (root destination).

### Goal-direction colouring

| Stat | Turns `positive` when | Otherwise |
|---|---|---|
| Weight `vs last week` | lose: change < 0 · gain: change > 0 · maintain: \|change\| ≤ 0.5 kg (≈1.1 lb), shown with sub-label "Steady" | `text`, sub-label "away from goal" |
| Weight `4-week rate` | same rule as `vs last week`, applied to the rate (maintain: \|rate\| ≤ 0.5 kg/wk) | `text`, sub-label "away from goal" |
| Weight `7-day average` | lose: avg ≤ target · gain: avg ≥ target · maintain: \|avg − target\| ≤ 1.0 kg (≈2.2 lb) | `text` |
| Weight `To target` | target reached (same rule as above): value "Reached" with `check` icon 16 | `text`: distance, e.g. "4.6 kg" with sub-label "to go" |
| Waist `vs previous` | target waist set and change moves toward it | `text` (also when no target waist) |
| Waist `To target` | latest ≤ target waist: "Reached" + `check` | `text` distance; no target: "—", sub-label "Optional, set in Settings" |
| Steps `7-day average` | ≥ daily target | `text` |
| Steps `vs last week` | change > 0 | `text` |
| Steps `Goal hit` | never coloured (it is a count) | `text`, "4 of 7", sub-label "last 7 days" |

No goal set at all: no weight stat is coloured; the goal line is absent; `To target` shows "—" and the "Set a goal" link (navigates to Settings and focuses the Goal section).

Colour is never alone: every coloured stat also has its sign and a sub-label in words ("Steady", "away from goal", "Reached"), and TalkBack reads "toward your goal" / "away from your goal".

### Motion

Gate results first (find-animation-opportunities): only moments that are occasional, have a named purpose, and stay in budget survive.

| # | Element | Trigger | Property | Duration | Easing | Delay | Reduced motion |
|---|---|---|---|---|---|---|---|
| 1 | Chart (each) | Range tab change | x and y scale domains interpolate; marks recomputed per frame (zoom, not morph). Axis labels crossfade | `dur-range` 240; labels `dur-quick` 120 | `ease-standard` | 0 | Crossfade old/new chart, `dur-quick` |
| 2 | Range tab thumb | Range tab change | translateX | `dur-standard` 200 | `ease-standard` | 0 | Instant |
| 3 | Scrub marker + readout | Pan/tap starts | marker opacity 0→1; readout text swaps instantly | `dur-quick` | `ease-standard` | 0 | Same (opacity only) |
| 4 | Scrub marker | 1.5 s after release | opacity 1→0; readout returns to resting text | `dur-quick` | `ease-accelerate` | 1500 | Same |
| 5 | Now-dot "landing" (signature) | Save from log sheet that changes the latest point of a visible chart | trend path `end` extends from previous point to new point; dot scale 0.4→1 + opacity 0→1 | path `dur-standard`; dot `spring-land` (≈400 ms), opacity `dur-quick` | path `ease-decelerate` | 120 ms after the sheet finishes closing | Chart updates instantly, dot appears at full size |
| 6 | Log card A→B, Steps today card | Save | content crossfade + height change | `dur-standard` | `ease-standard` | together with #5 | Instant swap |
| 7 | Steps progress fill | Save of today's steps | fill length; colour switches to `positive` at the end if goal hit | `dur-fill` 400 | `ease-standard` | together with #5 | Instant |
| 8 | Waist prompt card | Waist logged | height → 0 + opacity → 0; cards below move up | `dur-standard` | `ease-accelerate` | together with #5 | Instant removal |
| 9 | Top app bar fill | Scroll past 0 | colour `bg` → `surface` | `dur-standard` | `ease-standard` | 0 | Instant |

Haptics: ASSUMPTION none in v1 (`expo-haptics` is not installed). If added later: `selection` on scrub start only.

Rejected (do not build): chart line draw-on at app open (read every day, decoration delays reading); staggered card entrance (app opened daily); count-up numbers on stats (data the user is reading); scrub marker easing (must track the finger 1:1); bottom-nav transitions (high frequency); ambient pulse on the now-dot (decoration on a working chart).

## 9. States

| State | Log card | Waist prompt | Weight card | Steps today | Steps card | Waist card |
|---|---|---|---|---|---|---|
| **Loading** (> 200 ms only) | Skeleton: title bar 120 × 16, button-shaped block 48 tall | hidden | Skeleton: title bar, 3 stat blocks (64 × 28), tabs track, plot block 184 tall `radius-sm` | Skeleton value block + progress track | as weight card | as weight card |
| **First run (no data at all)** | State A, title "Log your first weight", sub-line "Using kg and cm. You can change units in Settings." | Shown: "Measure your waist", "Once a week is enough." | Stats row and range tabs hidden. Plot area shows one `line` baseline across the plot and, at its right end, a hollow 10 dp ring (2 dp `outline`), the place where the first dot will land. Centered line above: "Your trend line starts with your first entry." | "—" + "of 10,000", empty track, `tonal` "Log steps" | Empty plot as weight, line: "Log steps to see your daily bars." Dashed target line still drawn with its label | Empty plot, line: "Your waist line starts with your first measurement." |
| **1 data point** | normal | normal | Lead stat = that value. `vs last week` "—", sub-label "Needs last week's data". Plot: the single amber now-dot only, no line (the logo's dot). Readout: "Log a few more days to see your trend." | normal | One bar + dot, no average line | Single now-dot, no line |
| **Fewer than 7 days** | normal | normal | Trend line from available entries (trailing mean over what exists). `vs last week` "—" until the previous 7-day window has data | normal | Average line from available days | Line through available points |
| **No entries in selected range** (older data exists) | — | — | Stats unchanged (they use the last 7/14 days). Plot: baseline + centered "No weight entries in the last week" (per range: "last month", "last 3 months", "last year"). Range tabs stay active | — | same pattern, "No steps logged in the last week" | same pattern |
| **Today logged** | State B: value `display`, edit icon | — | Readout resting starts "Today" | Value, progress, edit icon; goal hit → `positive` fill + `check` + "Goal hit" | Today's bar coloured by rule | — |
| **Goal not set** | — | — | No goal line; `To target` "—" + "Set a goal" link; no colouring | — | (target always exists, default 10,000) | No target line; `To target` "—" |
| **Goal far outside data** | — | — | Pinned label `Goal 70.0 kg` at plot bottom edge (top edge for gain), no line | — | — | same rule |
| **Waist due** | — | Shown when ≥ 7 days since last waist entry, or no waist entry exists | — | — | — | — |
| **Database error** (cannot open/read) | Whole scroll content replaced by a centered block: `alert-circle` 24 `danger`, title "Couldn't open your data", body "Tracker couldn't read its database on this device. Try again, or close and reopen the app.", `tonal` "Try again". Navigation bar stays. | | | | | |

Overflow and ranges:
- Weight 20–400 kg (44.1–881.8 lb), shown to 1 decimal. Waist 30–250 cm (11.8–98.4 in), 1 decimal. Steps 0–100,000 with grouping ("100,000").
- Longest stat strings to fit at 360 dp: "881.8 lb", "−12.4 lb/wk", "100,000", "+45,210". Stats never truncate; the unit wraps under the value if needed.
- Steps 0: bar of zero height is drawn as a 2 dp round dot on the baseline in `data-quiet` (a logged zero is visible, a missing day is empty).
- Years of data (`All` range, 5+ years): downsampled per DESIGN.md §6.3; scrub snaps to the nearest drawn day.
- Goal-hit count: "0 of 7" to "7 of 7"; fewer than 7 days logged in the window still reads "of 7" (days, not entries).

## 10. Accessibility

- **Contrast:** all text pairs ≥ 4.5:1 in both themes (DESIGN.md §1.3). Trend lines, now-dot, goal-hit bars ≥ 3:1. Light-theme raw dots and below-target bars are intentionally faint; their information is duplicated (trend line, target line position, readout, chart value).
- **Headings:** top app bar logo has `accessibilityRole="header"` and label "Tracker, dashboard". Each card title is a header.
- **Focus order:** `+` Log entry → log card (title, value or button, edit) → waist prompt → weight card (title, meta, stat 1–3, range tabs, chart) → steps today → steps card → waist card → navigation bar.
- **Labels:**
  - Log button: "Log today's weight". Edit: "Edit today's weight, 82.4 kilograms".
  - Stats: "7-day average, 82.6 kilograms." "Change versus last week, minus 0.4 kilograms, toward your goal." "4-week rate, minus 0.3 kilograms per week, toward your goal." "To target, 4.6 kilograms to go." Empty: "Change versus last week, not enough data yet."
  - Range tabs: tablist "Weight chart range", tabs "1 week" … "All time", selected state.
  - Chart (role `adjustable`): label "Weight, last month. Trend from 83.4 to 82.6 kilograms, down 0.8. Goal 78.0 kilograms." Value "Monday 23 November, 83.0 kilograms, trend 82.9". Increment/decrement step to the next/previous day with data. Steps chart value adds "goal hit" / "3,900 below target".
  - Progress bar: role `progressbar`, "Steps today, 6,240 of 10,000, 62 percent." Goal hit: "Steps today, 12,480 of 10,000, goal hit."
  - Decorative: logo graphic inside the header label, check icons beside "Reached"/"Goal hit" hidden from TalkBack.
- **Announcements:** after a save, the snackbar text is a polite live region ("Weight saved: 82.4 kilograms for today"). Range change announces the new chart summary (polite).
- **Touch targets:** all 48 × 48 dp minimum; range tab segments ≥ 60 × 48; chart scrub area is the whole plot.
- **Non-drag alternative:** tap-to-place marker and TalkBack adjustable actions (WCAG 2.5.7).
- **Reduced motion:** every motion row above has its fallback.
- **Font scale:** to 200% for body; display sizes capped at 1.3×; layouts reflow as in §7.

## 11. UX copy

| Where | Copy |
|---|---|
| Log card title | Today's weight |
| Log card sub-line (not logged) | Last: 82.6 kg, yesterday · Last: 82.6 kg, Sat 28 Nov (older) |
| Log card first run | Log your first weight · Using kg and cm. You can change units in Settings. |
| Log button | Log weight |
| Waist prompt (due) | Time to measure your waist · Last measured 9 days ago: 91.0 cm · Log waist |
| Waist prompt (never) | Measure your waist · Once a week is enough. · Log waist |
| Weight card | Weight · Goal: lose to 78.0 kg / Goal: gain to 85.0 kg / Goal: maintain 80.0 kg |
| Weight stats | 7-day average · To target · vs last week · 4-week rate |
| Weight stat sub-labels | Steady · away from goal · to go · Reached · Needs last week's data · Needs 4 weeks of data · Set a goal |
| Steps today | Steps today · of 10,000 · Goal hit · Log steps |
| Steps today (not logged sub-line) | Yesterday: 9,812 |
| Steps stats | 7-day average · vs last week (sub-label "steps a day") · Goal hit (sub-label "last 7 days") |
| Waist card | Waist · Latest · vs previous · To target · Optional, set in Settings |
| Readouts | Today · 82.4 kg · trend 82.6 / Latest Sat 28 Nov · 82.4 kg · trend 82.6 / Tue 24 Nov · 11,204 steps · Goal hit / · 3,900 below target |
| Goal line label | Goal 78.0 kg · Target 10,000 · Target 88.0 cm |
| Empty charts | Your trend line starts with your first entry. · Log steps to see your daily bars. · Your waist line starts with your first measurement. |
| One point | Log a few more days to see your trend. |
| Empty range | No weight entries in the last week / last month / last 3 months / last year |
| Snackbars | Weight saved: 82.4 kg for today · Waist saved: 91.0 cm for Mon 30 Nov · Steps saved: 6,240 for today · Weight updated: 82.4 kg for today (edit) |
| DB error | Couldn't open your data · Tracker couldn't read its database on this device. Try again, or close and reopen the app. · Try again |

Dates follow the device locale; examples use en-GB style ("Mon 30 Nov"). "yesterday" / "today" replace the date when true.

## 12. Flow (whole app)

Screens: Dashboard (`index`), History (`history`), Settings (`settings`) as the three navigation-bar destinations; Log sheet (`log`) as a modal bottom sheet over Dashboard or History. Settings value editors are small sheets inside Settings.

```
            ┌──────────── navigation bar (no transition) ────────────┐
            ▼                         ▼                              ▼
       Dashboard ──(+ / Log weight / Log steps / Log waist / edit)──► Log sheet
            ▲                         │                              │
            │                      History ──(row tap / +)─────────► Log sheet (edit / new)
            │                         │                              └─ Delete → confirm dialog
            └─ "Set a goal" link ──► Settings ──► value sheets, import confirm, export share
```

- App launch always opens Dashboard (splash → Dashboard, no transition beyond the system splash fade).
- Navigation bar switches are instant (no animation); each tab keeps its scroll position.
- System Back: on a sheet or dialog → closes it; on History or Settings → goes to Dashboard; on Dashboard → exits. Predictive back stays as configured in `app.json` (currently disabled).
- Log sheet always returns to the screen that opened it.

## 13. Assumptions and open decisions

- DECIDED (user, 2026-12-01): two separate stats. `vs last week` = this 7-day mean minus the previous 7-day mean, in kg. `4-week rate` = (this 7-day mean − the 7-day mean of days 22–28 ago) ÷ 3, in kg/wk; it smooths a single noisy week. Before 4 weeks of data it shows "—" with sub-label "Needs 4 weeks of data". TalkBack: "4-week rate, minus 0.3 kilograms per week, toward your goal."
- ASSUMPTION: "progress to target" is shown as remaining distance ("4.6 kg to go"), not a percentage bar, because the data model stores no goal start weight or date.
- DECIDED (user, 2026-12-01): maintain tolerances: steady = \|weekly change\| ≤ 0.5 kg; on target = \|7-day average − target\| ≤ 1.0 kg. Compared in stored kg, so imperial display does not change the result.
- ASSUMPTION: waist stats are coloured only when a target waist is set.
- ASSUMPTION: waist prompt also shows when no waist entry exists yet.
- ASSUMPTION: each chart keeps its own range (defaults weight 1M, steps 1M, waist 3M), in memory only, not persisted.
- DECIDED (user, 2026-12-01): steps `1Y` shows weekly bars and `All` monthly bars (mean daily steps per period, green when mean ≥ target), because daily bars cannot be drawn below ~1 dp. `1W`/`1M`/`3M` stay daily.
- ASSUMPTION: no haptics in v1.
- Do not decide alone: adding any stat, card or action beyond this list; colouring "away from goal" in red or amber.
