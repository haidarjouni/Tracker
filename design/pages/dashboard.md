# Dashboard

> **Two parts.** The **Phase 1 slice** right below is what ships in Phase 1: Log weight (brief: `docs/superpowers/specs/2026-12-01-log-weight-design.md`). Wherever it conflicts with the **full v1 spec** further down, the slice wins for this phase. The full v1 spec stays as the target for later phases; its motion tokens read through DESIGN.md §4.10.
>
> **Phase 2 (Settings, brief `docs/superpowers/specs/2026-12-02-settings-design.md`)** changes the slice in three places only, listed directly below and marked "(Phase 2)" inline: the navigation bar, unit-aware copy, and the snackbar position. Everything else in the slice is unchanged.
>
> **Steps slice (branch `feat/steps`)** adds the Steps today card, the Steps card (stats, range tabs, bars chart) and the daily steps target sheet. It is specified in its own section right after the Phase 2 changes. Where it differs from the full v1 spec (stats grid, Steps today layout, goal-hit label position), the Steps slice wins.
>
> **Waist (brief `docs/superpowers/specs/2026-12-03-waist-design.md`)** adds the waist prompt card and the waist card with its chart. They are specified in full in "Waist" (W1–W13) below. Where W conflicts with the full v1 spec further down, W wins. The weight card and the log card do not change.
>
> **Weight chart (branch `feat/weight-chart`, user decisions 2026-12-04)** adds range tabs and the `line` chart to the weight card, and reviews the rest of the card. It is specified in "Weight chart" (WC1–WC13), placed right before the Phase 1 slice. For the weight card, WC wins over the Phase 1 slice (P1–P11, which had no chart) and over the full v1 spec (§4 weight row and chart table, §8 motion #5, §9, §10, §11). Changes to the existing card are marked **PROPOSAL** in WC and apply only once the user approves each one; until then the slice's card stays as built. The log card does not change.

---

## Phase 2 changes

### Q1. Navigation bar

- The Dashboard becomes the first tab of a bottom navigation bar (DESIGN.md §5.4): **Dashboard** (`bar-chart-2`, selected here) and **Settings** (`settings`). History will be inserted between them later. The route moves to `src/app/(tabs)/index.tsx`.
- The top app bar is unchanged (logo + `+`). There is no settings icon: the navigation bar is the only way to Settings.
- Layout: the scroll content ends with `space-12` + the navigation bar height (80) + the bottom inset (was `space-12` + the bottom inset). The bar is fixed and absorbs the bottom inset; cards scroll under nothing.
- Sheets (log, goal), their scrim and the delete dialog render in the overlay host and cover the navigation bar (DESIGN.md §5.11). While one is open, the bar is hidden from TalkBack.
- No motion on tab switch. Returning to the Dashboard plays no entrance and no odometer (DESIGN.md §4.5, §4.9). Values changed meanwhile (units, a goal set in Settings) are simply there.
- Back on the Dashboard with nothing open still exits the app.

```
│ │ vs last week         4-week rate    │ │
│ │ −0.4 kg              −0.3 kg/wk     │ │
│ └─────────────────────────────────────┘ │
│                                         │
│ ┌ snackbar (when shown) ──────────────┐ │  16 above the bar
│ └─────────────────────────────────────┘ │
├─────────────────────────────────────────┤
│     [▮ ▭ ▮]                 ⚙           │  navigation bar 80 + inset
│    Dashboard             Settings       │
└─────────────────────────────────────────┘
```

### Q2. Units

The weight shown and typed on the Dashboard, the log sheet and the goal sheet follows Settings → Units. Every `kg` becomes `lb`, `kg/wk` becomes `lb/wk`, and spoken "kilograms" becomes "pounds", with 1 decimal, converted from stored kg at display time. The full imperial copy table, including the log sheet and goal sheet, is in `design/pages/settings.md` §11.2. Dashboard strings:

| Where | Metric | Imperial |
|---|---|---|
| First-run sub-line | Weight is in kg. | Weight is in lb. |
| Log card sub-line | Last: 82.6 kg, yesterday | Last: 182.1 lb, yesterday |
| Today's value, edit label | 82.4 kg · Edit today's weight, 82.4 kilograms | 181.7 lb · Edit today's weight, 181.7 pounds |
| Goal meta | Goal: lose to 78.0 kg | Goal: lose to 172.0 lb |
| Stats | 82.6 kg · 4.6 kg to go · −0.4 kg · −0.3 kg/wk | 182.1 lb · 10.1 lb to go · −0.9 lb · −0.7 lb/wk |
| Snackbars | Weight saved: 82.4 kg for yesterday · Weight updated: 82.4 kg for Mon 30 Nov | Weight saved: 181.7 lb for yesterday · Weight updated: 181.7 lb for Mon 30 Nov |
| Announcements | Weight saved: 82.4 kilograms for today. · Goal saved: lose to 78.0 kilograms. | Weight saved: 181.7 pounds for today. · Goal saved: lose to 172.0 pounds. |

- Goal-direction colouring and the maintain tolerances still compare in stored kg. Only the display converts.
- Longest imperial strings at 360 dp: "881.8 lb" (`headline`) and "−27.3 lb/wk" (`stat`). They follow the existing overflow rule: never truncate, the unit wraps under the value.
- A unit change made in Settings shows on the Dashboard without motion (no odometer: the data did not change).

### Q3. Snackbar position

Snackbars sit 16 dp above the top of the navigation bar (DESIGN.md §5.13), no longer above the bottom system inset. They live in the overlay host. A snackbar with Undo ("Entry deleted", "Goal cleared") survives a switch to Settings and back, and its Undo still works.

---

## Steps slice

User decisions (2026-12-03) are fixed and not repeated as open questions: two cards, evening logging for today, stats that skip unlogged days, the always-present Steps today card, the Steps card hidden until the first steps entry, one target sheet opened from Settings and from the Steps card, the chart as specified, manual entry only, `+` still opens on Weight, no Undo after a target change, no reset-to-default button, no haptics, and units never affect steps. The target sheet and the Settings row are in `design/pages/settings.md` §16.

### SP1. Summary

- **Job:** in the evening, log today's step total in three taps (Log steps → value → Save) and see it against the daily target; at any time, read how the last week went and how steps trend over months.
- **Audience and scene:** the owner, once each evening on the sofa (one hand, often dim light), plus the morning weight visit, when the Steps today card shows yesterday's total.
- **Mode:** Operate.
- **Primary action:** none new. "Log weight" stays the screen's one amber button. "Log steps" is `tonal` (DESIGN.md §5.1, "Secondary actions").
- **Design source:** `design/DESIGN.md` (§5.5 card, §5.6 stat, §5.7 range tabs, §5.15 progress bar, §5.19 odometer, §4 motion, §6 chart grammar), plus the full v1 spec below (§4 per-metric chart table, §8 colouring, §9 states, §10, §11). Route `src/app/(tabs)/index.tsx`.
- **In:** Steps today card, Steps card (header with target meta, three stats, range tabs, bars chart), the target sheet entry, steps snackbars and announcements, motion.
- **Out:** waist cards, the weight chart, History, Health Connect, haptics.

### SP2. Layout

Order on the Dashboard: log card, weight card, **Steps today**, **Steps**. A card that does not exist leaves no gap (first run: log card, then Steps today).

```
Steps today, A: not logged today (first run, or yesterday or older logged)
│ ┌─────────────────────────────────────┐ │
│ │ Steps today                         │ │  title row 48 (nothing trailing)
│ │ —  of 10,000                        │ │  display "—" text-secondary + title "of 10,000"
│ │ ────────────────────────────────    │ │  space-3, empty track 8
│ │ Yesterday: 9,812                    │ │  space-3, sub-line body-sm
│ │ [ Log steps ]                       │ │  space-4, tonal, hugs its label, left
│ └─────────────────────────────────────┘ │  height 252

Steps today, B: logged today, below target
│ ┌─────────────────────────────────────┐ │
│ │ Steps today                    [✎]  │ │  title row 48, edit icon
│ │ 6,240  of 10,000                    │ │  odometer display + title
│ │ ━━━━━━━━━━━━━━━━━━━━──────────────  │ │  space-3, fill data
│ └─────────────────────────────────────┘ │  height 156

Steps today, B: goal hit
│ │ Steps today                    [✎]  │ │
│ │ 12,480  of 10,000                   │ │
│ │ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │ │  full fill, positive
│ │ ✓ Goal hit                          │ │  space-3, check 16 + label, positive; height 188

Steps card (exists once any steps entry exists)
│ ┌─────────────────────────────────────┐ │
│ │ Steps              Target: 10,000 › │ │  header row 48; meta is a text button
│ │ 7-day average        Goal hit       │ │  space-2, stats row 1
│ │ 8,105 steps          4 of 7         │ │  headline + unit / stat + unit
│ │                      last 7 days    │ │
│ │ vs last week                        │ │  space-3, stats row 2 (right cell empty)
│ │ +820                                │ │
│ │ steps a day                         │ │
│ │ [1W][1M][3M][1Y][All]               │ │  space-5, range tabs 48
│ │ Today · 6,240 steps · avg 8,105     │ │  space-3, readout 32 (chart owns it)
│ │  ▮ ▮ ▯ ▮ ▯ ▮ ▯ ─ ─ ─ Target 10,000  │ │  plot 184, avg line on casing, now-dot
│ │ 2 Nov   9 Nov   16 Nov   23 Nov     │ │  space-1, x labels 16
│ └─────────────────────────────────────┘ │  height 544
```

Vertical rhythm (padding `space-5` on every card):
- **Steps today A:** title row (48) → value row (48) → `space-3` → progress (8) → `space-3` → sub-line (20) → `space-4` → button (48). Height 252.
- **Steps today B:** title row (48) → value row (48) → `space-3` → progress (8). Height 156.
- **Steps today B, goal hit:** as B, then `space-3` → goal-hit row (20, one line of `label`). Height 188. The row exists only while steps ≥ target, at every font scale (user decision 2026-12-03); at large font it grows with the text and wraps, never truncates.
- The title row, value row and progress bar sit at the **same y in A, B and goal hit**, so a state change only fades the block under the bar (sub-line + button, or the goal-hit row) and the trailing icon, and the card height changes (SP7).
- **Steps card:** header row (48) → `space-2` → stats row 1 → `space-3` → stats row 2 → `space-5` → range tabs (48 touch) → `space-3` → chart block (readout 32 + plot 184 + `space-1` + x labels 16 = 236). Stat rows are 60 (label 16 + value 28 + sub-label 16; the lead's 36 line + no sub-label is 52). Height 544.
- Value row: value (`display`, capped 1.3×) and " of 10,000" (`title` 600, `text-secondary`) share a baseline, gap `space-1`. When the pair does not fit, "of 10,000" wraps under the value; neither is truncated.
- Edit icon: as the log card, its 48 target overlaps the card padding so the glyph's edge aligns with the content edge.

**Stats grid: two equal columns, like the weight card** (user decision 2026-12-03). Row 1: `7-day average` (lead) + `Goal hit`. Row 2: `vs last week` + empty. The full v1 sketch's three-across row does not fit a 360 dp phone: a column is 88 dp and "12,480" at `headline` needs about 90. The two-column grid also lines the Steps card up with the weight card above it: average top-left, change bottom-left, the goal-related stat top-right.

### SP3. Components

| Element | Component (DESIGN.md) | Content / props |
|---|---|---|
| Steps today card (new composition) | Card §5.5 + Odometer §5.19 + Progress bar §5.15 + Button `tonal` §5.1 / Icon button §5.2 | Title "Steps today" (header). Value: A "—" (`text-secondary`, static), B today's steps as an odometer (`display`). Static " of 10,000" = current target. Progress bar. A: sub-line + "Log steps" (opens the log sheet, new, type Steps, Today). B: trailing `edit-2` (opens the log sheet, edit, type Steps, `editDate` today); goal hit adds the goal-hit row under the bar |
| Goal-hit label | `check` `icon-xs` 16 + "Goal hit" (`label`), both `positive`, gap `space-1` | Static, not a control. Its own row under the progress bar, left-aligned, `space-3` above, at every font scale (user decision); adds 32 to the card (156 → 188). Hidden from TalkBack: the progress bar's name says "goal hit" |
| Progress bar | Progress bar §5.15, **shared component `src/components/ProgressBar.tsx`** | Props: `value`, `max` (target), `animate`, `delay`, `accessibilityLabel`. It is a system component in DESIGN.md (like `RangeTabs`), owns its spring and its a11y role, and gets a single-component test (clamp at 1, colour at ≥ max, value text). Not a feature-private part |
| Steps card (new composition) | Card §5.5 + Stat §5.6 (`StatView`) + Range tabs §5.7 + Chart §6 (`mode="bars"`) | Hidden until the first steps entry exists, then enters like the weight card (SP7 b). Header: title "Steps" + target meta |
| Target meta | Text button, same as the weight card's goal meta (P3) | `caption` `text-secondary` "Target: 10,000" + `chevron-right` 16. Always shown (a target always exists). Opens the target sheet |
| Stats | Stat §5.6 via `StatView`, all odometers | `7-day average`: `headline`, unit " steps", no sub-label. `Goal hit`: `stat`, value "4", unit "of 7", sub-label "last 7 days" (the odometer rolls only the count). `vs last week`: `stat`, "+820" / "−1,204" / "0", no unit, sub-label "steps a day" |
| Range tabs | `RangeTabs` §5.7 | 1W 1M 3M 1Y All, default 1M, held in the Steps card's state (memory only, survives tab switches, resets on app restart) |
| Chart | `Chart` (`src/chart/`, never edited by this page) | `mode="bars"`, `values` = daily steps, `line` = `trendSeries(values)` (7-day average), `goal` = target, `goalLabel` "Target 10,000", `formatTick` grouped ("10,000"), strings SP11, `land` SP7.6. **Keyed on `today`** so a date rollover remounts it instead of zooming (SP5) |
| Target sheet (new composition) | Bottom sheet §5.11 + Numeric input §5.9 + Button `filled` | `design/pages/settings.md` §16.3. Rendered by the Dashboard into its overlay, like the goal sheet |
| Log sheet | `design/pages/log-sheet.md` | Opened on Steps from this card; its steps rules are the core-metrics spec's |

Stats rules (user decision 3), all over calendar days, using the **current** target:
- `7-day average` = mean of logged days in today−6…today, rounded to whole steps. None logged: "—" + "Needs this week's data". `positive` when the rounded value ≥ target.
- `vs last week` = rounded mean of logged days in today−6…today − rounded mean of logged days in today−13…today−7 (the difference of two whole numbers, so it never shows a fraction). Either window empty: "—" with sub-label "Needs last week's data" (this week empty: "—" and no sub-label, as the weight card). `positive` when > 0; 0 shows "0" in `text`.
- `Goal hit` = days in today−6…today with steps ≥ target; an unlogged day counts as not hit; always "of 7". Never coloured.

### SP4. Typography and colour

As §5 and §6 below. Additions:

| Element | Token | Colour |
|---|---|---|
| "—" (A) | `display` | `text-secondary` |
| " of 10,000" | `title` 600, tabular | `text-secondary` |
| Sub-line (A) | `body-sm` | `text-secondary` |
| Goal-hit label | `label` + `check` 16 | `positive` (9.1 dark / 5.5 light on `surface`) |
| Progress track / fill | `stroke-progress` 8 | `surface-sunken` / `data`, or `positive` at ≥ target |
| Readout "Goal hit" | `body-sm` 600 | `positive` |
| Readout "3,900 below target" | `body-sm` 600 tabular | `text-secondary` (no red, DESIGN.md §1.4) |

Amber stays on "Log weight" and the now-dot only. Green appears only where the goal is hit: the fill, the label, the bars, the readout word, a 7-day average at or above target.

### SP5. States

| State | Steps today | Steps card |
|---|---|---|
| **First run** (no steps ever) | A: "—", empty track, sub-line "No steps logged yet.", "Log steps" | Not rendered |
| **Not logged today**, yesterday logged | A, sub-line "Yesterday: 9,812" | Shown. Readout resting "Yesterday · 9,812 steps · avg 8,105" |
| **Not logged today**, last entry older | A, sub-line "Last: 9,812, Sat 28 Nov" | Readout "Latest Sat 28 Nov · 9,812 steps · avg 8,105" |
| **Logged today** | B, fill `data` | Readout "Today · 6,240 steps · avg 8,105"; today's bar coloured by rule |
| **Goal hit today** | B, full fill `positive`, goal-hit row under the bar (188 tall) | Today's bar `positive`; `Goal hit` count includes today |
| **Logged 0 today** | B, "0 of 10,000", empty track (no fill dot) | 2 dp dot on the baseline (§9) |
| **1 entry** | per its date | `7-day average` = that value if in the window; `vs last week` "—" + "Needs last week's data"; `Goal hit` "0 of 7" or "1 of 7". Chart: one bar + now-dot, no line; readout "Log a few more days to see your average." |
| **Fewer than 7 days** | — | Average from the logged days; `vs last week` "—" until the previous 7 days hold an entry; the average line runs from the available days |
| **No entries in the selected range** (older exist) | — | Stats unchanged (they use the last 7 / 14 days). Plot: baseline + dashed target line + "No steps logged in the last week" (per range, SP11); range tabs stay active |
| **Nothing in the last 7 days** | A, "Last: …" | `7-day average` "—" + "Needs this week's data"; `vs last week` "—"; `Goal hit` "0 of 7" |
| **Target changed** | " of 12,000" and the fill follow at once (SP7.5 when done on the Dashboard; without motion when done in Settings, the Dashboard is not visible) | Meta, `Goal hit`, average colour, bar colours, target line follow |
| **Loading** (read > 500 ms splash cap) | Skeleton: title bar 120 × 16 (`radius-full`), value block 160 × 48 (`radius-sm`), full-width track 8 (`radius-full`), all `surface-sunken`, static | No skeleton: whether the card exists is unknown, and a phantom card would jump away. It enters with the content (DESIGN.md §4.5: content replaces skeletons with the `dur-quick` fade) |
| **Database error** | The existing error block replaces all content (§9); the navigation bar stays | |
| **Midnight / resume** | "Today" is recomputed on return; B → A **without motion** (resume never animates); sub-line becomes "Yesterday: …" | Stats update without motion. The chart is keyed on `today`, so the one-day window shift remounts it instead of running the range zoom |
| **Font scale ≥ 1.3** | Value capped 1.3×; "of 10,000" wraps under the value when needed; the goal-hit row grows with the text (it is already on its own line) | Stats become the vertical list (DESIGN.md §5.6); readout may wrap (§7); range tabs stay one row |

Overflow at 360 dp, 1.0×: "100,000 of 100,000" fits one row (about 248 of 288 dp). "100,000 steps" (`headline` + unit) fits a 134 dp column with the unit wrapped under the value; "−100,000" (`stat`) fits. Sub-line "Last: 100,000, Mon 30 Nov" fits one line. Nothing truncates.

### SP6. Interactive elements and press feedback

| Element | Default | Pressed | Focus-visible | Disabled |
|---|---|---|---|---|
| Log steps (`tonal`, hugs) | `surface-sunken` / `text`, `radius-full` | ripple + morph to `radius-xs` + `press-scale` | ring, follows shape | n/a |
| Edit icon (Steps today B) | `text-secondary` icon | ripple circle + icon `press-scale` | ring | n/a |
| Target meta | caption + chevron | ripple (pill), no scale (text link, §4.4) | ring | n/a |
| Range tabs | per §5.7 | ripple in segment | ring around segment | n/a |
| Chart | — | scrub marker (engine) | ring around plot | n/a |

Cards, the progress bar, the value and the goal-hit label are not tappable. Springs per DESIGN.md §4.4; reduced motion: ripple only.

### SP7. Motion

Gate (find-animation-opportunities): steps are logged once a day and the target changes a few times a year, so every row below is "occasional" or rarer, and each has a named purpose (state indication, feedback, spatial consistency). Nothing new is added to app open, resume or tab switches. The one moment that is the steps feature's own is the progress fill. Everything else reuses the weight choreography and runs on the UI thread.

Timing plugs into `delays(cause, cardChanged)` (`src/motion/choreography.ts`) unchanged. For steps, its second argument means **"the Steps today card switches between A and B"** (for weight it was the log card; the implementer may rename it `cardChanged`, no behaviour change). So: `sheet` + A↔B → card 100, stats 160, snackbar 200; `sheet` without A↔B → card 100, stats 100, snackbar 200; `undo` → card 0, stats 60. t = 0 is the moment the write resolves (Undo: the restore write).

#### SP7.1 Cold-start entrance

E2/E3 of P7.1 extend down the column, each card one `stagger-entrance` after the card above it: log card 0, weight card 40, Steps today 80, Steps card 120 (a card that does not exist takes no slot, so on first run Steps today starts at 40). Same properties, `spring-effects-default` + `spring-spatial-default`, rise `entrance-rise`. Last card at rest ≈ 120 + 195 = 315 ms. The progress fill is drawn at its value: it does **not** grow from 0 on app open. Reduced motion: none.

#### SP7.2 Save for today

**a. First save today, Steps card exists (A → B):** `delays('sheet', true)`.

| # | Element | Property | Token | Delay | Reduced motion |
|---|---|---|---|---|---|
| T1 | Sheet + scrim | close (§5.11) | `spring-spatial-default` | 0 | `dur-quick` fade |
| T2 | Sub-line + "Log steps" | opacity → 0 | `spring-effects-fast` | 100 | instant |
| T3 | Edit icon | opacity 0 → 1 | `spring-effects-default` | 100 | instant |
| T4 | Value | "—" → "6,240" whole-value crossfade (odometer shape rule §5.19) | out `spring-effects-fast`, in `spring-effects-default` | 100 | instant swap |
| T5 | Steps today height | 252 → 156, or 252 → 188 when steps ≥ target (layout transition); the Steps card moves up with it | `spring-spatial-default` | 100 | instant |
| T6 | Progress fill | length 0 → min(steps ÷ target, 1) | `spring-spatial-slow` (≈ 300 ms) | 100 | instant |
| T7 | Fill colour + goal-hit row (only when steps ≥ target) | fill colour `data` → `positive` **with** the fill, not after it; the goal-hit row takes the place of the outgoing sub-line block (inside T5's height change) and fades in, opacity 0 → 1 | `spring-effects-default` | 100 | instant |
| T8 | Steps stats | changed digits roll; "—" ↔ number crossfades; `7-day average` colour | §5.19 springs, `spring-effects-default` | 160 | instant swap |
| T9 | Chart landing | the average line's last segment grows to the new point; now-dot scale 0.4 → 1 + opacity 0 → 1 (engine, `land`) | `spring-spatial-default` / `spring-effects-default` | 160 | instant |

Title, value row position and the track do not move: only what differs between A and B fades. At rest ≈ 100 + 300 = 400 ms (the fill is the last to settle). No snackbar. TalkBack "Steps saved: 6,240 steps for today." Focus: the edit icon.

**b. First steps entry ever (dated today):** T1–T7 as a (the sub-line "No steps logged yet." fades with the button). The Steps card then **enters** at 160 (`delays('sheet', true).stats`) with the weight card's entrance (`Rise`: opacity `spring-effects-default` + rise `entrance-rise` → 0 `spring-spatial-default`); its stats and chart appear with it (no odometer, no landing: the chart mounts in its one-bar state). At rest ≈ 400 ms. Reduced motion: the card appears.

**c. Today's value changed (edit, or Log steps → Today over an existing entry; stays B):** `delays('sheet', false)`.

| # | Element | Property | Token | Delay | Reduced motion |
|---|---|---|---|---|---|
| T1 | Sheet + scrim | close | `spring-spatial-default` | 0 | `dur-quick` fade |
| T10 | Today's value | odometer: changed digits roll, up for more steps, down for fewer | §5.19 | 100 | instant swap |
| T6 | Progress fill | old length → new length | `spring-spatial-slow` | 100 | instant |
| T7 | Fill colour | only when the value crosses the target: `data` ↔ `positive`, with the fill | `spring-effects-default` | 100 | instant |
| T7a | Goal-hit row appears (crossing up) | card height 156 → 188 (layout transition; the Steps card moves down with it) and row opacity 0 → 1, started together | `spring-spatial-default`; `spring-effects-default` | 100 | instant |
| T7b | Goal-hit row disappears (crossing down) | row opacity → 0 and card height 188 → 156, started together; the Steps card moves up | `spring-effects-fast`; `spring-spatial-default` | 100 | instant |
| T8 | Stats | as a | as a | 100 | instant |
| T9 | Landing | as a (today's point changed) | as a | 100 | instant |

Same value saved again: nothing moves; TalkBack still "Steps updated: 6,240 steps for today." (log-sheet behaviour).

#### SP7.3 Other dates

| Event | Choreography | Reduced motion |
|---|---|---|
| **Backdated save** (Yesterday / Other date), `delays('sheet', false)` | T1. If Steps today is A and its sub-line text changes ("Yesterday: …" / "Last: …" / "No steps logged yet."), the sub-line crossfades at 100 (out `spring-effects-fast`, in `spring-effects-default`); its height does not change. Stats T8 at 100. Landing T9 at 100 **only if** the saved date is newer than the previous latest steps entry. Snackbar at 200. If this is the first steps entry ever, the Steps card enters at 100 instead of T8/T9 | instant; snackbar `dur-quick` |
| **Move today's entry to another day** (edit, date changed), `delays('sheet', true)` | T1. B → A at 100, the reverse of a: edit icon and the goal-hit row (if shown) out `spring-effects-fast`; value crossfades to "—"; fill → 0 on `spring-spatial-slow`, colour back to `data`; sub-line + "Log steps" in `spring-effects-default`; height 156 (or 188) → 252 `spring-spatial-default`. Stats at 160. No landing. Snackbar at 200 "Steps updated: 6,240 for Mon 30 Nov" | instant |

Bars change without motion in every case (SP7.7).

#### SP7.4 Delete and Undo

Delete today's steps (edit → Delete entry → confirm), `delays('sheet', true)`:

| # | Element | Property | Token | Delay | Reduced motion |
|---|---|---|---|---|---|
| D1 | Dialog + scrim | opacity → 0 | `spring-effects-fast` | 0 | `dur-quick` |
| D2 | Sheet + scrim | close | `spring-spatial-default` | 0 | `dur-quick` |
| D3 | Steps today | B → A, as the move row in SP7.3 | as there | 100 | instant |
| D4 | Steps stats | odometers, colours | §5.19 | 160 | instant swap |
| D5 | Steps card, if no steps entries remain | opacity → 0, then removed (`Rise` exit; it is the last card, nothing reflows); Steps today's sub-line becomes "No steps logged yet." in D3 | `spring-effects-fast` | 100 | instant removal |
| D6 | Snackbar "Entry deleted" + Undo | enter (§5.13), `snackbar-hold-action` | `spring-effects-default` + `spring-spatial-default` | 200 | `dur-quick` |

No landing on delete (nothing arrives). Focus: "Log steps".

**Undo** (`delays('undo', true)`; the exact row is re-inserted): snackbar exits on the tap (`spring-effects-fast`); Steps today A → B at 0 as SP7.2 a T2–T7; a removed Steps card re-enters at 60 (`Rise`); otherwise stats at 60; landing at 60 when the restored entry is the latest. At rest ≈ 300 ms (fill). TalkBack "Entry restored." Focus: if it was on Undo, it moves to the Steps today edit icon. Undo of a non-today steps entry (later from History) moves only the stats and the bars.

#### SP7.5 Target change (target sheet Save, opened from the Steps card)

`delays('sheet', true)`: the target is the cause and shows on two cards first; the stats it moves follow.

| # | Element | Property | Token | Delay | Reduced motion |
|---|---|---|---|---|---|
| G1 | Sheet + scrim | close | `spring-spatial-default` | 0 | `dur-quick` |
| G2 | Target meta | text crossfade "Target: 10,000" → "Target: 12,000" | out `spring-effects-fast`, in `spring-effects-default` | 100 | instant |
| G3 | " of 10,000" (Steps today) | text crossfade, same as G2 (static text, not an odometer) | as G2 | 100 | instant |
| G4 | Progress fill (B only) | old → new fraction; colour swaps with the fill when hit status changes, and the goal-hit row appears or disappears with its height change as T7a / T7b | `spring-spatial-slow`; `spring-effects-default`; T7a / T7b tokens | 100 | instant |
| G5 | `Goal hit` count, `7-day average` colour | odometer roll on the count; colour | §5.19, `spring-effects-default` | 160 | instant |
| G6 | Chart | target line, y domain and gridlines move with the engine's range zoom as soon as the new target renders (≈ 0, behind the closing sheet); the "Target …" label crossfades `dur-quick`; bar colours swap instantly | engine (`spring-spatial-default`) | engine | engine crossfade |

At rest ≈ 400 ms. No snackbar, no Undo (decision 7). TalkBack "Daily steps target saved: 12,000 steps." Focus: the target meta. Same value saved: no write, nothing moves, no announcement. A target changed in Settings: no Dashboard motion; the new values are simply there on return (Q1).

#### SP7.6 Chart landing (`land`)

`land = { key, delay }`. The Dashboard keeps a steps landing counter and increments it **only** when a steps save or a steps Undo makes or changes the **latest** steps entry (today's first save, a changed value of the latest day, a backdated save newer than the latest, the Undo of a deleted latest entry). `delay` = that event's `stats` delay. Never on mount, resume, tab return, import, delete, move, a weight or goal event, or a target change. The engine skips the landing under reduced motion.

#### SP7.7 Must not animate (gate rejections)

- The progress fill on app open, resume or tab return (daily; it delays reading). It is drawn at its value.
- Bars growing, shrinking or fading, and bar colour changes (data being read; the engine draws them instantly). The landing is the chart's only save motion.
- The chart on a midnight rollover (keyed on `today`, remounts without the zoom).
- Counting up through intermediate values on any stat or on today's value (DESIGN.md §4.9).
- A success pulse, glow or confetti on goal hit. The green fill and the goal-hit row are the reward; the backup celebration stays the app's only celebration (§4.13).
- A stagger inside the stats grid (they move together).
- " of 10,000" or the target meta as odometers: they are labels, so they crossfade.
- Any motion from a target change made in Settings, on the Dashboard.

### SP8. Snackbars and announcements

| Event | Visible on the Dashboard? | Snackbar | TalkBack (polite) |
|---|---|---|---|
| Steps saved for today (first / changed) | Yes | none | "Steps saved: 6,240 steps for today." / "Steps updated: 6,240 steps for today." |
| Steps saved for yesterday / another day | No | Steps saved: 9,812 for yesterday · Steps saved: 9,812 for Mon 30 Nov | the snackbar |
| Today's entry moved to another day | Partly | Steps updated: 6,240 for Mon 30 Nov | the snackbar |
| Delete | Yes, destructive | Entry deleted · Undo (10 s) | the snackbar; after Undo "Entry restored." |
| Undo fails | — | Couldn't undo. The entry is still deleted. (4 s) | the snackbar |
| Target saved | Yes | none | "Daily steps target saved: 12,000 steps." |
| Target unchanged | — | none | none |
| Range changed | Yes | none | the new chart summary (SP11), polite |

Save copy comes from `saveOutcome` (core-metrics spec) unchanged.

### SP9. Accessibility

- **Focus order:** … weight card → **Steps today**: title (header) → progress bar (its name carries the value, the target and "goal hit"; the goal-hit row under it is hidden, so it is not read twice) → sub-line (A) → "Log steps" (A) or edit icon (B) → **Steps card**: title (header) → target meta → `7-day average` → `Goal hit` → `vs last week` → range tabs → chart → navigation bar.
- **Progress bar:** one element, role `progressbar`, `accessibilityValue` { min 0, max target, now min(steps, target), text }. The visible value, " of 10,000" and the goal-hit label are hidden from TalkBack (no double reading). Text: "Steps today, 6,240 of 10,000, 62 percent." (percent rounded **down**, so 99.6% never reads 100) · goal hit: "Steps today, 12,480 of 10,000, goal hit." · A: "Steps today, not logged yet. Target 10,000."
- **Buttons:** "Log steps" label "Log today's steps". Edit: "Edit today's steps, 6,240 steps". Target meta: "Daily steps target: 10,000 steps. Edit target."
- **Stats:** "7-day average, 8,105 steps, at or above your target." / "7-day average, 8,105 steps." · "Change versus last week, plus 820 steps a day." / "minus 1,204 steps a day" / "no change" · "Goal hit, 4 of the last 7 days." · empty: "7-day average, not enough data yet." / "Change versus last week, not enough data yet."
- **Range tabs:** tablist "Steps chart range"; tabs "1 week" … "All time".
- **Chart:** `a11yLabel` and `a11yValue` strings in SP11; swipe up/down steps bar by bar (engine). Range change announces the new summary (polite).
- **Focus return:** log sheet from "Log steps": first save today → edit icon (the button is gone); dismissed → "Log steps". From the edit icon: saved → edit icon; delete or move → "Log steps". Target sheet → target meta (always exists). Undo → edit icon if focus was on Undo.
- **Odometers** expose only the final value (§5.19). Decorative: the check icons, the chevron.
- **Touch targets:** "Log steps" 48 tall, ≥ 48 wide; edit icon and target meta 48; range segments ≥ 48 × 48 (five segments are 57.6 wide at 360 dp).
- **Contrast:** goal-hit label and readout word `positive` on `surface` 9.1 / 5.5; fill `data` 11.9 / 4.1 and `positive` 9.1 / 5.5 against `surface`; the track is decoration (the numbers carry the value). Light-theme below-target bars stay intentionally faint (DESIGN.md §1.3).
- **Reduced motion:** every SP7 row has its fallback; the landing and the zoom are the engine's.

### SP10. Responsive behaviour

Compact only (portrait phone). The column is 640 max on wider windows. At 360 dp: stat columns 134 dp, everything in SP5's overflow list fits. Large font per SP5. Safe areas and the navigation bar as Q1.

### SP11. UX copy

| Where | Copy |
|---|---|
| Steps today title | Steps today |
| Value / target | — · 6,240 · of 10,000 |
| Sub-line (A) | Yesterday: 9,812 · Last: 9,812, Sat 28 Nov · No steps logged yet. |
| Button / labels | Log steps (a11y "Log today's steps") · Edit today's steps, 6,240 steps · Goal hit |
| Progress bar (TalkBack) | Steps today, 6,240 of 10,000, 62 percent. · Steps today, 12,480 of 10,000, goal hit. · Steps today, not logged yet. Target 10,000. |
| Steps card | Steps · Target: 10,000 (a11y "Daily steps target: 10,000 steps. Edit target.") |
| Stats | 7-day average · Goal hit · vs last week · steps (unit) · of 7 (unit) |
| Sub-labels | last 7 days · steps a day · Needs this week's data · Needs last week's data |
| Readout, resting | Today · 6,240 steps · avg 8,105 · Yesterday · 9,812 steps · avg 8,105 · Latest Sat 28 Nov · 9,812 steps · avg 8,105 |
| Readout, scrub (day bars, 1W–3M) | Tue 24 Nov · 11,204 steps · Goal hit · Tue 24 Nov · 6,100 steps · 3,900 below target |
| Readout, scrub (week bars, 1Y) | Week of 23 Nov · 8,412 a day · 1,588 below target · … · Goal hit |
| Readout, scrub (month bars, All) | Nov 2026 · 10,240 a day · Goal hit |
| `onePointText` | Log a few more days to see your average. |
| `emptyText` (not reachable while the card hides; required prop) | Log steps to see your daily bars. |
| `emptyRangeText` | 1W No steps logged in the last week · 1M No steps logged in the last month · 3M No steps logged in the last 3 months · 1Y No steps logged in the last year · All No steps logged yet |
| `goalLabel` | Target 10,000 |
| `a11yLabel` (summary) | Steps, last month. Average 8,105 steps a day. Goal hit on 12 of 30 days. Target 10,000 steps. (range words: last week · last month · last 3 months · last year · all time; days = 7 · 30 · 91 · 365 · days since the first entry; average over logged days; unlogged days count as not hit) · empty range: Steps, last week. No steps logged in this range. Target 10,000 steps. |
| `a11yValue` | resting: Today, 6,240 steps, average 8,105 (Yesterday / Saturday 28 November as the readout) · day: Tuesday 24 November, 11,204 steps, goal hit · Tuesday 24 November, 6,100 steps, 3,900 below target · week: Week of Monday 23 November, 8,412 steps a day, 1,588 below target · month: November 2026, 10,240 steps a day, goal hit |
| Snackbars | Steps saved: 9,812 for yesterday · Steps saved: 9,812 for Mon 30 Nov · Steps updated: 6,240 for Mon 30 Nov · Entry deleted [Undo] · Couldn't undo. The entry is still deleted. |
| Announcements | Steps saved: 6,240 steps for today. · Steps updated: 6,240 steps for today. · Entry restored. · Daily steps target saved: 12,000 steps. |

Rules: "Goal hit" means steps ≥ target (equal counts). A week or month bar is the mean of its logged days, rounded; "a day" marks it as a mean. Week bars are ISO weeks (Monday start), labelled by their Monday. Below-target amounts are target − value, grouped. Dates follow the device locale (examples en-GB).

### SP12. Assumptions and open decisions

- Decided (user, 2026-12-03): the goal-hit check + label sits on its own row under the progress bar at every font scale (card 156 → 188 while steps ≥ target); not in the title row. DESIGN.md §5.15 updated.
- Decided (user, 2026-12-03): the two-column stats grid with the empty bottom-right cell stays.
- Design call: Steps today A keeps the title, value row and track at B's positions and stacks the sub-line and button below them (252 tall), so A ↔ B only fades what differs.
- Design call: the fill turns green while it grows, not after it arrives (a spring has no clean "end" to wait for, and waiting would push the sequence past the ~450 ms budget).
- ASSUMPTION: sub-line when yesterday is not logged: "Last: 9,812, Sat 28 Nov" (log-card pattern); never logged: "No steps logged yet."
- ASSUMPTION: the `7-day average` stat shows the unit " steps" (DESIGN.md §2) and no sub-label; `vs last week` has no unit, only the decided sub-label.
- ASSUMPTION: `vs last week` subtracts the two rounded whole-step means; the average's colour compares the rounded value with the target.
- ASSUMPTION: the resting readout's "avg" is the 7-day line at the latest logged day, so it can differ from the `7-day average` stat while today is unlogged (the stat's window ends today).
- ASSUMPTION: week and month readout wording ("Week of 23 Nov · 8,412 a day", "Nov 2026 · …").
- ASSUMPTION: the Chart is keyed on `today`; otherwise the engine would zoom one day on a midnight resume.
- ASSUMPTION: no Steps card skeleton while loading.
- ASSUMPTION: the cold-start entrance staggers every card present, in screen order: log card, waist prompt, weight card, steps today, steps card, waist card (up to six after the waist merge; DESIGN.md §4.7 wording updated).
- Engine behaviour to accept, not change: a reload that changes the y domain (new max, new target) zooms at once, behind the closing sheet, not at the choreography delay.
- First page to use `Chart` on a device: the frontend report's "Check by hand" list must include the bars chart in both themes, scrub, range zoom, the landing, light-theme `data-quiet` bars and the range-tab thumb border (DESIGN.md §5.7 open item).
- Do not decide alone: extra stats, a streak, a weekly total, a reset-to-default, Undo on target, a celebration on goal hit, importing steps from Health Connect.

---

## Waist

Brief: `docs/superpowers/specs/2026-12-03-waist-design.md` (user decisions final). Goal sheet variant: `design/pages/goal-sheet.md` §14. Settings row: `design/pages/settings.md` §15. Imperial (in) everywhere through `formatValue('waist', …)` / `unitOf`. Every rule that compares (reached, steady, toward) uses stored cm; only the display converts.

### W1. Summary

- **Job:** remind the user to measure their waist about once a week, take the measurement in three taps, and show whether the waist is moving toward its target.
- **Audience and scene:** the owner, weekly, at the same morning visit as the weight (dashboard §1).
- **Mode:** Operate. The waist is secondary to the daily weight, so nothing waist-related is amber except the chart's now-dot.
- **Primary action of the waist parts:** "Log waist" (`tonal`) on the prompt card. The screen's one `filled` amber button stays "Log weight".
- **In:** waist prompt card, waist card (header, goal tag, 3 stats, an edit button for the latest entry, range tabs, `points` chart), the waist goal sheet opened from the goal tag, all motion, states, TalkBack, copy.
- **Out:** the weight card chart, steps cards, History.

### W2. Layout

Card order (fixed): log card → waist prompt (when due) → weight card (when any weight exists) → *steps cards, later* → waist card (when any waist entry exists). Conditional cards leave no gap. The waist card does not depend on weight data: with waist entries and no weight, the order is log card (first run) → prompt (if due) → waist card.

```
│ ┌─────────────────────────────────────┐ │
│ │ Time to measure your waist          │ │  prompt: title (title)
│ │ Last measured 9 days ago: 91.0 cm   │ │  sub-line (body-sm, text-secondary)
│ │ [ Log waist ]                       │ │  tonal, hugs its label, left-aligned
│ └─────────────────────────────────────┘ │  height 152
│ ┌ weight card (unchanged) ────────────┐ │
│ └─────────────────────────────────────┘ │
│ ┌─────────────────────────────────────┐ │
│ │ Waist        Goal: lose to 88.0 cm ›│ │  header row 48; tag is a text button
│ │ Latest               To target      │ │
│ │ 91.0 cm     [✎]      3.0 cm         │ │  headline / stat; edit icon button (W3a)
│ │ 9 days ago           to go          │ │  sub-labels
│ │ vs previous                         │ │
│ │ −1.0 cm                             │ │  stat; right column empty
│ │                                     │ │  space-5
│ │ [ 1M ][▮ 3M ▮][ 1Y ][ All ]         │ │  range tabs, 4 segments
│ │ Latest Mon 23 Nov · 91.0 cm         │ │  readout row 32 (chart-owned)
│ │ 94 ─────────────────────────────    │ │
│ │    •──•                             │ │
│ │ 92 ────`•──•──•─────────────────    │ │  plot 184: line through entries,
│ │                 `•──•  •            │ │  6 dp points, gap, amber now-dot
│ │ - - - - - - - - - - Target 88.0 cm  │ │  dashed target line (if set)
│ │ Sep        Oct        Nov           │ │  x labels
│ └─────────────────────────────────────┘ │
```

Vertical rhythm:
- **Prompt card:** padding `space-5`; title (24) → `space-1` → sub-line (20) → `space-4` → button (48). Height 152, the same as log card A, so the two read as one family.
- **Waist card:** padding `space-5`; header row (48) → `space-2` → stats row 1 → `space-3` → stats row 2 → `space-5` → range tabs (48 touch) → `space-3` → chart (readout 32 + plot 184 + `space-1` + x labels 16). About 552 tall at 1.0×.
- **Design call: stats in the weight card's 2-column grid, not a 3-across row** (the v1 sketch). Row 1 `Latest` (lead) + `To target`; row 2 `vs previous` in the left column, right column empty. At 360 dp a third of the card is about 88 dp, too narrow for "Reached" + check at `stat` or "−12.4 cm". The 2-column grid also puts each stat where the weight card has its twin (lead top-left, `To target` top-right, change bottom-left), so the eye finds it without reading.

### W3. Components

| Element | Component (DESIGN.md) | Content / props |
|---|---|---|
| Prompt card | Card §5.5 + Button `tonal` §5.1 | Title (header), sub-line, `tonal` "Log waist" hugging its label (`press-scale`). Opens the log sheet: new mode, type `waist` preselected in its type tabs, date Today. No dismiss control (user: no setting) |
| Waist card | Card §5.5 + Stat §5.6 + Odometer §5.19 + Range tabs §5.7 + Chart (`points`) §6 | Hidden until the first waist entry exists |
| Header | Card title row §5.5 | Title "Waist" (`title`, header) left; goal tag right (only when a waist goal is set) |
| Goal tag | Text button, same as the weight goal meta (slice P3) | `caption` `text-secondary` "Goal: lose to 88.0 cm" / "Goal: maintain 88.0 cm" (`waistGoalMeta`) + `chevron-right` 16 `text-secondary`, gap `space-1`. 48 touch, ripple in a `radius-full` pill. Opens the waist goal sheet (edit). No press scale (text link, DESIGN.md §4.4) |
| Stats | `StatView`, as `WeightCard` | `Latest` (lead, `headline`), `To target` (`stat`), `vs previous` (`stat`). All values are odometers. Rules in W4 |
| Edit latest | Icon button §5.2, the log card's `edit-2` pattern | On the `Latest` stat (W3a). Opens the log sheet in edit mode for the latest waist entry |
| Range tabs | `RangeTabs` §5.7 | Items `1M` `3M` `1Y` `All` (4 equal segments, ≈ 72 dp each at 360 dp). Default `3M`. State held in the card, in memory (resets on app restart, survives tab switches) |
| Chart | `Chart` `mode="points"` | Props in W5 |
| Log sheet | `design/pages/log-sheet.md` | Unchanged |
| Waist goal sheet | `GoalSheet metric="waist"`, goal-sheet.md §14 | |

No new components. No change to `Chart`, `RangeTabs` or `Button`. `StatView` gets one optional trailing slot for the edit button (W3a).

#### W3a. Edit latest (user decision 2026-12-03)

- **Placement:** inside the `Latest` column, at its right edge, vertically centred on the value row (`headline` line, 36). The value row reserves 40 dp on its right for it; value + unit use the rest and the unit wraps under the value if needed (never truncate). The 48 dp target overhangs the 40 slot by 4 dp into the column gap and 6 dp above and below into the label and sub-label lines, which are not interactive, so no targets overlap.
- **Button:** Icon button §5.2, identical to the log card's edit button: `edit-2` `icon-md` 24 in `text-secondary`, 48 × 48 target, ripple circle 40, icon `press-scale` (`spring-spatial-fast`). Reduced motion: ripple only.
- **Font scale ≥ 1.3 (list layout):** the button sits at the end of the `Latest` row, after the value, still 48 × 48; the row is at least 48 tall.
- **Action:** opens the log sheet in **edit** mode, type `waist`, `editDate` = the latest waist entry's date. Title "Edit waist", that day's date chip selected, value prefilled. From there the user can change the value, move the date, or delete (with the confirm dialog). All sheet behaviour is log-sheet.md, unchanged.
- **Shown:** whenever the card is shown (it always has a latest entry). It edits the latest entry only; older entries wait for History.

### W4. Stats and goal-direction colouring

Values from `waistStats(entries.waist, waistGoal)`. Stored cm, shown in cm or in with 1 decimal. "Shown" = rounded to 0.1 in the stored unit, as the weight rules.

| Stat | Value | Sub-label | Colour |
|---|---|---|---|
| `Latest` | latest entry, "91.0 cm" | age of the entry: "today" · "yesterday" · "9 days ago" (whole days, any size: "43 days ago"). **Design call:** the age, not the date, because the readout under it already shows the date and the age is what tells the user whether "latest" is current | `positive` when `To target` is Reached (mirrors the weight lead stat); else `text` |
| `To target` · no goal | "—" `text-secondary` | "Optional, set in Settings" (plain text, not a link) | none |
| `To target` · lose, latest > target | distance "3.0 cm" | "to go" | `text` |
| `To target` · lose, latest ≤ target | "Reached" + `check` 16 | none | `positive` |
| `To target` · maintain, \|latest − target\| ≤ 1.0 cm | "Reached" + `check` 16 | none | `positive` |
| `To target` · maintain, outside 1.0 cm | distance "1.6 cm" | "to go" | `text` |
| `vs previous` · one entry | "—" `text-secondary` | "Needs a second measurement" | none |
| `vs previous` · no goal | signed change "−1.0 cm" (latest − previous entry, any gap) | none | `text` |
| `vs previous` · lose | change < 0 → `positive`, no sub-label; otherwise `text`, "away from goal" | | |
| `vs previous` · maintain | \|change\| ≤ 0.5 cm → `positive`, "Steady"; otherwise `text`, "away from goal" | | |

- A to-go that would display as "0.0" counts as Reached, so the card never reads "0.0 cm to go" (as `weightStats`; see Contract changes in the report: `waistStats` needs `units` for the inch case).
- A change of 0.0 with a lose goal follows the weight rule: `text`, "away from goal". Not special-cased, so the two cards never disagree.
- Never red or amber for "away" (DESIGN.md §1.4). Colour is never alone: sign, words and TalkBack carry it.
- Design call: "Optional, set in Settings" stays plain text (brief copy, verification list). The weight card's "Set a goal" link is not copied: a waist goal is optional and a link on every visit would nag. Setting it lives in Settings › Goal › Waist.

### W5. Chart (`points` mode)

| Prop | Value |
|---|---|
| `mode` | `'points'`: one `data` line through every entry (never breaks across gaps), 6 dp `data` points, the amber now-dot on the latest entry with the 4 dp gap |
| `range` / `today` | card state / `useToday()` |
| `values` | `toPoints(entries.waist)` converted to the display unit |
| `goal` | waist target in the display unit, or `null` |
| `goalLabel` | "Target 88.0 cm" (imperial "Target 34.6 in") |
| `formatTick` | whole numbers with no unit ("92"); the engine picks nice ticks |
| `renderReadout(sel)` | resting: "Today · 91.0 cm" when the latest entry is today, else "Latest Mon 23 Nov · 91.0 cm"; scrub: "Mon 16 Nov · 92.0 cm". Date part `caption` `text-secondary`, " · " `text-secondary`, value `body-sm` 600 tnum `text` |
| `a11yLabel` | W9 |
| `a11yValue(sel)` | W9 |
| `emptyText` | "Your waist line starts with your first measurement." (only reachable if the card is ever shown with no entries; it is not, see W6) |
| `onePointText` | "Measure again next week to start your line." |
| `emptyRangeText` | per range: "No waist entries in the last month" / "… in the last 3 months" / "… in the last year" (`All` is never empty when entries exist) |
| `land` | W7 |

- **Target line:** one dashed `chart-goal` line at the target, label right-aligned above it (DESIGN.md §6.2). It joins the y domain only when it lies within one data span of the data; otherwise the engine pins "Target 70.0 cm" to the plot's bottom edge (target below the data) or top edge (above), with no line.
- **Design call: maintain draws the same single dashed line, no ±1.0 cm band.** The engine has no band and DESIGN.md §6 has no band mark; the tolerance is stated in the goal sheet and shows as "Reached".
- **Design call: the chart is not coloured by goal direction.** Points and line stay `data` (mint = data, DESIGN.md §1.4); "toward / away" lives in the stats. Lose and maintain charts differ only in where the target line sits.
- Scrub snaps to entries (points). Tap places the marker. Marker fades 1.5 s after release (engine).

### W6. States

| State | Prompt card | Waist card |
|---|---|---|
| **Loading** (> 500 ms splash cap) | not shown | not shown. Design call: no waist skeleton; the dashboard skeleton stays two blocks, because whether the waist card exists is unknown until the read finishes. Prompt and card arrive with the content (§5.16 `dur-quick` fade) |
| **First run** (no waist entry) | "never": "Measure your waist" · "Once a week is enough." | **not rendered** (no gap). Design call: the prompt is the waist's first-run state; an empty chart under it would say the same thing twice |
| **Due** (latest ≥ 7 days old) | "Time to measure your waist" · "Last measured 9 days ago: 91.0 cm" | normal |
| **Not due** (latest 0–6 days old) | not rendered | normal |
| **One entry** | per due rule | `Latest` value + age; `vs previous` "—" + "Needs a second measurement"; `To target` per goal. Chart: the single amber now-dot only, readout row "Measure again next week to start your line." (scrubbing the dot shows its readout) |
| **Two or more** | | line through all points, now-dot on the latest |
| **Empty range** (entries exist, none in the selected range, e.g. last one 5 months ago on `3M`) | due | stats unchanged (they do not depend on the range); plot shows the baseline and "No waist entries in the last 3 months"; x labels stay; tabs stay active |
| **No goal** | | no tag, no target line, `To target` "—" + "Optional, set in Settings", nothing coloured |
| **Lose, not reached** | | tag "Goal: lose to 88.0 cm"; target line (or pinned label); `To target` "3.0 cm" "to go"; `vs previous` coloured by direction |
| **Lose, reached** | | `Latest` and `To target` `positive`, "Reached" + check; the line is at or under the dashed target line |
| **Maintain** | | tag "Goal: maintain 88.0 cm"; within 1.0 cm → "Reached"; `vs previous` "Steady" when \|change\| ≤ 0.5 cm |
| **Goal far outside the data** (e.g. target 70 with data 88–95) | | pinned label "Target 70.0 cm" at the plot's bottom edge, no line; the y axis keeps the data's own scale |
| **Database error** | the dashboard's error block replaces everything (§9) | |
| **Midnight / resume** | can appear (day 7 crossed) or change age **without motion** | `Latest` age and the readout's "Today" update without motion |

Overflow and ranges: waist 30–250 cm (11.9–98.4 in), 1 decimal. Longest strings in a ≈ 138 dp column at 360 dp: "250.0 cm" (`headline`), "−220.0 cm" (`stat`), "Reached" + check. Never truncate; the unit wraps under the value. Prompt sub-line longest: "Last measured 400 days ago: 250.0 cm" wraps to 2 lines (card grows 20 dp). Goal tag longest: "Goal: maintain 250.0 cm".

### W7. Motion

Gate (find-animation-opportunities): waist events are weekly, goal changes rare, so each may carry motion that explains the change. Range tabs and scrub are engine-owned and already specified. Times are from the moment the write resolves (t = 0), tokens per DESIGN.md §4. Delays come from `delays(cause, cardAboveChanged)`: a change to the prompt card counts like a log-card change (stats at 160, else 100).

**a. Waist save that removes the prompt** (any waist save dated within the last 6 days, from the prompt, `+` or "Log weight" with the type switched):

| # | Element | Property | Token | Delay | Reduced motion |
|---|---|---|---|---|---|
| W-S1 | Sheet + scrim | close | `spring-spatial-default` | 0 | `dur-quick` fade |
| W-S2 | Prompt card | exit: opacity → 0 + height → 0 (layout exit); the gap above it closes with it | opacity `spring-effects-fast`; height `spring-spatial-default` | `delay-follow` 100 | removed instantly |
| W-S3 | Cards below (weight, waist) | move up with W-S2 (same layout transition) | `spring-spatial-default` | 100 | instant |
| W-S4 | Waist stats | odometer on changed digits; crossfade where "—" becomes a number or a value becomes "Reached"; colours and sub-labels | §5.19, `spring-effects-default` | 160 | instant swap |
| W-S5 | Now-dot landing (signature, v1 #5) | the line's last segment extends from the previous point to the new one; dot scale 0.4 → 1 + opacity 0 → 1 | engine: `spring-spatial-default` / `spring-effects-default` | 160 (`land.delay`) | engine: instant |

At rest ≈ 160 + 195 = 355 ms. No snackbar for a save dated today (TalkBack: "Waist saved: 91.0 centimetres for today."). A save dated yesterday or earlier keeps the existing snackbar ("Waist saved: 91.0 cm for yesterday") at 200.

**b. First waist entry ever:** W-S1, W-S2/S3 at 100, then the waist card **enters** at 160: opacity 0 → 1 (`spring-effects-default`) + translateY `entrance-rise` → 0 (`spring-spatial-default`), the cold-start entrance (§4.5's one allowed exception, as the weight card's first save). Its stats and single now-dot appear with it (no odometer, no landing). Reduced motion: appears instantly.

**c. Waist save with the prompt not shown, or a backdated save that leaves it due:** no W-S2/S3. Stats at 100, landing at 100 if the latest point changed. If the prompt stays but its text changes ("never" → "due" after a backdated first entry, or a new age), title and sub-line crossfade at 100 (out `spring-effects-fast`, in `spring-effects-default`; height animates with `spring-spatial-default` only if the line count changes). A backdated entry older than the latest changes no now-dot: no landing, the new point is simply there.

**Landing rule:** the landing plays only when the latest waist point changes because of a save made on this screen. Never on mount, resume, tab return, unit change or backup import. Implementer note: `land.key` = latest entry's date + stored cm (not the display value, so a unit switch never lands); advance it only when the change has a motion cause (`d !== null`), otherwise keep the previous key.

**d. Waist goal saved, cleared or undone** (from the card's tag; from Settings the dashboard is not visible and nothing plays on return):

| # | Element | Property | Token | Delay | Reduced motion |
|---|---|---|---|---|---|
| W-G1 | Sheet + scrim | close | `spring-spatial-default` | 0 | `dur-quick` fade |
| W-G2 | Goal tag | first goal: fade in; changed: text crossfade (keyed on the text); cleared: fade out | in `spring-effects-default`, out `spring-effects-fast` | 100 | instant |
| W-G3 | `To target` | "—" ↔ number ↔ "Reached": crossfade; number → number of equal length: odometer; sub-label crossfade | §5.19 | 160 | instant |
| W-G4 | `Latest`, `vs previous` colours and sub-labels | `text` ↔ `positive`, sub-label crossfade | `spring-effects-default` | 160 | instant |
| W-G5 | Chart target line + label | engine: the y domain springs to include or drop the target (zoom), labels crossfade | engine (`spring-spatial-default`, `dur-quick`) | on the reload render (≈ 0) | engine crossfade |
| W-G6 | Snackbar "Waist goal cleared" + Undo (clear only) | enter §5.13, held `snackbar-hold-action` | §5.13 | 200 | `dur-quick` fade |

Design call: W-G5 is not delayed by the page. The engine reacts when the new goal arrives, while the sheet is closing; delaying it would need a timer in the card for a rare event.

**Undo clear waist goal:** snackbar exits on tap; W-G2 at 0; W-G3/W-G4 at `delay-cascade` 60; W-G5 on the reload render. At rest ≈ 255 ms. TalkBack "Waist goal restored."

**e. Cold-start entrance:** every card present enters in screen order with `stagger-entrance` (40) between consecutive cards: log card 0, prompt 40 (if shown), weight card next slot, waist card next slot. Four cards: last at 120 + 195 = 315 ms, inside the 450 ms budget. The waist card is usually below the fold; its entrance still plays so a fast scroll never finds it mid-rise. Reduced motion: none.

**f. Edit, move and delete from the edit button** (t = 0 when the write resolves). "Card above changed" = the prompt appeared, disappeared or changed text.

| Case | What the card does | Prompt | Snackbar / TalkBack | Focus after |
|---|---|---|---|---|
| Value changed, same date | stats odometer; the now-dot re-lands on the new value (W-S5, the latest point changed) at 100 | unchanged | today: none, "Waist updated: 91.0 centimetres for today."; other day: "Waist updated: 91.0 cm for Mon 23 Nov" at 200 | edit button |
| Moved to another date | stats at 100/160; if the moved entry is still the latest, it re-lands at its new place; if an older entry becomes latest, the line simply ends there (no landing) | may **appear** (new latest ≥ 7 days old) or disappear | "Waist updated: 91.0 cm for Mon 30 Nov" at 200 | edit button |
| Deleted, others remain | stats at 100 (160 if the prompt changed); the line ends on the previous entry, which takes the now-dot instantly (**no landing**: nothing arrived) | appears if the new latest is ≥ 7 days old | "Entry deleted" + Undo at 200 | edit button |
| Deleted, it was the only entry | the waist card **exits**: opacity → 0 (`spring-effects-fast`) at 100, then removed (it is the last card, nothing below reflows) | the "never" prompt **enters** at 100 | "Entry deleted" + Undo at 200 | prompt's "Log waist" |

- **Prompt entering** (new in this case): layout entering, height 0 → 152 (`spring-spatial-default`) + opacity 0 → 1 (`spring-effects-default`) at 100; cards below move down with the same spring. Reduced motion: appears instantly.
- **Undo delete:** restores the row (existing `onDeleted` Undo). Snackbar exits on tap. If the card was removed, it enters at `delay-cascade` 60 (opacity + `entrance-rise`, as U3); if the prompt is no longer due it exits as W-S2 at 0; stats at 60. No landing. TalkBack "Entry restored." Focus: if it was on Undo, it moves to the edit button.
- **Landing key rule (extends W7):** advance `land.key` only after a **save** (value change or move). Delete and Undo leave it as it was, so an undone delete never "lands" a restored point.
- Reduced motion: every row instant, snackbar `dur-quick` fade.

Rejected (gate): auto-scrolling to the waist card after a save (moves the page under the user's eyes; the stats odometer and TalkBack carry the result); a pulse or highlight on the prompt (it is not urgent); motion when the prompt appears at midnight or on resume (unseen cause); animating the target line's colour by direction (no direction colours on charts); a celebration when "Reached" first appears (the check and green are the signal).

### W8. Snackbars and announcements

| Event | Snackbar | TalkBack (polite) |
|---|---|---|
| Waist saved for today | none | "Waist saved: 91.0 centimetres for today." / "Waist updated: …" (existing `saveOutcome`) |
| Waist saved for another day | "Waist saved: 91.0 cm for Mon 30 Nov" (existing) | the snackbar |
| Waist goal saved | none | "Waist goal saved: lose to 88.0 centimetres." / "Waist goal saved: maintain 34.6 inches." |
| Waist goal cleared | "Waist goal cleared" + Undo (label "Undo clear waist goal"), 10 s | "Waist goal cleared. Undo available." |
| Undo restored | none | "Waist goal restored." |
| Undo failed | "Couldn't undo. Your waist goal is still cleared." (4 s) | the snackbar |
| Latest waist edited, today | none | "Waist updated: 91.0 centimetres for today." |
| Latest waist edited or moved, other day | "Waist updated: 91.0 cm for Mon 30 Nov" | the snackbar |
| Latest waist deleted | "Entry deleted" + Undo ("Undo delete"), 10 s | "Entry deleted. Undo available."; after Undo "Entry restored." |
| Undo delete failed | "Couldn't undo. The entry is still deleted." | the snackbar |

### W9. Accessibility

- **Focus order:** `+` → log card → **prompt** (title, "Log waist") → weight card → (steps cards, later) → **waist card**: title "Waist" → goal tag → `Latest` → edit button → `To target` → `vs previous` → range tabs (1 month … All time) → chart → navigation bar.
- **Headers:** prompt title and "Waist" are `header`.
- **Prompt button:** label "Log waist" (the visible text). The sub-line is read as part of the card's reading order.
- **Edit button:** "Edit latest waist, 91.0 centimetres" (imperial "Edit latest waist, 35.8 inches"), role `button`. Its own focus stop after the `Latest` stat.
- **Goal tag:** "Goal: lose to 88.0 centimetres. Edit waist goal." / "Goal: maintain 34.6 inches. Edit waist goal." Starts with the visible word "Goal" (WCAG 2.5.3).
- **Stats:**
  - "Latest waist, 91.0 centimetres, measured 9 days ago." (today: "measured today")
  - "To target, 3.0 centimetres to go." · "To target, reached." · "To target, no waist goal set. Optional, set in Settings."
  - "Change versus previous measurement, minus 1.0 centimetres, toward your goal." · "…, plus 0.3 centimetres, away from your goal." · no goal: no toward words · one entry: "Change versus previous measurement, needs a second measurement."
- **Range tabs:** tablist "Waist chart range"; tabs "1 month", "3 months", "1 year", "All time" with selected state. After a range change, announce the new chart summary (polite).
- **Chart** (role `adjustable`):
  - Label: "Waist, last 3 months. From 93.0 to 91.0 centimetres, down 2.0. Target 88.0 centimetres." Range words: last month / last 3 months / last year / all time. Change words: "down 2.0" / "up 1.0" / "no change". No goal: no target sentence. One point in range: "Waist, last 3 months. One measurement, 91.0 centimetres." Empty range: "Waist, last 3 months. No measurements in this range."
  - Value: resting "Latest, Monday 23 November, 91.0 centimetres" (today: "Today, 91.0 centimetres"); selected "Monday 16 November, 92.0 centimetres". Swipe up/down steps entry to entry (engine).
- **Focus after a sheet closes:** prompt's sheet: back to "Log waist" if the prompt is still there, else to the waist card title (new focus target). Edit sheet (`waistEdit`): back to the edit button after a save, a move or a delete that leaves entries; after deleting the only entry, to the prompt's "Log waist" (`waistLog`). Dismissed without a change: the edit button. Goal sheet from the tag: back to the tag; after Clear, to the waist card title (the tag is gone); after Undo it stays where it is.
- **Touch targets:** tag 48 tall; "Log waist" 48; range segments ≈ 72 × 48 at 360 dp; chart scrub area the whole plot.
- **Contrast:** tokens only, as DESIGN.md §1.3: `data` line and points 11.9 / 4.1, now-dot 10.0 / 3.2, `positive` text 9.1 / 5.5, `text-secondary` on `surface` 7.6 / 6.5. Nothing new.
- **Reduced motion:** every row in W7 has its fallback; the chart's own fallbacks are the engine's.

### W10. Responsive, font scale, themes

- **Compact (360–599 dp):** as sketched. ≥ 600 dp: 640 column, unchanged.
- **Font scale ≥ 1.3:** the stats become the vertical list (label left, value right, 48 rows) in the order Latest, To target, vs previous, as the weight card. The goal tag text wraps (never truncates) and the header row grows past 48. Prompt title and sub-line wrap; "Log waist" stays one line. The readout row may wrap to two lines (engine `min-h-8`). Range tabs stay one row (2–3 character labels). Skia axis and target labels do not scale (engine limitation, CLAUDE.md).
- **Display caps:** `headline` at 1.3×, the rest to 2.0× (DESIGN.md §2).
- **Light and dark:** semantic tokens only. Light: cards white on Paper, points and line deep teal `data`, now-dot deep amber, target line `chart-goal` grey, `positive` deep green. The tonal "Log waist" is `surface-sunken` with `text` in both themes. No new colour.

### W11. UX copy

| Where | Copy |
|---|---|
| Prompt, never | Measure your waist · Once a week is enough. · Log waist |
| Prompt, due | Time to measure your waist · Last measured 9 days ago: 91.0 cm (imperial: 35.8 in) · Log waist |
| Card | Waist · Goal: lose to 88.0 cm · Goal: maintain 88.0 cm |
| Edit button (TalkBack) | Edit latest waist, 91.0 centimetres · Edit latest waist, 35.8 inches |
| Edit sheet (existing) | Edit waist · Waist updated: 91.0 cm for Mon 30 Nov · Entry deleted [Undo] · Couldn't undo. The entry is still deleted. · Entry restored. |
| Stat labels | Latest · To target · vs previous |
| Sub-labels | today · yesterday · 9 days ago · to go · Reached · Steady · away from goal · Needs a second measurement · Optional, set in Settings |
| Readout | Today · 91.0 cm · Latest Mon 23 Nov · 91.0 cm · Mon 16 Nov · 92.0 cm |
| Chart | Target 88.0 cm · Your waist line starts with your first measurement. · Measure again next week to start your line. · No waist entries in the last month / last 3 months / last year |
| Range tabs | 1M · 3M · 1Y · All |
| Snackbars | Waist goal cleared [Undo] · Couldn't undo. Your waist goal is still cleared. |
| Announcements | Waist goal saved: lose to 88.0 centimetres. · Waist goal restored. |

The days count is whole calendar days between the entry and today. "1 day ago" never appears ("yesterday").

### W12. Implementer notes

- `src/app/(tabs)/index.tsx`: the log-sheet state carries `type`, so the prompt opens it with `type="waist"`. Focus targets `waistLog` (prompt button), `waistMeta` (goal tag), `waistEdit` (edit button) and `waistTitle` (waist card title), for the cases in W9. The log-sheet state also carries `editDate` (the latest waist date) for the edit button.
- `StatView` gets an optional trailing slot (`action`) for the edit button; the weight card does not use it.
- `onDeleted` for waist rows: "card above changed" = the prompt's presence or text changed; the waist card removal mirrors the weight card's D5. The goal sheet state carries `metric`. Waist saves never change the log card.
- The prompt's presence before and after a save decides the delays (W7 a vs c).
- No change to `src/chart/`.

### W13. Design calls and open decisions (waist)

- Design call: the waist card is hidden until the first waist entry; the "never" prompt is the first-run state (W6).
- Design call: 2-column stats grid instead of three across (W2).
- Design call: `Latest` sub-label is the entry's age ("9 days ago"), not its date (W4).
- Design call: `Latest` turns `positive` when `To target` is Reached, like the weight lead stat (W4).
- Design call: no-goal `To target` is plain text "Optional, set in Settings", not a "Set a goal" link (W4).
- Design call: one dashed target line for maintain, no tolerance band; the chart has no direction colouring (W5).
- Design call: one-point text "Measure again next week to start your line." (brief had "Log a few more measurements…": one more is enough, and the cadence is weekly).
- Design call: chart target-line change is not delayed by the page (W7 d).
- Design call: no waist skeleton (W6).
- DECIDED (user, 2026-12-03): an `edit-2` icon button on the `Latest` stat edits the latest waist entry (value, date, delete) through the existing log sheet. Spec in W3a, W7 f, W8, W9. Older entries are edited in History later.
- DECIDED (user, 2026-12-03): the Settings row label is "Waist" (settings.md §15).
- Design call: a delete or Undo never plays the landing; only saves do (W7 f).
- Do not decide alone: adding waist stats, a band or direction colours on the chart, a link or nag for an unset waist goal, auto-scroll after save.

---

## Weight chart

User decisions (2026-12-04) are fixed and not repeated as open questions: the chart only (no goal-date estimate, no projection line, no new stats); maintain draws one dashed goal line at the target, as lose and gain, with no ±1 kg band; the now-dot lands by the Steps rule (SP7.6); ranges `1W 1M 3M 1Y All`, default `1M`, memory only; years of daily data are the engine's job (downsampling). The engine (`src/chart/`, contract `docs/superpowers/specs/2026-12-03-chart-engine-design.md`) is used as it is; nothing here needs an engine change. Imperial (lb) everywhere through the existing weight formatters; every comparison stays in stored kg.

Changes to the existing card are marked **PROPOSAL** with their reason. The user approves or rejects each one; a rejected proposal leaves the card as built.

### WC1. Summary

- **Job:** answer "which way am I really trending?" in one glance: a smooth trend line through the noisy daily dots, ending on today's amber dot, with the goal line for scale. The four stats above it stay the numeric answer.
- **Audience and scene:** the owner, every morning beside the scale, often in dim light, one hand, 10–30 s. Most visits read the card at rest; scrub and range changes are occasional (a few times a week).
- **Mode:** Operate. The card gains no button: "Log weight" stays the screen's one amber control, and the chart's only amber is its now-dot.
- **Design source:** `design/DESIGN.md` (§5.5 card, §5.6 stat, §5.7 range tabs, §5.16 skeleton, §4 motion, §6 chart grammar), the engine contract, and the house pattern of the Steps card (SP2–SP11) and the waist card (W2–W11).
- **In:** range tabs, the `line` chart (trend, raw dots, goal line or pinned label, now-dot), readout and scrub strings, states, the landing wiring, accessibility, copy, the loading skeleton, and a review of the existing card (two PROPOSALs, WC13).
- **Out:** goal-date estimate, projection line, new or changed stats, a maintain band, a persisted range, any engine change, haptics, History.

### WC2. Layout and rhythm

Card order is unchanged: log card → waist prompt (when due) → **weight card** → Steps today → Steps → waist card. The weight card stays hidden until the first weight entry exists (first run shows only the log card's first-run state; design call, WC13).

```
360 dp phone: card inner width 288, stat columns 138, range segments 57.6
│ ┌─────────────────────────────────────┐ │
│ │ Weight        Goal: lose to 78.0 kg›│ │  header row 48 (PROPOSAL A: min 48, grows)
│ │ 7-day average        To target      │ │  space-2, stats row 1 (60)
│ │ 82.6 kg              4.6 kg         │ │  headline / stat
│ │                      to go          │ │
│ │ vs last week         4-week rate    │ │  space-3, stats row 2 (60)
│ │ −0.4 kg              −0.3 kg/wk     │ │
│ │                                     │ │  space-5
│ │ [ 1W ][▮ 1M ▮][ 3M ][ 1Y ][ All ]   │ │  range tabs, 40 visual in a 48 row
│ │ Today · 82.4 kg · trend 82.6        │ │  space-3, readout row 32 (chart-owned)
│ │                                  84 │ │
│ │  ·  ·`~-._ ·   ·  ───────────────── │ │  3 gridlines, y labels right, no unit
│ │ ───────────`~--.__ ·──────────── 83 │ │  plot 184
│ │        ·      ·   `~--.._  •        │ │  trend line → 4 dp gap → amber now-dot
│ │ - - - - - - - - - - - - Goal 78.0 kg│ │  dashed goal line (or pinned label)
│ │ 9 Nov    16 Nov    23 Nov    30 Nov │ │  space-1, x labels 16
│ └─────────────────────────────────────┘ │  height 544 at 1.0×
```

Vertical rhythm (padding `space-5`): header row (48) → `space-2` → stats row 1 → `space-3` → stats row 2 → `space-5` → range tabs (48 touch) → `space-3` → chart block (readout 32 + plot 184 + `space-1` + x labels 16 = 236). Stat rows are 60 (label 16 + value 28 + sub-label 16; the lead's 36 line with no sub-label is 52, so `To target` sets the row). Row 1 grows to 68 only while the lead shows "Needs this week's data". Height 20 + 48 + 8 + 60 + 12 + 60 + 20 + 48 + 12 + 236 + 20 = **544**, the same as the Steps card, so the two chart cards read as one family and their tabs and plots line up when scrolled past each other.

- The stats grid, its content, colouring and sub-labels are unchanged (slice P3, §8 "Goal-direction colouring").
- Range tabs span the full card width. At 360 dp each segment is 57.6 × 48 (meets the 48 dp minimum).
- **Font scale ≥ 1.3:** the stats become the vertical list (label left, value right, 48 rows) in the order 7-day average, To target ("Set a goal" link under its value when no goal), vs last week, 4-week rate (DESIGN.md §5.6, unchanged). The goal meta wraps (PROPOSAL A). Range tabs stay one row (2–3 character labels). The readout may wrap to two lines (engine `min-h-8` grows). Skia axis and goal labels do not scale (engine limitation, CLAUDE.md). `headline` caps at 1.3×.

### WC3. Components and props

| Element | Component (DESIGN.md) | Content / props |
|---|---|---|
| Weight card | Card §5.5 + Stat §5.6 + Odometer §5.19 + Range tabs §5.7 + Chart §6 (`mode="line"`) | Existing card; adds range tabs and the chart under the stats. Hidden until the first weight entry (unchanged) |
| Header, goal meta, stats, "Set a goal" | unchanged (slice P3) | Header row: PROPOSAL A |
| Range tabs | `RangeTabs` §5.7 | `items`: `1W` "1 week" · `1M` "1 month" · `3M` "3 months" · `1Y` "1 year" · `All` "All time" (label · a11y label). `accessibilityLabel` "Weight chart range" (tablist name). `value` = the card's range state, default `1M`, in memory (survives tab switches, resets on app restart and when the card unmounts after the last entry is deleted). `onChange` sets the range and announces the new summary (WC9) |
| Chart | `Chart` (`src/chart/`, never edited by this page) | Props in WC4. **Keyed on `today` and `units`** (design call): a midnight rollover or a unit switch remounts it instead of running the range zoom (DESIGN.md §4.9: unit changes never animate) |
| Readout | the Steps card's `Readout` part (caption date part, body-sm 600 tabular values) | Same part, not a copy (implementer note WC12). No visual change |
| Skeleton | Skeleton §5.16 | WC6 |

No new components. No change to `Chart`, `RangeTabs`, `StatView` or `Button`.

### WC4. Chart content

| Prop | Value |
|---|---|
| `mode` | `'line'`: `data` trend line (`stroke-trend` 3), `data-raw` raw dots (4 dp; 6 dp on `1W`), amber now-dot with the 4 dp gap, dashed goal line |
| `range` / `today` | card state / `useToday()` |
| `values` | every weight entry (`toPoints(entries.weight)`), each converted to the display unit and **rounded as shown** (1 decimal), so a dot sits exactly at the number the readout prints |
| `line` | `trendSeries` over the stored **kg** points, then each value converted to the display unit **without rounding** (design call): the line stays smooth, and its window math is the stat's, so with today logged the readout's "trend 82.6" equals the `7-day average` 82.6. Text rounds the trend to 1 decimal wherever it is printed or spoken |
| `goal` | the goal target in the display unit, rounded as shown (so the line sits where its label says), or `null` |
| `goalLabel` | "Goal 78.0 kg" / imperial "Goal 172.0 lb"; `undefined` when no goal |
| `formatTick` | number only, no unit. Decimals are decided **per tick set** from the tick step (design call): step ≥ 1 → whole ("83"); 0.1 ≤ step < 1 → 1 decimal ("82.5"); step < 0.1 → 2 decimals ("82.45", only on near-flat `1W` data). One precision per axis, never "83 / 82.5 / 82" |
| `renderReadout`, `a11yLabel`, `a11yValue` | WC5, WC9 |
| `emptyText` | "Your trend line starts with your first entry." (required prop; not reachable while the card hides) |
| `onePointText` | "Log a few more days to see your trend." |
| `emptyRangeText` | per range (WC11) |
| `land` | WC7.4 |

- **Tick step:** the page gets it without touching the engine: `chartYScale('line', valuesInWindow, trendInWindow, goal, true)` (exported, pure, the same call the engine makes) → `ticks[1] − ticks[0]`. The window comes from `rangeWindow`, which the page already uses for the summary. In lb the step is almost always ≥ 1, so lb labels read whole.
- **Goal line:** one dashed `chart-goal` line with its label right-aligned above it (DESIGN.md §6.2), the same for lose, gain and maintain (user decision). It joins the y domain only within one data span of the data; otherwise the engine pins "Goal 70.0 kg" to the plot's bottom edge (target below the data: usually lose) or top edge (above: usually gain), with no line. **Maintain** pins to whichever side its target is on. The y axis keeps the data's own scale.
- **Now-dot:** on the trend line's last point, which is the day of the latest weight entry, at the **trend** value of that day (not the raw weight). When today is not logged, the dot sits left of the plot's right edge (the window always ends today); the empty strip to its right is the unlogged days, shown honestly, never extrapolated.
- **Trend gaps:** the line breaks after 7 or more days without an entry; raw dots continue (engine).
- **No direction colouring on the chart** (as W5): line and dots stay `data` / `data-raw` whether the trend moves toward or away from the goal. Toward / away lives in the stats, in words.
- **Amber:** only the now-dot. The scrub marker is `chart-scrub`.

### WC5. Readout, resting and scrub

Format (engine row, page content): date part `caption` 500 `text-secondary` · " · " `text-secondary` · values `body-sm` 600 tabular `text`. The unit follows the raw value only; "trend" is a word inside the value run, as "avg" is on the Steps card.

| Moment | Metric | Imperial |
|---|---|---|
| Resting, latest entry today | Today · 82.4 kg · trend 82.6 | Today · 181.7 lb · trend 182.1 |
| Resting, latest entry yesterday (design call, the Steps pattern) | Yesterday · 82.4 kg · trend 82.6 | Yesterday · 181.7 lb · trend 182.1 |
| Resting, latest older | Latest Sat 28 Nov · 82.4 kg · trend 82.6 | Latest Sat 28 Nov · 181.7 lb · trend 182.1 |
| Scrub (a day with an entry) | Mon 23 Nov · 83.0 kg · trend 82.9 | Mon 23 Nov · 183.0 lb · trend 182.8 |
| Scrub, trend null for that day | Mon 23 Nov · 83.0 kg | Mon 23 Nov · 183.0 lb |
| One entry in total, resting | Log a few more days to see your trend. (engine `onePointText`) | same |
| One entry in total, the dot scrubbed | Mon 30 Nov · 82.4 kg (no trend part: one entry is not a trend) | Mon 30 Nov · 181.7 lb |

- The engine's trend has a value on every day that has an entry (its window holds that entry), so "trend null" should not occur; the rule is there so the readout never prints "trend —" or "trend NaN".
- Values: raw = the rounded dot value with 1 decimal; trend = the unrounded trend rounded to 1 decimal.
- The resting trend is the trend at the latest entry; the `7-day average` stat's window ends today. They match while today is logged and can differ when it is not. Keeping two words ("trend" in the chart, "7-day average" in the stat) is deliberate, so two different numbers never share one name (design call).
- Scrub snaps to days with an entry; on `1Y` and `All` to the drawn (downsampled) dots. The marker sits on the trend line (engine). The readout returns to resting 1.5 s after release.
- Overflow: the longest resting string at 1.0× and 360 dp, "Latest Wed 30 Sep · 881.8 lb · trend 881.8", is estimated at about 270 of 288 dp: one line. Above 1.0× it may wrap (WC2).

### WC6. States

| State | Weight card | Chart |
|---|---|---|
| **First run** (no weight entries) | Not rendered, no gap (unchanged; design call) | — |
| **One entry** | Stats per slice P5 | Single amber now-dot only (no line, no raw dot); readout "Log a few more days to see your trend."; goal line or pinned label when a goal is set (flat data gets ±1 unit, so a far goal pins) |
| **Fewer than 7 days** (2–6 entries) | `vs last week` / `4-week rate` "—" per P5 | Trend from the entries that exist (mean of 1–6 days); raw dots; normal readout |
| **No entries in the selected range** (older entries exist; possible on `1W` `1M` `3M` `1Y`, never on `All`) | Stats unchanged (they read the last 7 / 14 / 28 days, not the range) | Baseline + centred "No weight entries in the last week" (per range, WC11); no gridlines, goal line or now-dot (engine); x labels stay; tabs stay active |
| **Goal not set** | No meta; `To target` "—" + "Set a goal"; nothing coloured (unchanged) | No goal line, no label |
| **Goal far outside the data** | unchanged | Pinned "Goal 70.0 kg" at the bottom edge (lose), top edge (gain), or the target's side (maintain); no line; y axis keeps the data scale |
| **Goal reached** | `To target` "Reached" + check, lead `positive` (unchanged) | Nothing extra: the trend sits at or past the dashed line |
| **Today not logged** | Log card A above | Readout "Yesterday · …" or "Latest Sat 28 Nov · …"; now-dot on the latest entry, left of the right edge |
| **Gap of 7+ days** | per stats rules | Trend breaks; dots continue |
| **Years of data** | — | Engine downsampling on `1Y` / `All`; scrub snaps to drawn dots |
| **Loading** (read slower than the 500 ms splash cap) | Skeleton in the card's real shape (design call; stat-block layout is PROPOSAL B): title bar 120 × 16 (`radius-full`) → stat blocks → `space-5` → tabs track full width × 40 (`radius-full`) → `space-3` → chart block full width × 236 (`radius-sm`); all `surface-sunken`, static, no shimmer; total 544 | Content replaces it with the `dur-quick` fade (§5.16); the cards below do not move because the heights match |
| **Midnight / resume** | Stats update without motion | Chart remounts (keyed on `today`): no zoom; "Today" becomes "Yesterday" without motion |
| **Unit change** (made in Settings) | Values in the new unit on return, no motion (Q2) | Chart remounts (keyed on `units`): no zoom, ever, even if the screen was not frozen while hidden |
| **Database error** | The dashboard error block replaces everything (§9) | |

Overflow at 360 dp: stats as slice P5 ("881.8 lb", "−27.3 lb/wk" wrap the unit, never truncate). Goal label longest "Goal 881.8 lb" (Skia caption, about 80 dp).

### WC7. Motion

Gate (find-animation-opportunities): the card is read every morning, so nothing on it moves on app open, resume, tab return or unit change except the existing cold-start entrance. Weight is logged about once a day, so the landing is "occasional" with a named purpose (state indication: it shows where today's number moved the trend). Range changes and scrub are occasional and engine-owned. **No new motion is added:** the weight chart reuses the engine's zoom, crossfade and landing, `Rise`, and `delays()`. t = 0 is the moment the write resolves (Undo: the restore write).

#### WC7.1 Events (plugs into `delays(cause, aboveChanged)`)

| Event | `delays()` | Log card | Stats | Landing | Snackbar |
|---|---|---|---|---|---|
| "Log weight" (log card), first save today (A → B) | `sheet`, true | A → B at 100 (P7.2 a) | 160 | **at 160** | none |
| `+` → Today, today not logged | `sheet`, true | A → B at 100 | 160 | **at 160** | none |
| `+` → Today or edit icon, today's value changed (stays B) | `sheet`, false | odometer at 100 (S7) | 100 | **at 100** | none |
| Backdate newer than the latest entry (today not logged, e.g. Yesterday when the last log is 3 days old) | `sheet`, false | sub-line crossfades at 100 (P7.2 d) | 100 | **at 100** | 200 |
| Save over the latest entry's own day (not today) with a new value | `sheet`, false | sub-line crossfades if its text changed | 100 | **at 100** | 200 |
| Backdate older than the latest entry | `sheet`, false | unchanged | 100 | none: the new dot and the trend change appear at once | 200 |
| Edit that moves today's entry to another day | `sheet`, true | B → A at 100 (P7.2 e) | 160 | none (moves never land; design call, SP7.6) | 200 |
| Same value saved again | — | nothing moves | — | none | none |
| Undo of a deleted entry that was the latest | `undo` | A → B at 0 if it was today's (U2) | 60 | **at 60** | — |
| Undo of a deleted older entry | `undo` | — | 60 | none | — |
| Goal saved / cleared / undone from the goal meta | as P7.4 | — | G3/G4 at 160 (Undo 60) | none; the engine moves the goal line and y domain on the reload render (≈ 0) and crossfades the labels, as W-G5 | Clear: 200 |

Budget: the longest sequence (first save today) is at rest at about 160 + 195 = 355 ms, inside the ~450 ms budget.

#### WC7.2 The card appears or leaves

- **First weight save ever:** the log card switches at 100 (P7.2 b) and the weight card **enters** at 160 (`Rise`: opacity `spring-effects-default` + rise `entrance-rise` → 0 `spring-spatial-default`). The chart mounts inside it already in its one-point state: one amber dot, no landing (the engine never lands on mount). At rest ≈ 355 ms. Reduced motion: the card appears.
- **Undo that restores the only entry:** the card re-enters at 60 (U3), chart in the one-point state, no landing.
- **Deleting the last entry:** the card exits at 100 (D5: opacity → 0, `spring-effects-fast`, then removed; Steps today and the cards below move up with the existing layout transition). The chart leaves with the card; it does not empty out first.
- **Deleting the latest entry, others remain:** stats at 100, or 160 when today's entry was deleted (log card B → A). The trend now ends on the previous entry and the now-dot jumps there instantly: **no landing**, nothing arrived. If the y domain changes, the engine zooms it at once, behind the closing sheet.
- **Cold start:** the card enters at its stagger slot (SP7.1 / W7 e), chart fully drawn inside it. No draw-on.

#### WC7.3 Range change (engine)

| Element | Property | Token | Reduced motion |
|---|---|---|---|
| Range tabs thumb | translateX + width | `spring-spatial-fast` | instant |
| Plot (line, dots, gridlines, now-dot) | matrix zoom to the new window and y domain; stroke stays 3 dp | `spring-spatial-default` | `dur-quick` crossfade of the new state |
| Y, x and goal labels | crossfade old → new | `dur-quick`, `ease-standard` | same crossfade |
| Readout | resting text of the new range, instant; a running scrub is cleared | — | — |

TalkBack announces the new summary (polite, WC9).

#### WC7.4 Landing (`land`)

`land = { key, delay }`, the weight chart's **own** counter (a steps or waist event never lands the weight chart). The Dashboard bumps it **only** when a weight save or a weight Undo makes or changes the **latest** weight entry: today's first save; a changed value on the latest entry's day; a backdated save newer than the latest; the Undo of a deleted latest entry. `delay` = that event's `stats` delay (WC7.1). Never on mount, resume, tab return, import, delete, move, an older backdate, the same value, a goal change, a target change or a unit change. The engine draws the landing: the trend's last segment grows from the previous trend point to the new one (`spring-spatial-default`), the now-dot scales 0.4 → 1 (`spring-spatial-default`) and fades 0 → 1 (`spring-effects-default`). Reduced motion: the engine skips it; the dot is simply there.

#### WC7.5 Reduced motion

Every row above has its fallback: card entrance and exit instant, stats instant swap, landing skipped, range zoom → `dur-quick` crossfade, thumb instant, snackbar `dur-quick` fade. Scrub marker: opacity only (engine).

#### WC7.6 Must not animate (gate rejections)

- Line draw-on at app open, tab return or after a range change (read daily; it delays reading).
- Raw dots fading, growing or staggering in, on any event. Data the user reads is drawn at once; the landing is the chart's only save motion.
- A "new dot" pop or highlight for an older backdate (the latest point did not change).
- Any pulse, glow or breathing on the now-dot (decoration on a working chart).
- A celebration when the trend crosses the goal line (the "Reached" check and green are the signal; §4.13 stays the only celebration).
- The chart on a midnight rollover or a unit change (remounts, DESIGN.md §4.9).
- An odometer or count in the readout while scrubbing (text swaps instantly; scrub tracks the finger 1:1).
- Auto-scroll to the chart after a save (moves the page under the user's eyes).
- A stagger between the stats and the chart, or inside the stats grid.

### WC8. Snackbars and announcements

Unchanged from slice P8. One addition: a range change announces the new chart summary (polite). No new snackbar.

### WC9. Accessibility

- **Focus order:** … log card → waist prompt (if shown) → **weight card**: title "Weight" (header) → goal meta, if set → `7-day average` → `To target` (then "Set a goal" when no goal) → `vs last week` → `4-week rate` → range tabs ("1 week" … "All time", selected state) → chart → Steps today → …
- **Range tabs:** role `tablist`, name "Weight chart range"; tabs "1 week", "1 month", "3 months", "1 year", "All time".
- **Chart:** one element, role `adjustable`; swipe up / down steps entry by entry (the drawn dots on `1Y` / `All`); tap and adjustable actions are the non-drag alternative (WCAG 2.5.7).
- **Chart label (summary):**
  - Two or more entries in the range: "Weight, last month. Trend from 83.4 to 82.6 kilograms, down 0.8. Goal 78.0 kilograms." Imperial: "Weight, last month. Trend from 183.9 to 182.1 pounds, down 1.8. Goal 172.0 pounds." "From" is the first trend point in the range, "to" the last, both 1 decimal; the change is the difference of those two spoken numbers ("down 0.8" / "up 0.3" / "no change"), so the sentence always adds up. Range words: last week · last month · last 3 months · last year · all time. The goal sentence only when a goal is set (lose, gain and maintain alike, matching the visible label).
  - One entry in the range: "Weight, last week. One entry, 82.4 kilograms. Goal 78.0 kilograms." (imperial "… One entry, 181.7 pounds. Goal 172.0 pounds.")
  - Empty range: "Weight, last week. No entries in this range." No goal sentence, because nothing is drawn (design call, as W9).
- **Chart value:**
  - Resting: "Today, 82.4 kilograms, trend 82.6" · "Yesterday, 82.4 kilograms, trend 82.6" · "Latest, Saturday 28 November, 82.4 kilograms, trend 82.6". Imperial: "Today, 181.7 pounds, trend 182.1".
  - Selected: "Monday 23 November, 83.0 kilograms, trend 82.9" · imperial "Monday 23 November, 183.0 pounds, trend 182.8".
  - One entry in total, or a null trend: no trend part ("Monday 30 November, 82.4 kilograms").
- **Range change:** announce the new range's summary (polite), as Steps and Waist.
- **Stats, goal meta, "Set a goal", focus return after sheets:** unchanged (slice P9).
- **Touch targets:** range segments 57.6 × 48 at 360 dp (≥ 60 wide from 372 dp up); goal meta 48; the whole plot is the scrub area.
- **Contrast** (tokens only, DESIGN.md §1.3): trend `data` 11.9 / 4.1, now-dot 10.0 / 3.2, goal line and label `chart-goal` 7.6 / 6.5 on `surface`. Light-theme raw dots stay intentionally faint (2.4): the trend line carries the reading, and every day's number is in the readout and the chart value.
- **Colour is never alone:** the goal is a dashed line with a text label; direction is in the stats' signs and words.
- **Reduced motion:** WC7.5.

### WC10. Responsive, font scale, themes

- **Compact (360–599 dp):** as sketched. At ≥ 600 dp the column is 640 wide and the card is unchanged, with wider segments and a wider plot.
- **Font scale:** WC2.
- **Light and dark:** semantic tokens only. Dark (the morning-in-dim-light reference): mint trend on `surface`, deep-teal raw dots, amber now-dot. Light: deep-teal `data` line, faint `data-raw` dots, deep-amber now-dot, `chart-goal` grey dashes. No new colour. The light range-tab thumb border is still the open DESIGN.md §5.7 item (WC13).

### WC11. UX copy

| Where | Metric | Imperial |
|---|---|---|
| Range tabs (visible · TalkBack) | 1W 1M 3M 1Y All · 1 week, 1 month, 3 months, 1 year, All time · tablist "Weight chart range" | same |
| Readout, resting | Today · 82.4 kg · trend 82.6 · Yesterday · 82.4 kg · trend 82.6 · Latest Sat 28 Nov · 82.4 kg · trend 82.6 | Today · 181.7 lb · trend 182.1 · Yesterday · 181.7 lb · trend 182.1 · Latest Sat 28 Nov · 181.7 lb · trend 182.1 |
| Readout, scrub | Mon 23 Nov · 83.0 kg · trend 82.9 · (no trend) Mon 23 Nov · 83.0 kg | Mon 23 Nov · 183.0 lb · trend 182.8 · Mon 23 Nov · 183.0 lb |
| Goal label | Goal 78.0 kg | Goal 172.0 lb |
| Y ticks | 83 · 82.5 · 82.45 (precision per tick set, no unit) | 184 · 182 · 180 |
| `onePointText` | Log a few more days to see your trend. | same |
| `emptyText` (not reachable) | Your trend line starts with your first entry. | same |
| `emptyRangeText` | 1W No weight entries in the last week · 1M No weight entries in the last month · 3M No weight entries in the last 3 months · 1Y No weight entries in the last year · All (never shown) No weight entries yet | same |
| Chart label | Weight, last month. Trend from 83.4 to 82.6 kilograms, down 0.8. Goal 78.0 kilograms. · Weight, last week. One entry, 82.4 kilograms. Goal 78.0 kilograms. · Weight, last week. No entries in this range. | Weight, last month. Trend from 183.9 to 182.1 pounds, down 1.8. Goal 172.0 pounds. · Weight, last week. One entry, 181.7 pounds. Goal 172.0 pounds. · Weight, last week. No entries in this range. |
| Chart value | Today, 82.4 kilograms, trend 82.6 · Latest, Saturday 28 November, 82.4 kilograms, trend 82.6 · Monday 23 November, 83.0 kilograms, trend 82.9 | Today, 181.7 pounds, trend 182.1 · Latest, Saturday 28 November, 181.7 pounds, trend 182.1 · Monday 23 November, 183.0 pounds, trend 182.8 |
| Card, stats, snackbars, announcements | unchanged (slice P10, Q2) | unchanged (settings.md §11.2) |

Dates follow the device locale (examples en-GB). Imperial examples use 82.4 kg = 181.7 lb, 82.6 = 182.1, 83.0 = 183.0, 82.9 = 182.8, 83.4 = 183.9, 78.0 = 172.0.

### WC12. Implementer notes

- `WeightCard` gets `today`, `entries` (weight, date ASC) and `land`; it holds `range` (`useState<Range>('1M')`) like `StepsCard`. Range tabs and chart sit under the stats, `mt-5` then `mt-3`, as the Steps card.
- Chart key: today + "|" + units (one string), so either change remounts it.
- Move the Steps card's private `Readout` to `src/features/dashboard/Readout.tsx` and use it in both cards (no visual change).
- `eventMotion()` (`src/lib/dashboardMotion.ts`): `lands` becomes true for weight by the same rule as steps (save: not a move, value changed, date ≥ the previous latest; undo: the restored row was the latest). Extend its tests. `index.tsx` keeps a second counter for weight, bumped with `landAt`-style code at the event's `stats` delay.
- Tick precision via the exported `chartYScale` + `rangeWindow` (WC4); trend from kg via `trendSeries`, converted without rounding.
- Skeleton (`Skeleton()` in `index.tsx`): the weight block gets the tabs track and chart block (WC6), and PROPOSAL B if approved.
- No change to `src/chart/`.
- **Check by hand** (first use of `line` mode on a device): both themes; trend + dots + now-dot gap; goal line, pinned label for lose (bottom), gain (top) and a far maintain target; y-tick precision on `1W` with near-flat data; scrub readout in kg and lb; range zoom across all five ranges, including `All` with years of data; landing after "Log weight", after an edit of today and after Undo; no landing after an older backdate, a delete or a move; no zoom after a unit change or past midnight; one-point and empty-range states; font scale 1.3 and 2.0; the goal label not colliding with a y label (engine; report only).

### WC13. Proposals, design calls and open decisions

**User review (2026-12-04):** PROPOSAL A and PROPOSAL B accepted; every design call below accepted (call 5, "Yesterday", confirmed on its own); the range-segment wording is corrected to the 48 dp minimum.

**PROPOSALs (accepted):**

- **PROPOSAL A: header row grows instead of a fixed 48.** The weight header is `h-12`; the waist card's is `min-h-12`. At large font scales a long goal meta ("Goal: maintain 881.8 lb" at 2.0×) wraps to two lines and a fixed 48 row clips it. With `min-h-12` (row and meta pressable) the row stays 48 at 1.0× and grows when the text wraps. No change at normal sizes.
- **PROPOSAL B: skeleton stat blocks in the 2 × 2 grid.** Today's weight skeleton draws four 64 × 28 blocks in one wrapping row, which wraps 3 + 1 at 360 dp and matches no real stat position. Placing them at the four value positions (two per row, row height 60, `space-3` between) lets the loaded stats fade in exactly where their blocks were.

**Design calls:**

1. The weight card stays hidden on first run; the log card's first-run state is the call to action (no empty chart under it saying the same thing; matches Steps and Waist).
2. Raw values and the goal are rounded as shown; the trend is computed from stored kg and converted without rounding, and rounded only in text (WC4).
3. Y-tick precision is one per tick set: whole numbers, 1 decimal when the step is under 1, 2 decimals when it is under 0.1 (WC4).
4. The chart is keyed on `today` and `units`, so neither a midnight rollover nor a unit switch can zoom it.
5. The readout says "Yesterday · …" when the latest entry is yesterday (the Steps card's daily-cadence pattern), "Latest Sat 28 Nov · …" when older.
6. The readout and chart value keep the word "trend" (not "avg"): the resting trend is at the latest entry, while the `7-day average` stat ends today, so the two numbers can differ and must not share a name.
7. With one entry in total, the scrubbed readout and the chart value drop the trend part.
8. A move never lands, as SP7.6 (the brief's rule did not list moves either way).
9. Landing delays follow `delays()`: 160 when the log card switches, 100 otherwise, 60 on Undo (WC7.1).
10. The weight chart has its own landing counter.
11. The empty-range chart label has no goal sentence (nothing is drawn).
12. The resting chart value uses "Latest, Saturday 28 November, …" (the waist form).
13. The summary's change is the difference of the two spoken trend values.
14. Maintain's pinned goal label goes to the side the target is on.
15. No direction colouring on the chart.
16. The loading skeleton grows to the card's real 544 height (tabs track + chart block), so the cards below do not jump when content replaces it.

**Open items for the user (not blocking):**

- Range-segment rule: corrected (user, 2026-12-04) in §10 and SP9 to ≥ 48 × 48; five segments are 57.6 × 48 at 360 dp.
- DESIGN.md §3.1 lists `space-6` as the "space above a card's chart block", but all three chart cards use `space-5` above the tabs and `space-3` above the chart (§6 rhythm). A documentation mismatch only; nothing in this spec uses `space-6`.
- Engine behaviour to accept, not change (as for Steps): a data change that moves the y domain (a new low, a goal set) zooms at once on the reload render, not at the choreography delay; a wrapped readout at large font can change height between resting and scrubbing; Skia labels do not scale.
- The light-theme range-tab thumb border (2.6:1, DESIGN.md §5.7 open item) is still open.
- Do not decide alone: a goal-date estimate, a projection line, a maintain band, new or removed stats, a persisted range.

---

## Phase 1 slice: Log weight

### P1. Summary

- **Job:** log today's weight in three taps (Log weight → value → Save) and read the weight stats at a glance.
- **Audience and scene:** as §1 below: the owner, every morning beside the scale, low light, one hand, 10–30 s visits.
- **Mode:** Operate.
- **Primary action:** "Log weight" (amber `filled`, log card state A).
- **Design source:** `design/DESIGN.md` (§4 motion rewritten for this phase, §5.11 own sheet, §5.18 choice group, §5.19 odometer). Route `src/app/index.tsx` (Phase 2: `src/app/(tabs)/index.tsx`); the log sheet and goal sheet are in-tree overlays on this screen.
- **In:** top app bar (logo + `+`), log card (states A, B, first run), weight card (header + goal meta + 2 × 2 stats), goal sheet entry, snackbar, motion.
- **Out (later phases):** navigation bar (added in Phase 2, Q1), waist prompt, steps cards, waist card, chart block, range tabs, readout row, now-dot.

### P2. Layout

Single scrolling column inside safe areas, edge-to-edge behind transparent system bars. Gutter `space-4`, cards stacked with `space-3` gaps, content max width 640 centered. No navigation bar: bottom padding `space-12` + the bottom system inset. (Phase 2: navigation bar added, padding per Q1.)

```
┌ status bar (transparent) ───────────────┐
│ [t• tracker]                        [+] │  top app bar 64
│ ┌─────────────────────────────────────┐ │
│ │ Today's weight                      │ │  log card, state A
│ │ Last: 82.6 kg, yesterday            │ │
│ │ [            Log weight           ] │ │  filled (amber), full width
│ └─────────────────────────────────────┘ │
│ ┌─────────────────────────────────────┐ │
│ │ Weight        Goal: lose to 78.0 kg›│ │  header row 48; meta is a text button
│ │ 7-day average        To target      │ │
│ │ 82.6 kg              4.6 kg         │ │  headline / stat
│ │                      to go          │ │
│ │ vs last week         4-week rate    │ │
│ │ −0.4 kg              −0.3 kg/wk     │ │
│ └─────────────────────────────────────┘ │
└─────────────────────────────────────────┘

Log card, state B (today logged):
│ ┌─────────────────────────────────────┐ │
│ │ Today's weight                 [✎]  │ │  title row 48, edit icon button
│ │ 82.4 kg                             │ │  display + unit
│ └─────────────────────────────────────┘ │

First run (no weight entries):
│ [t• tracker]                        [+] │
│ ┌─────────────────────────────────────┐ │
│ │ Log your first weight               │ │
│ │ Weight is in kg.                    │ │
│ │ [            Log weight           ] │ │
│ └─────────────────────────────────────┘ │
│              (nothing else)             │
```

Vertical rhythm:
- Log card A: padding `space-5`; title (24) → `space-1` → sub-line (20) → `space-4` → button (48). Height 152.
- Log card B: padding `space-5`; title row (48, title left, edit icon right; the icon's 48 target overlaps the padding, its visual edge aligns with the content edge) → value (48). Height 136.
- Weight card: padding `space-5`; header row (48) → `space-2` → stats row 1 → `space-3` → stats row 2. Stats in two equal columns, gap `space-3`. No range tabs or chart this phase, and no placeholder for them.

### P3. Components

| Element | Component (DESIGN.md) | Content / props |
|---|---|---|
| Top app bar | Top app bar §5.3 | Leading: horizontal lockup (24 dp tall), not tappable, header "Tracker, dashboard". Trailing: icon button `plus`, label "Log weight", opens the log sheet (new, today). Fill `bg`, becomes `surface` when content scrolls |
| Log card | Card §5.5 + Button `filled` §5.1 / Icon button §5.2 + Odometer §5.19 | A: title "Today's weight", sub-line, full-width "Log weight" (opens log sheet, new, today). B: title, today's value (odometer, `display`) + unit, trailing `edit-2` "Edit today's weight, 82.4 kilograms" (opens log sheet, edit). First run: A with first-run copy |
| Weight card | Card §5.5 + Stat §5.6 + Odometer §5.19 | Header: title "Weight" + goal meta (only when a goal is set). 2 × 2 stats: `7-day average` (lead, `headline`), `To target` (`stat`), `vs last week` (`stat`, kg), `4-week rate` (`stat`, kg/wk). All stat values are odometers. Hidden until the first weight entry exists |
| Goal meta | Text button (no container) | `caption` `text-secondary` "Goal: lose to 78.0 kg" + trailing `chevron-right` `icon-xs` 16 in `text-secondary`, gap `space-1`. 48 dp touch target, ripple bounded to a `radius-full` pill around it. Opens the goal sheet (edit). ASSUMPTION: the chevron is the tappable cue (a bare caption does not read as a control) |
| "Set a goal" link | Text link in place of the `To target` sub-label | `caption` `text`, underlined, 48 dp touch target. Opens the goal sheet (new) |
| Goal sheet | `design/pages/goal-sheet.md` | |
| Log sheet | `design/pages/log-sheet.md` | |
| Snackbar | Snackbar §5.13 | Only for invisible effects (P8) |
| Navigation bar (Phase 2) | Navigation bar §5.4 | Dashboard selected (Q1) |

Stats, colouring and sub-labels follow §8 "Goal-direction colouring" below unchanged (lose / gain / maintain rules, "Steady", "away from goal", "to go", "Reached" + `check` 16 in `positive`). With no goal: no stat is coloured, no goal meta, `To target` shows "—" with the "Set a goal" link.

### P4. Typography, spacing, colour

As §5 and §6 below. Additions: goal meta chevron `text-secondary`; "Set a goal" link `caption` `text` underlined. The only amber on screen is the "Log weight" button (state A); in state B the screen has no amber at all, which is correct: there is nothing left to do today. Every text uses `font-sans`.

### P5. States

| State | Log card | Weight card |
|---|---|---|
| **First run** (no weight entries) | A, title "Log your first weight", sub-line "Weight is in kg." (Phase 2: "Weight is in lb." in imperial) | Not rendered (no gap left) |
| **Not logged today** | A, "Last: 82.6 kg, yesterday" (older: "Last: 82.6 kg, Sat 28 Nov") | Shown with current stats |
| **Logged today** | B: value + edit icon | Shown |
| **1 entry** | normal | `7-day average` = that value; `vs last week` "—" + "Needs last week's data"; `4-week rate` "—" + "Needs 4 weeks of data"; `To target` per goal |
| **Fewer than 4 weeks** | normal | `4-week rate` "—" + "Needs 4 weeks of data" |
| **No goal** | — | No meta; `To target` "—" + "Set a goal" link; nothing coloured |
| **Goal reached** | — | `To target` "Reached" + `check`, `positive` |
| **Loading** | The splash stays up until migrations and the first dashboard read finish (decided, P11). If the read takes > 500 ms the splash hides anyway and skeletons show (§5.16): log card skeleton as §9 below; weight card skeleton = title bar + four stat blocks (64 × 28) | |
| **Database error** | As §9 below (centered block, "Try again"). Phase 2: the navigation bar stays | |
| **Midnight / resume** | "Today" is recomputed on return to the foreground; B → A happens **without motion** (resume never animates) | Stats update without motion |

Overflow: as §9 below. Longest Phase 1 strings at 360 dp in a ~150 dp column: "400.0 kg" (`headline`), "−12.4 kg/wk" (`stat`). Never truncate; the unit wraps under the value if needed. Font scale ≥ 1.3: the 2 × 2 grid becomes a vertical list (label left, value right, 48 rows), per DESIGN.md §5.6.

### P6. Interactive elements and press feedback

| Element | Default | Pressed | Focus-visible | Disabled |
|---|---|---|---|---|
| `+` | `text` icon | ripple circle + icon `press-scale` | ring | n/a |
| Log weight | `accent` / `on-accent`, `radius-full` | ripple + morph to `radius-xs` + `press-scale-wide` | ring (follows shape) | n/a |
| Edit icon (log card B) | `text-secondary` icon | ripple circle + icon `press-scale` | ring | n/a |
| Goal meta | caption + chevron | ripple (pill), no scale | ring | n/a |
| "Set a goal" | underlined caption | ripple (pill), no scale | ring | n/a |

Cards themselves are not tappable in Phase 1 (only the controls inside them), so no card press feedback is specified; `press-scale-wide` is ready for when one is. Press springs per DESIGN.md §4.4: scale `spring-spatial-fast`, morph `spring-effects-default`. Reduced motion: ripple only.

### P7. Motion

Gate (find-animation-opportunities): the dashboard is opened daily, so motion exists only where the user decided it (entrance, odometer, sheet, press) and stays inside budget. Everything is on the UI thread; a save's JS work (write, re-read, re-render) happens while the sheet is closing and cannot stall it.

Times below are from the trigger. Tokens in DESIGN.md §4.

#### P7.1 Cold-start entrance (once per process start, after the splash)

| # | Element | Trigger | Property | Token | Delay | Reduced motion |
|---|---|---|---|---|---|---|
| E1 | Top app bar | — | none: it is the anchor | — | — | — |
| E2 | Log card | First frame the splash starts hiding | opacity 0 → 1; translateY `entrance-rise` (8) → 0 | `spring-effects-default`; `spring-spatial-default` | 0 | none: visible at once |
| E3 | Weight card (if it exists) | same | same | same | `stagger-entrance` (40) | none |

Budget: last element at rest ≈ 40 + 195 = 235 ms. Numbers are readable before that: opacity passes ~90% at ~100 ms (log card) and ~140 ms (weight card), well inside the ~300 ms rule. The entrance starts on the frame the splash is hidden (Android removes the splash without a fade; `setOptions({ fade })` is iOS-only), so the cards arrive as the splash leaves. The splash matches the theme (light variant on Paper, DESIGN.md §3.6), so nothing flashes Ink before the entrance in light mode. Not on resume, sheet close, theme change or re-render.

#### P7.2 Save choreography (log sheet Save)

t = 0 is the moment the write resolves (typically < 50 ms after the tap). Rule: stats start at `delay-follow` + `delay-cascade` (160) when the log card changes, otherwise at `delay-follow` (100).

**a. First save today (log card A → B):**

| # | Element | Property | Token | Delay | Reduced motion |
|---|---|---|---|---|---|
| S1 | Sheet + scrim | close (DESIGN.md §5.11) | `spring-spatial-default` | 0 | `dur-quick` fade |
| S2 | Log card content | sub-line + "Log weight" fade out; value + edit icon fade in in their B positions. The title stays still (same text in A and B); in first run it crossfades "Log your first weight" → "Today's weight" | out `spring-effects-fast`; in `spring-effects-default` | `delay-follow` 100 | instant swap |
| S3 | Log card height | 152 → 136 (layout transition) | `spring-spatial-default` | 100 | instant |
| S4 | Weight card | moves up with S3 (same layout transition) | `spring-spatial-default` | 100 | instant |
| S5 | Weight stats | odometer on changed digits; crossfade where `—` becomes a number or a value becomes "Reached" | §5.19 springs | 160 | instant swap |
| S6 | Stat colours and sub-labels | `text` ↔ `positive`; sub-label crossfade | `spring-effects-default` | 160 | instant |

Today's value gets **no** odometer here: it appears, there is nothing to roll from. Last element at rest ≈ 160 + 195 = 355 ms. No snackbar. TalkBack: "Weight saved: 82.4 kilograms for today."

**b. First ever save (first run):** S1, then S2–S3 at 100 (title crossfades to "Today's weight"), then the weight card **enters** at 160: opacity 0 → 1 (`spring-effects-default`) + translateY `entrance-rise` → 0 (`spring-spatial-default`), the same entrance as cold start. Its stats appear with it (no odometer). At rest ≈ 355 ms. Reduced motion: card appears instantly. No snackbar. TalkBack as a.

**c. Today's value changed (edit same day, or `+` replacing today's entry), log card stays B:**

| # | Element | Property | Token | Delay | Reduced motion |
|---|---|---|---|---|---|
| S1 | Sheet + scrim | close | `spring-spatial-default` | 0 | `dur-quick` fade |
| S7 | Today's value | odometer: changed digits roll in the direction of the change (lighter → digits move down) | §5.19 | 100 | instant swap |
| S5/S6 | Stats, colours | as a | as a | 160 | instant |

No snackbar. TalkBack: "Weight updated: 82.4 kilograms for today." Same value saved again: nothing moves.

**d. Backdated save (Yesterday / Other date):** S1; if today is not logged, the log card sub-line crossfades when the "Last:" entry changed (`spring-effects-fast` out, `spring-effects-default` in, at 100); stats S5/S6 at 100 (log card height unchanged); snackbar enters at 200 ("Weight saved: 82.4 kg for yesterday"). Reduced motion: instant, snackbar `dur-quick` fade.

**e. Edit that moves today's entry to another day:** S1; log card B → A at 100 (reverse of S2–S4: value + edit icon fade out `spring-effects-fast`, sub-line + button fade in `spring-effects-default`, height 136 → 152); stats at 160; snackbar at 200 ("Weight updated: 82.4 kg for Mon 30 Nov").

#### P7.3 Delete choreography (log sheet → Delete entry → confirm)

t = 0 is the moment the delete resolves.

| # | Element | Property | Token | Delay | Reduced motion |
|---|---|---|---|---|---|
| D1 | Dialog + its scrim | opacity → 0 | `spring-effects-fast` | 0 | `dur-quick` fade |
| D2 | Sheet + scrim | close | `spring-spatial-default` | 0 | `dur-quick` fade |
| D3 | Log card | B → A (as P7.2 e) | as e | 100 | instant |
| D4 | Weight stats | odometer / crossfade, colours | §5.19, `spring-effects-default` | 160 | instant |
| D5 | Weight card, if no entries remain | opacity → 0, then removed (it is the last card, nothing reflows below it); the log card switches to first-run copy in D3 | `spring-effects-fast` | 100 | instant removal |
| D6 | Snackbar "Entry deleted" + Undo | enter (§5.13), held `snackbar-hold-action` (10 s) | `spring-effects-default` + `spring-spatial-default` | 200 | `dur-quick` fade |

Focus after delete: the "Log weight" button.

**Undo delete** (tap Undo in the snackbar; t = 0 when the restore write resolves). Undo re-inserts the exact deleted row: weight, same date, same value (one upsert). Because opening any sheet dismisses the snackbar, nothing can have been written to that day in between.

| # | Element | Property | Token | Delay | Reduced motion |
|---|---|---|---|---|---|
| U1 | Snackbar | exit on tap (before the write resolves) | `spring-effects-fast` | 0 from the tap | `dur-quick` fade |
| U2 | Log card | A → B, as P7.2 a S2–S4 (title crossfades too if D3 had switched it to first-run copy) | as S2–S4 | 0 | instant |
| U3 | Weight card, if D5 removed it | enters: opacity 0 → 1 + rise `entrance-rise` → 0 | `spring-effects-default` + `spring-spatial-default` | `delay-cascade` 60 | instant |
| U4 | Weight stats (card still present) | odometer back to the pre-delete values; colours | §5.19, `spring-effects-default` | `delay-cascade` 60 | instant swap |

Today's value appears with the B state (crossfade, no odometer: nothing to roll from). No sheet is involved, so there is no `delay-follow`. At rest ≈ 60 + 195 = 255 ms. No new snackbar. TalkBack (polite): "Entry restored." Focus: if it was on the Undo button, it moves to the log card's edit icon. Undo of an entry from another day (a later History case) only moves the stats.

#### P7.4 Goal choreography (goal sheet Save or Clear goal)

t = 0 when the write resolves. Save: no snackbar (the change is visible). Clear goal: snackbar "Goal cleared" + Undo (row G5), the only way back from an instant clear.

| # | Element | Property | Token | Delay | Reduced motion |
|---|---|---|---|---|---|
| G1 | Sheet + scrim | close | `spring-spatial-default` | 0 | `dur-quick` fade |
| G2 | Goal meta | first goal: opacity 0 → 1; changed: text crossfade; cleared: opacity → 0 | in `spring-effects-default`, out `spring-effects-fast` | `delay-follow` 100 | instant |
| G3 | `To target` | "—" + link ↔ number ↔ "Reached": crossfade; number → number of the same length: odometer | §5.19 | 160 | instant |
| G4 | Stat colours and sub-labels | `text` ↔ `positive`; sub-label crossfade | `spring-effects-default` | 160 | instant |
| G5 | Snackbar "Goal cleared" + Undo (Clear goal only) | enter (§5.13), held `snackbar-hold-action` | `spring-effects-default` + `spring-spatial-default` | 200 | `dur-quick` fade |

TalkBack: "Goal saved: lose to 78.0 kilograms." / Clear: the snackbar's live region ("Goal cleared. Undo available.").

**Undo clear goal** (t = 0 when the restore write resolves): restores the previous `goal_direction` and `target_weight_kg` exactly, both in one transaction. Snackbar exits on the tap (`spring-effects-fast`). Then, with no sheet to wait for: G2 at 0 (goal meta fades in, `spring-effects-default`), G3 and G4 at `delay-cascade` 60 (`To target` crossfades from "—" + link back to the previous value; colours return). At rest ≈ 60 + 195 = 255 ms. Reduced motion: instant. TalkBack: "Goal restored."


#### P7.5 Other

| # | Element | Trigger | Property | Token | Delay | Reduced motion |
|---|---|---|---|---|---|---|
| M1 | Top app bar fill | Content scrolls past 0 / back | colour `bg` ↔ `surface` | `spring-effects-default` | 0 | instant |
| M2 | Press feedback | Press | per P6 | `spring-spatial-fast` / `spring-effects-default` | 0 | ripple only |

Rejected for this phase (gate): odometer or entrance on resume (daily, delays reading); stagger inside the stats grid (four numbers moving at different times reads as noise; they move together); a "success" pulse on the log card after save (the value appearing is the confirmation); scale on text links (jitter); motion on the midnight rollover (happens on resume, its cause is unseen).

### P8. Snackbar and announcements

| Event | Visible on the dashboard? | Snackbar | TalkBack (polite) |
|---|---|---|---|
| Save for today (first or changed) | Yes | none | "Weight saved: 82.4 kilograms for today." / "Weight updated: 82.4 kilograms for today." |
| Save for yesterday / another day | No | Weight saved: 82.4 kg for yesterday · Weight saved: 82.4 kg for Mon 30 Nov | the snackbar (live region) |
| Edit moving today's entry to another day | Partly (today empties; the destination is not visible) | Weight updated: 82.4 kg for Mon 30 Nov | the snackbar |
| Delete | Yes, but destructive | Entry deleted · Undo (10 s) | the snackbar ("Entry deleted. Undo available."); after Undo: "Entry restored." |
| Goal saved | Yes | none | "Goal saved: lose to 78.0 kilograms." |
| Goal cleared | Yes, but destructive and instant | Goal cleared · Undo (10 s) | the snackbar; after Undo: "Goal restored." |
| Undo fails | — | Couldn't undo. The entry is still deleted. · Couldn't undo. Your goal is still cleared. (no action, 4 s) | the snackbar |

Snackbar sits 16 dp above the bottom system inset (no navigation bar this phase). Phase 2: 16 dp above the navigation bar (Q3).

### P9. Accessibility (slice)

- Focus order: logo header → `+` "Log weight" → log card (title, button or value, edit) → weight card (title, goal meta, `7-day average`, `To target` incl. "Set a goal", `vs last week`, `4-week rate`) → navigation bar (Dashboard, Settings; Phase 2).
- Goal meta label: "Goal: lose to 78.0 kilograms. Edit goal." "Set a goal" label: "Set a goal".
- Odometer values expose the final value only (DESIGN.md §5.19); a roll is never announced digit by digit.
- Undo button: labels "Undo delete" / "Undo clear goal", 48 dp target, reachable by swipe navigation; with TalkBack on, the snackbar waits until it is acted on, replaced or a sheet opens (DESIGN.md §5.13). Focus is never moved to it automatically.
- Focus return from sheets: log sheet per log-sheet.md §10; goal sheet to the goal meta (or "Set a goal" after Clear).
- Everything else as §10 below (contrast, labels, targets, font scale).

### P10. UX copy (slice)

| Where | Copy |
|---|---|
| `+` label | Log weight |
| Log card | Today's weight · Last: 82.6 kg, yesterday · Last: 82.6 kg, Sat 28 Nov · Log weight |
| Log card first run | Log your first weight · Weight is in kg. (imperial: Weight is in lb.) |
| Edit icon | Edit today's weight, 82.4 kilograms |
| Weight card | Weight · Goal: lose to 78.0 kg · Goal: gain to 85.0 kg · Goal: maintain 80.0 kg |
| Stats | 7-day average · To target · vs last week · 4-week rate |
| Sub-labels | to go · Reached · Steady · away from goal · Needs last week's data · Needs 4 weeks of data · Set a goal |
| Snackbars | Weight saved: 82.4 kg for yesterday · Weight saved: 82.4 kg for Mon 30 Nov · Weight updated: 82.4 kg for Mon 30 Nov · Entry deleted [Undo] · Goal cleared [Undo] · Couldn't undo. The entry is still deleted. · Couldn't undo. Your goal is still cleared. |
| Announcements | Entry restored. · Goal restored. |

### P11. Assumptions and open decisions (slice)

- Decided (user, 2026-12-01): first-run sub-line "Weight is in kg." (the old line pointed at Settings, which does not exist yet). Phase 2: it follows the unit ("Weight is in lb.") and still does not point at Settings (brief example).
- Decided (user, 2026-12-01): the splash stays up until migrations **and** the first dashboard read finish (local, typically < 50 ms; cap 500 ms), so the entrance plays on real numbers instead of skeletons. Implementer: this changes the root layout's `HideSplash` (today it hides after migrations only).
- Decided (user, 2026-12-01): Undo on "Entry deleted" and "Goal cleared"; predictive back on sheets; light splash variant; scrim over the system bars. Specs in DESIGN.md §5.13, §5.11, §3.6.
- Implementer notes, in this order before motion work:
  1. Verify on the emulator and a real device that Manrope tabular figures render through `fontVariant: ['tabular-nums']` (equal widths for `0123456789` vs `1111111111` at `display`). The odometer depends on equal digit widths. Fallback if not: fixed-width cells sized to the widest digit, glyph centered (DESIGN.md §2).
  2. `HideSplash` change above; `app.json` splash plugin gets the light base + `dark` object (DESIGN.md §3.6); new asset `assets/images/splash-icon-light.png`. Needs a rebuild.
  3. `app.json` `android.predictiveBackGestureEnabled: true`, then the feasibility check in DESIGN.md §5.11 (Back still reaches JS with a sheet open; a way to get gesture progress without a new npm dependency). If Back no longer reaches JS, revert to `false` and report.
  4. Keyboard: try without a new library; `react-native-keyboard-controller` is approved if needed.
- ASSUMPTION: the goal meta carries a trailing `chevron-right` 16 as its tappable cue.
- ASSUMPTION: the entrance starts on the frame the splash is hidden.
- ASSUMPTION: saving the same value as today's existing entry moves nothing; TalkBack still says "Weight updated".
- Do not decide alone: adding stats, cards or actions; colouring "away from goal"; any confirmation on the daily path.

---

## Full v1 spec (later phases)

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
| Waist prompt card | Card + Button `tonal` | Title, sub-line, `tonal` "Log waist" (left-aligned, hugs label). Opens log sheet type waist, date today. Full spec: W3 |
| Weight card | Card + Stat row §5.6 + Range tabs §5.7 + Chart (line mode) §6 | Header row: title "Weight", trailing `caption` goal meta. Stats in a 2 × 2 grid (equal columns): row 1 lead `7-day average` (`headline`) + `To target` (`stat`); row 2 `vs last week` (`stat`, kg) + `4-week rate` (`stat`, kg/wk). Default range `1M` |
| Steps today card | Card + Progress bar §5.15 + Button `tonal` | Value `display` "6,240" + "of 10,000" (`title`, `text-secondary`), progress bar. Not logged: "Log steps" `tonal`. Logged: trailing `edit-2` "Edit today's steps" |
| Steps card | Card + Stat row + Range tabs + Chart (bars mode) | Stats: `7-day average` (lead, `headline`), `vs last week`, `Goal hit`. Default range `1M` |
| Waist card | Card + Stat row + Range tabs + Chart (`points` mode) | Superseded by W2–W5: stats `Latest` (lead) + `To target` / `vs previous` in a 2-column grid; ranges `1M` `3M` `1Y` `All`, default `3M` |
| Snackbar | Snackbar §5.13 | After any save from this screen |
| Navigation bar | Navigation bar §5.4 | Dashboard selected |

No new components beyond those already added to DESIGN.md (top app bar, navigation bar, stat, range tabs, progress bar).

Chart specifics per metric (grammar in DESIGN.md §6):

| | Weight | Steps | Waist |
|---|---|---|---|
| Mode | line | bars | points (W5) |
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
| Waist `vs previous` | lose: change < 0 · maintain: \|change\| ≤ 0.5 cm, "Steady" (W4) | `text`, "away from goal"; no target waist: `text`, no sub-label |
| Waist `To target` | lose: latest ≤ target · maintain: \|latest − target\| ≤ 1.0 cm: "Reached" + `check` (W4) | `text` distance + "to go"; no target: "—", sub-label "Optional, set in Settings" |
| Steps `7-day average` | ≥ daily target | `text` |
| Steps `vs last week` | change > 0 | `text` |
| Steps `Goal hit` | never coloured (it is a count) | `text`, "4 of 7", sub-label "last 7 days" |

No goal set at all: no weight stat is coloured; the goal line is absent; `To target` shows "—" and the "Set a goal" link (navigates to Settings and focuses the Goal section).

Colour is never alone: every coloured stat also has its sign and a sub-label in words ("Steady", "away from goal", "Reached"), and TalkBack reads "toward your goal" / "away from your goal".

### Motion

Gate results first (find-animation-opportunities): only moments that are occasional, have a named purpose, and stay in budget survive.

> Revised tokens: read the durations, curves and `spring-land` in this table through DESIGN.md §4.10 (no overshoot anywhere, user decision 2026-12-01). The cold-start entrance and the odometer the user approved for Phase 1 (slice P7) override the "staggered card entrance" rejection below; count-up numbers stay rejected.

| # | Element | Trigger | Property | Duration | Easing | Delay | Reduced motion |
|---|---|---|---|---|---|---|---|
| 1 | Chart (each) | Range tab change | x and y scale domains interpolate; marks recomputed per frame (zoom, not morph). Axis labels crossfade | `dur-range` 240; labels `dur-quick` 120 | `ease-standard` | 0 | Crossfade old/new chart, `dur-quick` |
| 2 | Range tab thumb | Range tab change | translateX | `dur-standard` 200 | `ease-standard` | 0 | Instant |
| 3 | Scrub marker + readout | Pan/tap starts | marker opacity 0→1; readout text swaps instantly | `dur-quick` | `ease-standard` | 0 | Same (opacity only) |
| 4 | Scrub marker | 1.5 s after release | opacity 1→0; readout returns to resting text | `dur-quick` | `ease-accelerate` | 1500 | Same |
| 5 | Now-dot "landing" (signature) | Save from log sheet that changes the latest point of a visible chart | trend path `end` extends from previous point to new point; dot scale 0.4→1 + opacity 0→1 | path `dur-standard`; dot `spring-land` (≈400 ms), opacity `dur-quick` | path `ease-decelerate` | 120 ms after the sheet finishes closing | Chart updates instantly, dot appears at full size |
| 6 | Log card A→B, Steps today card | Save | content crossfade + height change | `dur-standard` | `ease-standard` | together with #5 | Instant swap |
| 7 | Steps progress fill | Save of today's steps | fill length; colour switches to `positive` at the end if goal hit | `dur-fill` 400 | `ease-standard` | together with #5 | Instant |
| 8 | Waist prompt card | Waist logged | height → 0 + opacity → 0; cards below move up. Superseded for waist by W7 (W-S2/S3 at 100, landing W-S5 at 160) | `dur-standard` | `ease-accelerate` | together with #5 | Instant removal |
| 9 | Top app bar fill | Scroll past 0 | colour `bg` → `surface` | `dur-standard` | `ease-standard` | 0 | Instant |

Haptics: ASSUMPTION none in v1 (`expo-haptics` is not installed). If added later: `selection` on scrub start only.

Rejected (do not build): chart line draw-on at app open (read every day, decoration delays reading); staggered card entrance (app opened daily); count-up numbers on stats (data the user is reading); scrub marker easing (must track the finger 1:1); bottom-nav transitions (high frequency); ambient pulse on the now-dot (decoration on a working chart).

## 9. States

| State | Log card | Waist prompt | Weight card | Steps today | Steps card | Waist card |
|---|---|---|---|---|---|---|
| **Loading** (> 200 ms only) | Skeleton: title bar 120 × 16, button-shaped block 48 tall | hidden | Skeleton: title bar, 3 stat blocks (64 × 28), tabs track, plot block 184 tall `radius-sm` | Skeleton value block + progress track | as weight card | as weight card |
| **First run (no data at all)** | State A, title "Log your first weight", sub-line "Using kg and cm. You can change units in Settings." | Shown: "Measure your waist", "Once a week is enough." | Stats row and range tabs hidden. Plot area shows one `line` baseline across the plot and, at its right end, a hollow 10 dp ring (2 dp `outline`), the place where the first dot will land. Centered line above: "Your trend line starts with your first entry." | "—" + "of 10,000", empty track, `tonal` "Log steps" | Empty plot as weight, line: "Log steps to see your daily bars." Dashed target line still drawn with its label | Not rendered (W6); the "never" prompt is the first-run state |
| **1 data point** | normal | normal | Lead stat = that value. `vs last week` "—", sub-label "Needs last week's data". Plot: the single amber now-dot only, no line (the logo's dot). Readout: "Log a few more days to see your trend." | normal | One bar + dot, no average line | Single now-dot, no line; readout "Measure again next week to start your line." (W6) |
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
- **Touch targets:** all 48 × 48 dp minimum; range tab segments ≥ 48 × 48 (five segments are 57.6 wide at 360 dp); chart scrub area is the whole plot.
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
- DECIDED (waist brief, 2026-12-03): waist stats are coloured only when a waist goal is set; the goal is lose or maintain (W4).
- DECIDED (user, 2026-12-03): the waist prompt shows when the latest waist entry is 7 or more days old, or none exists. No setting (W6).
- ASSUMPTION: each chart keeps its own range (defaults weight 1M, steps 1M, waist 3M), in memory only, not persisted. Waist: DECIDED (user, 2026-12-03), ranges 1M / 3M / 1Y / All, no 1W (W3).
- DECIDED (user, 2026-12-01): steps `1Y` shows weekly bars and `All` monthly bars (mean daily steps per period, green when mean ≥ target), because daily bars cannot be drawn below ~1 dp. `1W`/`1M`/`3M` stay daily.
- ASSUMPTION: no haptics in v1.
- Do not decide alone: adding any stat, card or action beyond this list; colouring "away from goal" in red or amber.
