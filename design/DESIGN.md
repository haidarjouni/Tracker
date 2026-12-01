---
name: tracker
platform: android
mode: operate
themes: [dark, light]
source: design/logo (final brand kit)
---

# Tracker design system

The single source of truth for Tracker's visual system: tokens, components, chart grammar and motion. Page specs in `design/pages/` reference token and component names from this file and never introduce raw values. Why each choice exists is in `design/direction.md`.

Rules for implementers:
- Use semantic tokens only. Raw hex appears in this file and nowhere else.
- Skia chart code cannot read Tailwind classes. Generate one `src/theme/tokens.ts` from the tables below (same names) and feed both the Tailwind config and the chart from it. Do not keep a second hand-edited copy.
- All sizes are in dp (layout) or sp (type). NativeWind v4 uses `rem = 14` on native by default; define spacing, radii and font sizes in px in the theme (as below) so `1 unit = 1 dp`, not rem.

---

## 1. Colour

Theme follows the system (`userInterfaceStyle: automatic`). Dark is the reference theme; light is designed, not inverted. Material You dynamic colour is **off**: the palette is the brand.

### 1.1 Brand palette (fixed by the logo kit)

| Name | Hex | Role |
|---|---|---|
| Ink | `#0D1113` | Dark background; text on light |
| Paper | `#F2F5F4` | Text on dark; light background |
| Amber | `#FFB547` | Actions (button fills), selection, the "now" dot on dark |
| Deep amber | `#D97706` | The "now" dot on light (graphic only, never text) |
| Mint | `#5EEAD4` | Chart data: trend lines, steps data (dark) |
| Signal green | `#34D399` | Goal hit / toward-goal state only (dark) |

### 1.2 Semantic colour tokens

| Token | Dark | Light | Use |
|---|---|---|---|
| `bg` | `#0D1113` | `#F2F5F4` | Screen background |
| `surface` | `#151A1D` | `#FFFFFF` | Cards |
| `surface-raised` | `#1B2125` | `#FFFFFF` | Bottom sheet, dialog, menu (light adds `elevation-2`) |
| `surface-sunken` | `#242B30` | `#E6EBEA` | Segmented/tab track, tonal button fill, skeleton, pressed row |
| `line` | `#2A3237` | `#DCE2E0` | Dividers, chart gridlines (decorative, no contrast duty) |
| `outline` | `#6F7A78` | `#8A9492` | Input underline at rest, control boundaries (3:1 duty) |
| `text` | `#F2F5F4` | `#0D1113` | Primary text, icons |
| `text-secondary` | `#A3ADAB` | `#55605E` | Labels, helper text, axis labels, placeholders |
| `text-disabled` | `#6F7A78` | `#8A9492` | Disabled labels only (exempt from contrast) |
| `accent` | `#FFB547` | `#FFB547` | Filled-button fill, FAB-free primary action. **Fill only, never text on light** |
| `on-accent` | `#0D1113` | `#0D1113` | Text/icon on `accent` |
| `accent-container` | `#342B1B` | `#FFE9C8` | Selected nav indicator, selected chip fill |
| `on-accent-container` | `#FFB547` | `#0D1113` | Icon/text on `accent-container` |
| `now-dot` | `#FFB547` | `#D97706` | The latest-point dot in every chart (the logo dot) |
| `data` | `#5EEAD4` | `#0E8C7E` | Trend lines (weight, waist, steps 7-day avg), waist points, steps progress fill |
| `data-raw` | `#36786F` | `#62B4AB` | Raw daily weight dots ("faint") |
| `data-quiet` | `#34716A` | `#8DB5B0` | Steps bars on days below target |
| `positive` | `#34D399` | `#047857` | Goal-hit bars, toward-goal stat text, goal-hit check icons |
| `positive-container` | `#19342E` | `#E1EFEB` | Goal-hit badge background |
| `danger` | `#FF8A80` | `#C0392B` | Field errors, destructive text button |
| `on-danger` | `#0D1113` | `#FFFFFF` | Text on a `danger` fill (Delete in confirm dialog) |
| `chart-goal` | `#A3ADAB` | `#55605E` | Dashed goal / target line and its label |
| `chart-scrub` | `#F2F5F4` | `#0D1113` | Scrub hairline and scrub marker |
| `focus` | `#FFB547` | `#0D1113` | Focus ring (2 dp), focused input underline |
| `inverse-surface` | `#F2F5F4` | `#0D1113` | Snackbar background |
| `inverse-text` | `#0D1113` | `#F2F5F4` | Snackbar text |
| `scrim` | `#000000` @ 60% | `#0D1113` @ 40% | Behind sheets and dialogs |

Status/navigation bar: edge-to-edge, transparent; icons light in dark theme, dark in light theme.

### 1.3 Contrast record (WCAG 2.x, computed)

Text pairs (AA: 4.5:1 normal, 3:1 large):

| Pair | Dark | Light |
|---|---|---|
| `text` on `bg` / `surface` / `surface-raised` / `surface-sunken` | 17.3 / 16.0 / 14.8 / 13.1 | 17.3 / 19.0 / 19.0 / 15.8 |
| `text-secondary` on `bg` / `surface` / `surface-raised` / `surface-sunken` | 8.2 / 7.6 / 7.1 / 6.2 | 5.9 / 6.5 / 6.5 / 5.4 |
| `on-accent` on `accent` (buttons) | 10.8 | 10.8 |
| `on-accent-container` on `accent-container` | 7.9 | 16.0 |
| `positive` text on `surface` / `bg` | 9.1 / 9.9 | 5.5 / 5.0 |
| `danger` text on `surface-raised` / `bg` | 7.1 / 8.3 | 5.4 / 5.0 |
| `on-danger` on `danger` | 8.3 | 5.4 |
| `inverse-text` on `inverse-surface` | 17.3 | 17.3 |
| `text-disabled` on `surface` | 4.0 (exempt) | 3.1 (exempt) |

Graphics (AA non-text: 3:1 against the card they sit on):

| Element | Dark (on `surface`) | Light (on `surface`) |
|---|---|---|
| `data` trend line | 11.9 | 4.1 |
| `now-dot` | 10.0 | 3.2 |
| `positive` goal-hit bars | 9.1 | 5.5 |
| `outline` input underline (on `surface-raised`) | 3.7 | 3.1 |
| `focus` ring | 10.0 | 19.0 |
| `data-raw` dots | 3.4 | **2.4 (intentional)** |
| `data-quiet` bars | 3.1 | **2.2 (intentional)** |

The two light-mode values below 3:1 are deliberate: raw dots are "faint" by product decision, and below-target bars are context, not the reading. No meaning depends on them alone: the trend line (4.1) carries the weight reading; a bar's goal status is also encoded by position against the dashed target line and announced in the scrub readout and the chart's accessibility value. Do not darken them without re-checking that `positive` bars still stand apart (`positive` vs `data-quiet` light: 2.5).

Never: amber text on light surfaces (1.8:1); `#FFB547` dot on white; mint (`#5EEAD4`) or Signal green (`#34D399`) as light-theme graphics or text (1.4:1 / 1.9:1). Light theme uses the deep variants in the table.

### 1.4 Colour meaning (do not cross)

- **Amber = "act here / you are here".** Primary button fills, current selection, the now-dot. Nothing decorative. A screen has at most one filled amber button.
- **Mint = data.** Every measured series. Never a button, never a state.
- **Green = goal reached / moving toward the goal.** Never decoration, never "success" toasts.
- **No red for bad progress.** Moving away from the goal is shown in `text` with the signed number and words; `danger` is reserved for errors and deletion.

---

## 2. Typography

One family: **Manrope** (OFL, Google Fonts), weights 400, 500, 600. Embedded at build time with the `expo-font` config plugin (no runtime load, no flash). Numbers always use tabular figures (`fontVariant: ['tabular-nums']`) so values do not jitter while scrubbing.

ASSUMPTION: Manrope's `tnum` feature renders on Android through React Native's `fontVariant`. Verify on device at scaffold; fallback is Roboto (system) with the same scale.

Sizes in sp (follow system font scale). Tracking in em.

| Token | Size / line | Weight | Tracking | Figures | Use |
|---|---|---|---|---|---|
| `display-lg` | 56 / 64 | 600 | -0.02 | tnum | Log sheet numeric input |
| `display` | 40 / 48 | 600 | -0.02 | tnum | Today's weight, today's steps |
| `headline` | 28 / 36 | 600 | -0.01 | tnum | Lead stat (7-day average, latest waist) |
| `title-lg` | 22 / 28 | 600 | 0 | | Top app bar title, sheet title |
| `stat` | 20 / 28 | 600 | 0 | tnum | Secondary stat values |
| `title` | 16 / 24 | 600 | 0 | | Card titles, list primary values |
| `body` | 16 / 24 | 400 | 0 | | Body copy, list secondary |
| `body-sm` | 14 / 20 | 400 | 0 | | Helper text, dialog body, row meta |
| `label` | 14 / 20 | 600 | 0.01 | | Buttons, chips, range tabs, nav labels (12 sp there) |
| `caption` | 12 / 16 | 500 | 0.02 | tnum | Stat labels, axis labels, readout date, section headers |

Rules:
- Sentence case everywhere. No all-caps, no tracked eyebrow labels above headings.
- Units are set in `text-secondary` at the next size down beside the value: `82.4` (`display`) + ` kg` (`title`, 600). Steps: `8,412` + ` steps`.
- Minus sign is the true minus `−` (U+2212); positive changes carry `+`.
- Font scaling: `display-lg`, `display`, `headline` cap at `maxFontSizeMultiplier = 1.3` (already large). All other text scales to the system maximum (200%).

---

## 3. Spacing, layout, radii, strokes, elevation

### 3.1 Spacing (4 dp base)

| Token | dp | Typical use |
|---|---|---|
| `space-0.5` | 2 | Value-to-unit gap, icon optical nudge |
| `space-1` | 4 | Label-to-value inside a stat |
| `space-2` | 8 | Chip gap, icon-to-text |
| `space-3` | 12 | Gap between cards, between stats rows |
| `space-4` | 16 | Screen gutter, row horizontal padding |
| `space-5` | 20 | Card padding |
| `space-6` | 24 | Space above a card's chart block, sheet padding |
| `space-8` | 32 | Space above a section header in Settings |
| `space-12` | 48 | Bottom padding above the navigation bar |

Layout constants: top app bar 64; navigation bar 80; list row min 56 (two-line 72); touch target min 48 × 48 with 8 between; content max width 640 (centered on wider windows).

### 3.2 Radii

| Token | dp | Use |
|---|---|---|
| `radius-full` | 9999 | Everything that is a "stroke": buttons, chips, range tabs, track pills, nav indicator, progress bars, skeleton text bars |
| `radius-card` | 20 | Cards |
| `radius-sheet` | 28 | Bottom sheet top corners, dialogs (Material 3 value) |
| `radius-sm` | 12 | Skeleton blocks, date chip group, inline notices |

No square corners anywhere. No radius between 12 and 20 other than these.

### 3.3 Strokes

All strokes: round cap, round join (the logo's stroke rule).

| Token | dp | Use |
|---|---|---|
| `stroke-hairline` | 1 | Dividers, chart gridlines, scrub hairline |
| `stroke-goal` | 1.5, dash 6 / gap 6 | Goal and target lines (round-capped dashes) |
| `stroke-icon` | 2 at 24 dp icon | Icon set (Feather) |
| `stroke-underline` | 2 (focused 2, colour `focus`) | Numeric input underline |
| `stroke-trend` | 3 | Trend lines (weight, waist, steps average) |
| `stroke-casing` | 2 each side | `surface`-coloured underlay under the steps average line and around the now-dot, to separate them from bars and gridlines |
| `stroke-progress` | 8 | Steps progress track and fill |

### 3.4 Elevation

Dark: elevation is tonal only (`bg` → `surface` → `surface-raised`); no shadows. Light:

| Token | Light value | Use |
|---|---|---|
| `elevation-0` | none | Cards (white on Paper is the separation) |
| `elevation-2` | Android `elevation: 6`; shadow colour `#0D1113` at 12%, offset 0/4, blur 16 | Sheet, dialog, snackbar |

### 3.5 Icons

Feather, from `@expo/vector-icons` (ships with Expo; verify import at scaffold). 2 dp monoline, round caps and joins, matching the logo stroke. Sizes: `icon-md` 24 (default, nav, app bar), `icon-sm` 20 (inline with `body-sm`/`title`), `icon-xs` 16 (goal-hit check in rows). One style only (outline). Glyphs used: `bar-chart-2` (Dashboard tab), `list` (History tab), `settings` (Settings tab), `plus`, `edit-2`, `trash-2`, `x`, `calendar`, `check`, `chevron-right`, `download` (export), `upload` (import), `alert-circle` (errors). Banned: `activity` (heartbeat line), any arrow-up / trending-up glyph, dumbbell, flame.

### 3.6 Logo usage in the app

Use the files in `design/logo/final/`, never retype `tracker`.

| Place | File | Size |
|---|---|---|
| Dashboard top app bar (leading) | `tracker-horizontal-on-dark.svg` / `-on-light.svg` | 24 dp tall (≈112 dp wide, above the 96 dp minimum) |
| Splash | `export/expo/splash-icon.png` on `bg` | 120 dp (already in `app.json`) |
| Settings "About" footer | `tracker-stacked-on-dark.svg` / `-on-light.svg` | 64 dp tall |

Clear space ≥ the dot's diameter. Splash: ASSUMPTION add a light splash variant (`bg` Paper + on-light icon) through the splash plugin's dark/light config so light-theme users do not get an Ink flash; until then Ink is acceptable.

---

## 4. Motion

Personality: **calm and precise**. Material 3 standard curves, short durations, no bounce except one moment (the now-dot landing). Motion only shows a state change or where something came from. Implement with Reanimated on the UI thread.

### 4.1 Tokens

| Token | Value |
|---|---|
| `dur-quick` | 120 ms |
| `dur-standard` | 200 ms |
| `dur-range` | 240 ms |
| `dur-sheet-in` | 300 ms |
| `dur-sheet-out` | 200 ms |
| `dur-fill` | 400 ms |
| `ease-standard` | cubic-bezier(0.2, 0, 0, 1) |
| `ease-decelerate` | cubic-bezier(0.05, 0.7, 0.1, 1) (entrances) |
| `ease-accelerate` | cubic-bezier(0.3, 0, 0.8, 0.15) (exits) |
| `spring-land` | spring: stiffness 260, damping 20, mass 1 (≈8% overshoot, settles ≈400 ms) |

### 4.2 Reduced motion

When Android "Remove animations" is on (Reanimated `useReducedMotion()` / `AccessibilityInfo.isReduceMotionEnabled`): every spatial animation becomes a `dur-quick` opacity crossfade or an instant cut, as listed per element in the page specs. Springs become instant. Ripple stays (system-owned).

### 4.3 What never animates

Dashboard load (no entrance or stagger), stat numbers (no count-up), chart line draw-on, bottom-nav tab switches, list rows entering, scrub marker following the finger (1:1, no easing).

---

## 5. Components

Each entry: anatomy, tokens, states. "Pressed" on Android = Material ripple in `text` at 12% (bounded to the component shape) unless stated.

### 5.1 Button

| Variant | Fill | Text | Height | Use |
|---|---|---|---|---|
| `filled` | `accent` | `on-accent`, `label` | 48, `radius-full`, padding 24 | The one primary action per screen |
| `tonal` | `surface-sunken` | `text`, `label` | 48, `radius-full`, padding 20 | Secondary actions (Log steps, Log waist, Export, Import) |
| `text` | none | `text`, `label` | 48, padding 12 | Dialog actions, low-emphasis |
| `text-danger` | none | `danger`, `label` | 48, padding 12 | Delete entry |
| `filled-danger` | `danger` | `on-danger` | 48 | Confirm Delete in dialog |

States: disabled = fill `surface-sunken`, text `text-disabled`, no ripple, `accessibilityState.disabled`. Focus-visible (keyboard/D-pad) = 2 dp `focus` ring offset 2 dp. Loading = label replaced by a 20 dp indeterminate spinner in the text colour, width locked.

### 5.2 Icon button

48 × 48 touch area, 24 icon in `text`, ripple circle 40. Always has `accessibilityLabel`.

### 5.3 Top app bar (new)

Small top app bar, 64 tall, `bg` fill, no divider at rest; on scroll, fill becomes `surface` (`dur-standard` colour change, reduced motion: instant). Leading: logo (Dashboard) or `title-lg` title (History, Settings). Trailing: up to one icon button.

### 5.4 Navigation bar (new)

Material 3 navigation bar, 80 tall + bottom inset, fill `surface`, top `stroke-hairline` `line`. Three destinations: Dashboard (`bar-chart-2`), History (`list`), Settings (`settings`). Labels always visible (`label` at 12 sp). Selected: indicator pill 64 × 32 `accent-container`, icon `on-accent-container`, label `text`. Unselected: icon and label `text-secondary`. No motion on switch (high frequency); the indicator appears instantly.

### 5.5 Card

`surface`, `radius-card`, padding `space-5`, `elevation-0`. Never nested. Card title row: `title` left, optional trailing icon button or `caption` meta right, 48 tall to fit a target.

### 5.6 Stat (new)

Label (`caption`, `text-secondary`) above value (`headline` for the lead stat, `stat` for the rest) and unit. Optional one-line sub-label (`caption`, `text-secondary`). Value colour: `text`, or `positive` when the stat is toward the goal / goal hit. No boxes, no icons, no background tints. Empty value: `—` in `text-secondary` with a sub-label explaining what is needed. Accessibility: one focusable element per stat, label reads "<label>, <value with unit spelled out>, <toward/away from goal>".

Stats row: three stats in equal columns, gap `space-3`. At font scale ≥ 1.3 the row becomes a vertical list (label left, value right, 48 rows).

### 5.7 Range tabs (new)

Segmented control: track `surface-sunken`, `radius-full`, height 40 visual inside a 48 touch row, full card width. Five equal segments: `1W` `1M` `3M` `1Y` `All` (`label`). Selected segment: pill thumb in `surface` (dark) / `surface` with `elevation-0` and `outline` 1 dp border (light), text `text`. Unselected text `text-secondary`. Thumb slides between segments (`dur-standard`, `ease-standard`; reduced motion: instant). Accessibility: role `tablist`, each segment role `tab`, labels "1 week", "1 month", "3 months", "1 year", "All time", selected state exposed.

### 5.8 Filter chips (new)

Single-select row (History). Height 32 visual / 48 touch, `radius-full`, padding 16. Unselected: 1 dp `outline` border, text `text-secondary`. Selected: fill `accent-container`, text `on-accent-container`, leading `check` icon 16 (shape cue, not just colour). Gap `space-2`.

### 5.9 Numeric input (new)

Borderless: value centered in `display-lg`, unit in `title` `text-secondary` right of the value. Under it a `stroke-underline` line, 160 wide, round caps, `outline` at rest, `focus` when focused, `danger` when invalid. Placeholder (last logged value) in `text-secondary`. Helper/error line below in `body-sm` (`text-secondary` / `danger` with leading `alert-circle` 16). Keyboard: `decimal-pad` for weight and waist (accept `,` and `.`), `number-pad` for steps.

### 5.10 Date chips (new)

Chips `Today`, `Yesterday`, `Other date` (with `calendar` icon). Same anatomy as filter chips; selected uses `accent-container`. `Other date` opens the platform Material date picker (`@expo/ui` `DateTimePicker`, mode date, `maximumDate` today); after picking, that chip's label becomes the date (`Tue 24 Nov`).

### 5.11 Bottom sheet

Material 3 modal bottom sheet (`@expo/ui` `BottomSheet`, auto-height): `surface-raised`, top corners `radius-sheet`, drag handle 32 × 4 `outline` `radius-full`, 16 from top. Scrim `scrim`. Sits above the keyboard (IME inset). Dismiss: swipe down, scrim tap, system Back, close icon button. Motion: native Material sheet motion (target values `dur-sheet-in` `ease-decelerate` / `dur-sheet-out` `ease-accelerate`); reduced motion: `dur-quick` fade.

### 5.12 Dialog

Material 3 basic dialog: `surface-raised`, `radius-sheet`, padding 24, title `title-lg`, body `body-sm` `text-secondary`, actions right-aligned `text` buttons (destructive confirm = `filled-danger`). Focus moves to the dialog title; Back cancels.

### 5.13 Snackbar

`inverse-surface`, `radius-sm`, `body-sm` `inverse-text`, 48 min height, 16 above the navigation bar, 4 s. No action button in v1. Enters `dur-standard` `ease-decelerate` (opacity + 8 dp rise), exits `dur-quick` `ease-accelerate`; reduced motion: fade only. Announced to TalkBack as a polite live region.

### 5.14 List row (History, Settings)

Min 56 (one line) / 72 (two line), padding 16 horizontal, ripple full-bleed. Dividers: none between rows; month headers separate groups. Trailing value in `body` `text-secondary` (Settings) or date (History).

### 5.15 Progress bar (steps, new)

Track: `stroke-progress` line in `surface-sunken`, `radius-full`, full card width. Fill: same stroke in `data` from 0 to `min(steps/target, 1)`; when steps ≥ target the fill is `positive` and a `check` icon + "Goal hit" label appears beside the numbers. Fill change animates (`dur-fill`, `ease-standard`); reduced motion: instant. Accessibility: role `progressbar`, value "6,240 of 10,000 steps, 62 percent".

### 5.16 Skeleton

Static blocks in `surface-sunken` (`radius-sm` blocks, `radius-full` text bars) at the exact size of what they replace. No shimmer. Shown only if data takes longer than 200 ms; content replaces it with a `dur-quick` fade.

### 5.17 Inline notice (new)

`surface-sunken` fill, `radius-sm`, padding 12, `body-sm` `text`, leading icon 20. Used for "this day already has an entry" in the log sheet.

---

## 6. Chart grammar

One Skia chart component, two modes (line, bars). All charts share this grammar.

### 6.1 Frame

- Plot height 184 dp; full card width minus card padding.
- Gridlines: 3 horizontal `stroke-hairline` `line` at nice tick values; y labels `caption` `text-secondary`, right-aligned at the plot's right edge, 4 dp above each gridline (no y-axis line).
- X labels: `caption` `text-secondary` under the plot, 4–6 labels max. Format per range: `1W` weekday (`Mon`), `1M` day+month every 7 days (`2 Nov`), `3M` month (`Oct`), `1Y` 3-letter month every 2 months (`Jan`), `All` year (`2025`), or month + year when the span is under 2 years (`Mar 26`).
- Readout row: 32 dp row directly above the plot, always present (no layout shift). Resting: latest values. Scrubbing: the scrubbed day.
- Y domain: data min/max over the visible range, padded 10% each side, nice-rounded. The goal/target line is included in the domain only if it lies within one data-span of the nearest data edge; otherwise a pinned label `Goal 70.0 kg` sits at the plot's bottom (or top) edge in `chart-goal`, no line.
- Curves: monotone cubic (`d3.curveMonotoneX`): smooth like the logo stroke, never overshooting the data.

### 6.2 Marks

| Mark | Spec |
|---|---|
| Trend line | `data`, `stroke-trend`, round caps/joins |
| Raw dots (weight) | `data-raw`, 4 dp diameter (6 dp at `1W`) |
| Waist points | `data`, 6 dp, on the waist line |
| Steps bars | Vertical round-capped strokes from the baseline. `data-quiet` below target, `positive` at/above target. Width = min(14, 0.5 × slot) dp; minimum 2 dp |
| Steps average line | `data`, `stroke-trend`, on a `stroke-casing` underlay in `surface` |
| Goal / target line | `chart-goal`, `stroke-goal` dashed, label right-aligned above the line in `caption` (`Goal 78.0 kg`, `Target 10,000`) |
| Now-dot | `now-dot`, 10 dp diameter, 2 dp `surface` casing ring. Sits on the latest point of the trend line (steps: on top of the latest bar's average-line point). **The line stops 4 dp short of the dot** (the logo's gap, gap ÷ dot = 0.4) |
| Scrub marker | Vertical `stroke-hairline` `chart-scrub` across the plot + 8 dp `chart-scrub` dot with 2 dp `surface` casing on the trend line. While scrubbing, the now-dot stays but the gap closes (line drawn to the point) so only one emphasized point exists |

### 6.3 Data density

- Line mode at long ranges: downsample raw dots to at most one per 2 dp column (keep the day closest to the trend); draw the trend path from at most ~1 point per dp.
- Bars mode: `1W`, `1M`, `3M` = one bar per day. Decided by the user: `1Y` = one bar per week, `All` = one bar per month; a period bar's height is the mean daily steps, green when that mean ≥ target.

### 6.4 Interaction

- Scrub: horizontal pan (activates after 8 dp horizontal, fails after 8 dp vertical so page scrolling wins) or a tap places the marker on the nearest day with data. Release: marker and readout return to resting after 1.5 s, fading over `dur-quick`.
- Range change: the x and y domains animate from old to new (`dur-range`, `ease-standard`); marks are recomputed per frame from the animated scales, so the chart zooms rather than morphs. Gridline labels crossfade (`dur-quick`). Reduced motion: `dur-quick` crossfade between the two states.
- Accessibility: the chart is one focusable element, role `adjustable`, label = summary ("Weight, last month. Trend from 83.4 to 82.6 kilograms, down 0.8. Goal 78.0 kilograms."), value = the selected day; swipe up/down (increment/decrement actions) steps one day with data at a time. This is also the non-drag alternative for scrubbing.

---

## 7. Tailwind / NativeWind mapping

Colour tokens become CSS variables (RGB channels) switched by colour scheme, then exposed to Tailwind. ASSUMPTION: NativeWind v4 on SDK 58 is still unverified (spec open risk); confirm the dark-mode variable mechanism at scaffold. The values are the contract, the file shape below is guidance.

```js
// tailwind.config.js (theme.extend) — sizes in px so 1 unit = 1 dp
colors: {
  bg: 'rgb(var(--bg) / <alpha-value>)',
  surface: { DEFAULT: 'rgb(var(--surface) / <alpha-value>)',
             raised: 'rgb(var(--surface-raised) / <alpha-value>)',
             sunken: 'rgb(var(--surface-sunken) / <alpha-value>)' },
  line: 'rgb(var(--line) / <alpha-value>)',
  outline: 'rgb(var(--outline) / <alpha-value>)',
  text: { DEFAULT: 'rgb(var(--text) / <alpha-value>)',
          secondary: 'rgb(var(--text-secondary) / <alpha-value>)',
          disabled: 'rgb(var(--text-disabled) / <alpha-value>)' },
  accent: { DEFAULT: 'rgb(var(--accent) / <alpha-value>)',
            on: 'rgb(var(--on-accent) / <alpha-value>)',
            container: 'rgb(var(--accent-container) / <alpha-value>)',
            'on-container': 'rgb(var(--on-accent-container) / <alpha-value>)' },
  'now-dot': 'rgb(var(--now-dot) / <alpha-value>)',
  data: { DEFAULT: 'rgb(var(--data) / <alpha-value>)',
          raw: 'rgb(var(--data-raw) / <alpha-value>)',
          quiet: 'rgb(var(--data-quiet) / <alpha-value>)' },
  positive: { DEFAULT: 'rgb(var(--positive) / <alpha-value>)',
              container: 'rgb(var(--positive-container) / <alpha-value>)' },
  danger: { DEFAULT: 'rgb(var(--danger) / <alpha-value>)',
            on: 'rgb(var(--on-danger) / <alpha-value>)' },
  'chart-goal': 'rgb(var(--chart-goal) / <alpha-value>)',
  'chart-scrub': 'rgb(var(--chart-scrub) / <alpha-value>)',
  focus: 'rgb(var(--focus) / <alpha-value>)',
  inverse: { surface: 'rgb(var(--inverse-surface) / <alpha-value>)',
             text: 'rgb(var(--inverse-text) / <alpha-value>)' },
},
fontFamily: {
  // one entry per embedded weight; Android needs a family name per weight
  regular: ['Manrope_400Regular'], medium: ['Manrope_500Medium'], semibold: ['Manrope_600SemiBold'],
},
fontSize: {
  'display-lg': ['56px', { lineHeight: '64px', letterSpacing: '-1.12px' }],
  display:      ['40px', { lineHeight: '48px', letterSpacing: '-0.8px' }],
  headline:     ['28px', { lineHeight: '36px', letterSpacing: '-0.28px' }],
  'title-lg':   ['22px', { lineHeight: '28px' }],
  stat:         ['20px', { lineHeight: '28px' }],
  title:        ['16px', { lineHeight: '24px' }],
  body:         ['16px', { lineHeight: '24px' }],
  'body-sm':    ['14px', { lineHeight: '20px' }],
  label:        ['14px', { lineHeight: '20px', letterSpacing: '0.14px' }],
  caption:      ['12px', { lineHeight: '16px', letterSpacing: '0.24px' }],
},
spacing: { 0.5: '2px', 1: '4px', 2: '8px', 3: '12px', 4: '16px', 5: '20px',
           6: '24px', 8: '32px', 10: '40px', 12: '48px', 16: '64px' },
borderRadius: { sm: '12px', card: '20px', sheet: '28px', full: '9999px' },
borderWidth: { hairline: '1px', DEFAULT: '1px', 2: '2px' },
```

CSS variable values (RGB channels), from §1.2:

| Variable | Dark | Light |
|---|---|---|
| `--bg` | `13 17 19` | `242 245 244` |
| `--surface` | `21 26 29` | `255 255 255` |
| `--surface-raised` | `27 33 37` | `255 255 255` |
| `--surface-sunken` | `36 43 48` | `230 235 234` |
| `--line` | `42 50 55` | `220 226 224` |
| `--outline` | `111 122 120` | `138 148 146` |
| `--text` | `242 245 244` | `13 17 19` |
| `--text-secondary` | `163 173 171` | `85 96 94` |
| `--text-disabled` | `111 122 120` | `138 148 146` |
| `--accent` | `255 181 71` | `255 181 71` |
| `--on-accent` | `13 17 19` | `13 17 19` |
| `--accent-container` | `52 43 27` | `255 233 200` |
| `--on-accent-container` | `255 181 71` | `13 17 19` |
| `--now-dot` | `255 181 71` | `217 119 6` |
| `--data` | `94 234 212` | `14 140 126` |
| `--data-raw` | `54 120 111` | `98 180 171` |
| `--data-quiet` | `52 113 106` | `141 181 176` |
| `--positive` | `52 211 153` | `4 120 87` |
| `--positive-container` | `25 52 46` | `225 239 235` |
| `--danger` | `255 138 128` | `192 57 43` |
| `--on-danger` | `13 17 19` | `255 255 255` |
| `--chart-goal` | `163 173 171` | `85 96 94` |
| `--chart-scrub` | `242 245 244` | `13 17 19` |
| `--focus` | `255 181 71` | `13 17 19` |
| `--inverse-surface` | `242 245 244` | `13 17 19` |
| `--inverse-text` | `13 17 19` | `242 245 244` |

Strokes, chart sizes, elevation and motion are not Tailwind concerns: export them from `src/theme/tokens.ts` under the same names (`stroke.trend = 3`, `motion.durRange = 240`, `motion.easeStandard = [0.2, 0, 0, 1]`, ...).
