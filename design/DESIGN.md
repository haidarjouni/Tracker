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

Theme is a user choice (Phase 2): **System / Light / Dark** in Settings → Appearance, default **System**. System follows the phone (`userInterfaceStyle: automatic` stays in `app.json`); Light and Dark override it at runtime (`Appearance.setColorScheme`). The app's effective theme drives everything the app owns: colour tokens, the navigation bar, status-bar and navigation-bar **icon colours** (they follow the app's theme, not the phone's), and native pickers (the Compose date picker). The one exception is the splash, which is a build-time resource and follows the phone (§3.6). The stored choice is read and applied before the splash hides, so the first app frame is already in the chosen theme. A user-initiated change plays the theme reveal (§4.12); a change made by the phone while System is selected applies instantly. Dark is the reference theme; light is designed, not inverted. Material You dynamic colour is **off**: the palette is the brand.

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

Status/navigation bar: edge-to-edge, transparent; icons light in the app's dark theme, dark in the app's light theme (the app's effective theme, §1, not the phone's). Exceptions under scrims: §5.11 table.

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
- **Green = goal reached / moving toward the goal.** Never decoration, never "success" toasts. One named exception: the backup export and import celebration (§4.13) uses `positive` for its check disc and confetti. Nothing else may cite it as precedent.
- **No red for bad progress.** Moving away from the goal is shown in `text` with the signed number and words; `danger` is reserved for errors and deletion.

---

## 2. Typography

One family: **Manrope** (OFL, Google Fonts), weights 400, 500, 600. Embedded at build time with the `expo-font` config plugin (no runtime load, no flash). Numbers always use tabular figures (`fontVariant: ['tabular-nums']`) so values do not jitter while scrubbing.

**Verify first (Phase 1 gate, before any odometer work):** on the emulator and one real device, render `0123456789` and `1111111111` in Manrope 600 with `fontVariant: ['tabular-nums']` at `display` size and check that both strings have the same width. The odometer (§5.19) depends on equal digit widths. Fallback if `tnum` does not render: keep Manrope and give every digit cell a fixed width equal to the widest digit's measured advance, glyph centered in its cell (the odometer already draws one cell per character, so this costs one measurement per type token). Static numbers then use the same fixed cells only where they sit in a column (stats). Do not switch to Roboto.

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
| `radius-sm` | 12 | Skeleton blocks, date chip group, inline notices, snackbar |
| `radius-xs` | 8 | **Shape-morph target only** (new, Phase 1): the pressed shape of buttons and chips, and the selected shape of choice-group items (§4.4, §5.18). Never a resting shape of a container |

No square corners anywhere. No radius between 12 and 20 other than these.

Why `radius-xs` exists: Material 3 Expressive signals "pressed" and "selected" by morphing a round control squarer. Its pressed shape for controls 32–48 dp tall is `CornerSmall` = 8 dp (androidx `ButtonSmallTokens.PressedContainerShape`; `ButtonDefaults.shapesFor(48.dp)` resolves to the small set because 48 is the midpoint of the 40 and 56 dp sizes). Our buttons are 48 dp and our chips 32–40 dp, so they take 8. `radius-sm` (12) was considered and rejected: on a 32 dp chip it differs from the 16 dp pill by too little to read as a shape change, and two different pressed radii in one system would be noise. 8 is below 12, so the "nothing between 12 and 20" rule holds.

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
| Splash, dark theme | `assets/images/splash-icon.png` (= `design/logo/export/expo/splash-icon.png`, Paper letter + amber dot) on `#0D1113` (`bg` dark) | 120 dp (in `app.json`) |
| Splash, light theme (Phase 1) | New `assets/images/splash-icon-light.png`: render `design/logo/final/tracker-symbol-on-light.svg` (Ink letter + deep-amber dot, same geometry and padding as `splash-icon.svg`) to a 1024 × 1024 transparent PNG, on `#F2F5F4` (`bg` light) | 120 dp |
| Launch intro (§4.14, §5.23) | Centreline geometry from `design/logo/build_logo.py`, drawn in Skia; phone-theme colours | Starts at the native splash mark (97.5 × 89.5 dp ink), ends as the **stacked** lockup: mark 78 × 71.6 dp above the wordmark 205.4 dp wide |
| Settings "About" footer (later phase; not in Phase 2) | `tracker-stacked-on-dark.svg` / `-on-light.svg` | 64 dp tall |

Clear space ≥ the dot's diameter.

Splash config (implementer task, `app.json`, `expo-splash-screen` plugin): the top-level `backgroundColor` / `image` become the light variant (`#F2F5F4`, `./assets/images/splash-icon-light.png`), and a `dark` object carries the current dark values (`backgroundColor` `#0D1113`, `image` `./assets/images/splash-icon.png`); `imageWidth` stays 120. The splash then matches the theme the app opens in, so the cold-start entrance never starts from an Ink flash in light mode. Needs a new build (plugin config is native). Phase 2: the splash follows the **phone's** theme, because it cannot read the user's choice. When the user has pinned Light or Dark against the phone, the splash shows the phone's variant and the first app frame is already the chosen theme. This is accepted (brief 2026-12-02). No crossfade is added; the cold-start entrance (§4.5) plays as usual. The splash hides without a fade on Android (`SplashScreen.setOptions({ fade })` is iOS-only per the SDK 58 docs). Since the launch intro (§4.14), the native splash hides onto the intro's identical first frame, and the entrance (§4.5) starts at the intro's exit. With reduced motion there is no intro, and the entrance (off) would start on the hide frame as before.

Native splash geometry (for anything that must match it): the 120 dp image sits at the centre of Android 12's 288 dp splash-icon canvas, inside its 192 dp mask circle, which clips nothing. The visible mark is 97.5 × 89.5 dp of ink, its centre 1.41 dp above the window centre, with a 13.33 dp letter stroke and a 17.13 dp dot. Full derivation: `design/pages/launch.md` §3.2.

---

## 4. Motion

Personality: **calm and precise**, built on **Material 3 Expressive, standard motion scheme, everywhere**. Springs, not curves: they start from the current position and velocity, so an interrupted motion (a fast second tap, a drag released mid-flight) never jumps. No visible overshoot anywhere (user decision 2026-12-01; the old `spring-land` settle is gone). The expressive scheme (spatial ζ below 0.9) is **never** used: its springs bounce.

Motion only does one of three jobs: confirm a touch (press feedback), show where something came from or went (sheet, entrance, theme reveal), or make a changed number legible (odometer). Everything runs on the UI thread (Reanimated worklets, Gesture Handler). No animation is driven by per-frame React state, so the JS work of a save (DB write, dashboard re-read, re-render) cannot make a frame drop.

Source of the numbers: androidx Compose `StandardMotionTokens.kt` (androidx-main, read 2026-12-01). Spatial springs move position, size and shape; effects springs change colour and opacity (M3 convention).

### 4.1 Spring tokens

All springs use mass 1. Reanimated 4 `withSpring` cannot combine `dampingRatio` with `stiffness` (its `dampingRatio` mode derives stiffness from `duration`), so every config passes the physics set **explicitly, all three keys**: `damping = 2 × ζ × √stiffness`. Never rely on Reanimated's v4 defaults (mass 4, stiffness 900, damping 120).

| Token | M3 name | ζ | Stiffness | Reanimated 4 config | Settles (1% of travel) | Overshoot | Use |
|---|---|---|---|---|---|---|---|
| `spring-spatial-fast` | fastSpatial | 0.9 | 1400 | `{ mass: 1, stiffness: 1400, damping: 67.3 }` | ≈ 140 ms | 0.15% (invisible) | Press scale, choice indicator slide, small elements |
| `spring-spatial-default` | defaultSpatial | 0.9 | 700 | `{ mass: 1, stiffness: 700, damping: 47.6 }` | ≈ 195 ms | 0.15% | Sheet close and drag-return, card height changes, entrance rise, odometer digits, dialog scale |
| `spring-spatial-slow` | slowSpatial | 0.9 | 300 | `{ mass: 1, stiffness: 300, damping: 31.2 }` | ≈ 300 ms | 0.15% | Sheet open (paired with the IME, see §5.11), progress fill (steps phase) |
| `spring-reveal` | none (app token) | 0.9 | 75 | `{ mass: 1, stiffness: 75, damping: 15.6 }` | ≈ 600 ms | 0.15% | Theme reveal radius only (§4.12). 2× the settle of `spring-spatial-slow`, so the new theme spreads at a pace the eye can follow (user decision 2026-12-04). Never reuse it for anything else |
| `spring-effects-fast` | fastEffects | 1.0 | 3800 | `{ mass: 1, stiffness: 3800, damping: 123.3 }` | ≈ 105 ms | 0 | Outgoing opacity, outline fade, exits of transient UI |
| `spring-effects-default` | defaultEffects | 1.0 | 1600 | `{ mass: 1, stiffness: 1600, damping: 80 }` | ≈ 165 ms | 0 | Incoming opacity, colour changes, **shape morphs** (§4.4) |
| `spring-effects-slow` | slowEffects | 1.0 | 800 | `{ mass: 1, stiffness: 800, damping: 56.6 }` | ≈ 235 ms | 0 | Reserved (no Phase 1 use) |

Settle times are computed from the step response (mass 1, from rest) and are for planning delays only; visually the motion reads as done at about two thirds of them.

Rules:
- **Sheet position** adds `overshootClamping: true`. A release velocity from a flick can push even ζ 0.9 past rest; a bottom sheet lifting off its bottom edge for one frame is the one overshoot a user would see. Nothing else clamps.
- **Gesture handoff:** when a spring follows a drag, pass the release velocity (`velocity`) so the motion continues the finger's speed instead of restarting from zero.
- **Layout (height) changes** use a layout transition built from the same spring: `LinearTransition.springify().mass(1).stiffness(700).damping(47.6)` (= `spring-spatial-default`). Content that enters inside a height change fades with `spring-effects-default`.

### 4.2 Timing tokens (kept only where a spring does not fit)

| Token | Value | Kept because |
|---|---|---|
| `dur-quick` | 120 ms | The reduced-motion fallback fade. A fallback must be short, fixed and identical everywhere; a spring has no fixed length and its feel is the thing being removed |
| `ease-standard` | cubic-bezier(0.2, 0, 0, 1) | The curve of `dur-quick` fades (M3 Emphasized/standard family) |
| `ease-sweep` | cubic-bezier(0.4, 0, 0.2, 1) | The History filter working line (`pending-sweep`, §4.3): a looping travel that eases in and out, which a spring cannot loop |
| `ease-launch` | cubic-bezier(0.4, 0.2, 0.8, 0.65) | Launch intro only (§4.14): the pen stroke that redraws the logo's t over 320 ms. It starts at half speed and **ends at 1.7× its average speed**, so the tail flicks into the dot; a spring always decelerates to rest and cannot arrive at speed |

The launch intro's ripple (§4.14) is the one other timing animation: 380 ms on `ease-standard`, because its fade must end exactly when its growth ends.

Retired (do not use): `dur-standard`, `dur-range`, `dur-sheet-in`, `dur-sheet-out`, `dur-fill`, `ease-decelerate`, `ease-accelerate`, `spring-land`. Springs replace the entrance/exit curve pair: they decelerate into rest by nature, and exits use the faster spring of their family instead of an accelerate curve. The odometer was considered for a timing curve and kept on a spring: values can change again mid-roll (edit, then delete), and only a spring retargets from the current position. See §4.10 for how older page specs map.

### 4.3 Choreography constants

| Token | Value | Use |
|---|---|---|
| `entrance-rise` | 8 dp | Distance a card rises during the entrance (§4.5) |
| `stagger-entrance` | 40 ms | Delay between consecutive cards in the cold-start entrance. The only stagger in the app |
| `delay-follow` | 100 ms | From "sheet starts closing" to "the dashboard responds" (log card state change, goal meta). Lets the scrim clear enough that the change is seen, without waiting for the sheet to finish |
| `delay-cascade` | 60 ms | From a cause to its effect on the dashboard (today's value → the stats it moves) |
| `snackbar-hold` | 4000 ms | Snackbar time on screen without an action (M3 "short"; not a motion, listed so it lives in one place) |
| `reveal-overscan` | 24 dp | Phase 2. Extra radius beyond the farthest window corner, so the theme reveal (§4.12) passes the corner while the spring is still moving fast, instead of crawling through its last 1% |
| `snackbar-hold-action` | 10000 ms | Snackbar time on screen with an Undo action (M3 "long"). Passed through Android's recommended timeout (React Native `AccessibilityInfo.getRecommendedTimeoutMillis`), so users who set a longer "Time to take action" get it |
| `swipe-activate` | 16 dp | History feature. Leftward travel before a row swipe starts (§5.22); vertical travel of `swipe-fail-y` first hands the touch to the list scroll |
| `swipe-fail-y` | 10 dp | Vertical travel that cancels a row swipe before it starts |
| `swipe-arm` | 0.40 × row width | Row swipe delete point: past it the slot turns `danger` and releasing deletes |
| `swipe-disarm` | 0.32 × row width | Dragging back below this un-arms (hysteresis, so the slot never flickers at the line) |
| `pending-show-after` | 150 ms | History filter pending state (history.md "Filter pending state"). From the chip press to the first sign of waiting; if the new list commits first, nothing is ever drawn |
| `pending-min-visible` | 250 ms | Once the pending treatment has shown, it stays at least this long, so a 160-200 ms wait never blinks |
| `pending-dim` | 0.4 | Content opacity while the filter is pending (both themes) |
| `pending-sweep` | 800 ms, `ease-sweep` | One travel of the 2 dp working line segment (40% of the track), looping while shown |
| `swipe-fling` | 1.0 dp/ms leftward, after ≥ 0.20 × row width | A fast flick that deletes without reaching `swipe-arm` |

Budget: no choreographed sequence (cold start, save, delete) takes longer than ~450 ms from its trigger to the last element at rest, and the first readable number appears within ~150 ms.

### 4.4 Press feedback and shape morph

| Token | Value | Use |
|---|---|---|
| `press-scale` | 0.97 | Compact pressables under 200 dp wide: icon buttons, chips, choice-group items, hugging buttons |
| `press-scale-wide` | 0.985 | Pressables 200 dp wide or wider: full-width buttons, tappable rows and cards. Keeps the absolute shrink to about 3–5 dp, so a wide element does not visibly "pump" |

- **Press:** scale to the token on press-in, back to 1 on release or cancel, both `spring-spatial-fast`. The Android ripple stays (system-owned, bounded to the current shape). Disabled elements do not scale, morph or ripple.
- **Shape morph (M3 Expressive):** a round (pill) button or chip morphs its corner radius to `radius-xs` (8) while pressed and back on release. Round and square controls share the same pressed shape, so pressed always looks the same. Spring: `spring-effects-default`. This matches Compose, whose buttons animate shape with `MotionSchemeKeyTokens.DefaultEffects` "to prevent any bounce in this component" (androidx `Button.kt`). A corner radius that overshoots would read as a wobble; effects springs are critically damped.
- **Selected shape:** a selected choice-group item is `radius-xs` (§5.18), so pressing an unselected item previews its selected shape and selection completes the morph.
- Only corner radius morphs. Size, padding and label position never change during a morph (no layout shift). All four corners morph together.
- Never morphed: cards, sheets, dialogs, the snackbar, text links, the numeric input underline.
- No press scale on text links (the goal meta, "Set a goal"): scaling text reads as jitter. They get the ripple only.

### 4.5 Entrance

- **Only on cold start**, after the splash hides (with the launch intro, §4.14: at the intro's exit, `onSplashHidden`, inside the circle that opens from the dot), and once for the weight card when it first appears after the first ever weight save (likewise the steps card after the first ever steps entry, and either card when Undo brings it back). Never on resume from background, after a sheet closes, after a theme change, or on re-render.
- Each card: opacity 0 → 1 (`spring-effects-default`) and translateY `entrance-rise` → 0 (`spring-spatial-default`), started together. Cards enter top to bottom with `stagger-entrance` between them. The top app bar does not enter: it is the fixed anchor the cards arrive under.
- Interaction is never blocked: a card is pressable from its first frame.
- The entrance plays on real content. If the content is a skeleton (data slower than the splash), the skeleton enters, and the content replaces it with the `dur-quick` fade of §5.16 (no second entrance).

### 4.6 Odometer

Rules for numbers that change in place (component in §5.19):
- Runs only when a value changes **because of a user action in this session** (save, edit, delete, goal change) while the number is on screen. Never on app open, resume, mount, or when a value first appears.
- Only the characters that changed move. Unchanged characters stay perfectly still.
- Direction carries meaning: value went up → changed digits move up (new digit enters from below); value went down → they move down. Direction is the sign of the numeric change, not of each digit.
- Changed digits move together (no per-digit stagger): `spring-spatial-default` for position, old glyph fades out with `spring-effects-fast`, new fades in with `spring-effects-default`.
- If the string length or shape changes (`99.9` → `100.0`, `—` → a number, a number → `Reached`), the whole value crossfades instead (out `spring-effects-fast`, in `spring-effects-default`). A roll is only meaningful digit for digit.
- A colour change on the same value (e.g. `text` → `positive`) runs at the same time with `spring-effects-default`.
- While the user types in the numeric input, nothing rolls: typed characters appear instantly.

### 4.7 Choreography rules

- One trigger, one sequence. Cause first, effect after: sheet closes → the card that changed → the stats it moves (`delay-follow`, then `delay-cascade`).
- At most two groups in motion at once; never more than one third of the visible cards moving at the same time, except the cold-start entrance (up to six cards: log, waist prompt, weight, steps today, steps, waist; last at rest 5 × 40 + 195 = 395 ms).
- Exits use the faster spring of their family and never wait for anything; entrances may wait for the element they depend on.
- Every sequence is interruptible: a new trigger retargets the running springs from where they are.

### 4.8 Reduced motion

When Android "Remove animations" is on (read once at start with Reanimated `useReducedMotion()`; springs pass `reduceMotion: ReduceMotion.System`):
- Every **spatial** motion (slide, rise, scale, height, shape morph, odometer roll, indicator slide) becomes either an **instant cut** or a **`dur-quick` opacity fade** (`ease-standard`), as each page spec lists per element. Fallback fades are explicit timing animations, so they must not be skipped by the reduced-motion flag (`ReduceMotion.Never` on those).
- Press scale and shape morph: off (instant). Ripple stays (system-owned).
- Colour changes: instant.
- Odometer: instant swap of the whole value.
- Cold-start entrance: off; cards are simply there.
- Theme reveal (§4.12): off. The theme switches instantly, with no overlay and no fade.
- Drag stays 1:1 (user-driven); release snaps to the end state with a `dur-quick` fade when closing.

### 4.9 What never animates

- Stat numbers counting up or down through intermediate values (the odometer moves each changed digit once, straight to its new value). Sole exception: the counts in the backup celebration (§4.13).
- Anything on app open except the launch intro (§4.14) and the cold-start entrance; the odometer on app open.
- Entrance on resume, after a sheet closes, or after navigation.
- Chart line draw-on (chart phase), navigation-bar tab switches (Phase 2: screen content and the indicator change instantly), History list rows entering.
- Unit changes (kg ↔ lb): values re-render in the new unit with no roll or crossfade. A moving number would suggest that the data changed.
- A theme change the user did not tap (the phone switches while System is selected): instant, no reveal.
- Anything that tracks a finger: the sheet while dragged, the sheet's predictive-back scale while the back gesture runs, the chart scrub marker (1:1, no easing, no spring until release).
- The keyboard (system-owned): the sheet follows it frame by frame, it never animates on its own schedule.
- Typed characters in the numeric input.
- Loading spinners beyond their own rotation; no shimmer.

### 4.10 Mapping for specs written before Phase 1

The full v1 part of `dashboard.md` still names retired tokens (`settings.md` was rewritten on springs in Phase 2, `history.md` in the History feature). Until they are revised, read them as:

| Old | Now |
|---|---|
| `dur-standard` + `ease-standard` (spatial: thumb, height) | `spring-spatial-default` |
| `dur-standard` (colour or opacity) | `spring-effects-default` |
| `dur-range` | `spring-spatial-default` |
| `dur-sheet-in` + `ease-decelerate` | `spring-spatial-slow` (sheet open, §5.11) |
| `dur-sheet-out` + `ease-accelerate` | `spring-spatial-default` (sheet close) |
| `dur-fill` | `spring-spatial-slow` |
| `ease-accelerate` on a removal (height → 0) | height `spring-spatial-default`, opacity `spring-effects-fast` |
| `spring-land` (now-dot) | scale `spring-spatial-default`, opacity `spring-effects-default`, **no overshoot** |
| `dur-quick` | unchanged |

### 4.11 `src/theme/tokens.ts` contract

The implementer replaces the `motion` export with these names (same values as above, camelCase of the token names):

```ts
motion: {
  durQuick: 120,
  easeStandard: [0.2, 0, 0, 1],
  springSpatialFast:    { mass: 1, stiffness: 1400, damping: 67.3 },
  springSpatialDefault: { mass: 1, stiffness: 700,  damping: 47.6 },
  springSpatialSlow:    { mass: 1, stiffness: 300,  damping: 31.2 },
  springReveal:         { mass: 1, stiffness: 75,   damping: 15.6 }, // theme reveal radius only, §4.12
  springEffectsFast:    { mass: 1, stiffness: 3800, damping: 123.3 },
  springEffectsDefault: { mass: 1, stiffness: 1600, damping: 80 },
  springEffectsSlow:    { mass: 1, stiffness: 800,  damping: 56.6 },
  pressScale: 0.97,
  pressScaleWide: 0.985,
  entranceRise: 8,
  staggerEntrance: 40,
  delayFollow: 100,
  delayCascade: 60,
  snackbarHold: 4000,
  snackbarHoldAction: 10000,
  revealOverscan: 24, // Phase 2, §4.12
  // Launch intro v2, §4.14 (ms from the intro's first frame F0 unless noted)
  launchHold: 50,            // motion (mark move, guide, dot wait) starts here
  launchBarAt: 110,          // crossbar ink starts (spring-spatial-default)
  launchStrokeAt: 200,       // main stroke ink starts
  launchStroke: 320,         // main stroke duration, easeLaunch; the dot lands at launchStrokeAt + launchStroke = 520
  easeLaunch: [0.4, 0.2, 0.8, 0.65],
  launchRipple: 380,         // ripple duration, easeStandard
  launchRippleGrow: 18,      // dp beyond the dot radius
  launchRippleWidth: [4, 1], // dp, start → end
  launchRippleAlpha: 0.55,   // start alpha of now-dot, → 0
  launchWordAt: 560,         // wordmark colour + rise start
  launchExitNotBefore: 900,
  launchMarkScale: 0.8,      // final mark size / native splash mark size (stacked lockup)
  launchGhost: 0.2,          // guide colour = mix(bg, text, launchGhost)
  launchGhostDot: 0.6,       // dot scale while it waits to land
  launchSideMargin: 32,      // dp, narrow-window clamp
  // Swipe-to-delete row, §5.22 (History)
  swipeActivate: 16,
  swipeFailY: 10,
  swipeArm: 0.4,        // fraction of row width
  swipeDisarm: 0.32,    // fraction of row width
  swipeFling: 1.0,      // dp/ms leftward
  swipeFlingMin: 0.2,   // fraction of row width the fling must pass
  // Backup celebration, §4.13 (ms from mount unless noted)
  celebrateDisc: 60,
  celebrateBurst: 140,
  celebrateCheck: 180,
  celebrateText: 240,   // headline; sub-line, counts, button follow at staggerEntrance (40) steps
  celebrateCount: 900,  // count-up duration, easeStandard
  confetti: {
    count: 80, strokes: 50, dots: 30,
    strokeLength: 12, strokeWidth: 4, dotSize: 7, sizeJitter: [0.75, 1.25],
    spawnRadius: 24,              // dp around the disc centre
    speed: [600, 1300],           // dp/s, direction uniform 0–360°
    lift: 300,                    // dp/s subtracted from vy
    gravity: 1200,                // dp/s²
    drag: 3,                      // 1/s, linear
    spin: [240, 720],             // °/s, random sign
    flutter: [8, 14],             // rad/s, strokes only (scaleY = cos)
    life: [2000, 2800],           // ms
    fadeOut: 500,                 // ms, last part of life
  },
}
// radius gains xs: '8px'
```

Confetti colour weights are token names, read from `colors[scheme]`: dark `accent` .35, `data` .30, `positive` .20, `text` .15; light `now-dot` .30, `data` .30, `positive` .25, `accent` .15.

`durStandard`, `durRange`, `durSheetIn`, `durSheetOut`, `durFill`, `easeDecelerate`, `easeAccelerate` and `springLand` are removed (no code uses them yet).

Implementer checks before building motion (Phase 1):
1. Tabular figures render in Manrope (§2 "Verify first"); otherwise use the fixed-cell fallback.
2. Splash: hide it only after migrations **and** the first dashboard read (cap 500 ms, then skeletons) in the root layout's `HideSplash`; light/dark splash config per §3.6.
3. Keyboard: try IME tracking without a new library first; `react-native-keyboard-controller` is approved by the user if needed.
4. Predictive back: set `android.predictiveBackGestureEnabled: true` in `app.json` and run the feasibility check in §5.11 before building the gesture-following part.

### 4.12 Theme reveal (Phase 2)

The one authored motion in Settings. When the user picks a theme that changes what the screen looks like, the new theme grows as a circle out of the option they tapped until it covers the whole window, navigation bar included. The new theme should feel like it spreads out from the user's finger: one decelerating stroke, no bounce, no ring or glow on its edge. Gate: rare (theme changes a few times a week at most), purpose = preventing a jarring full-screen colour flip and showing its cause. It passes.

| Step | What happens |
|---|---|
| 1. Trigger | A Theme item (§5.18 in Settings) becomes selected **and** the effective theme changes (dark ↔ light). The selection is committed on release, like any choice item |
| 2. Capture | Snapshot of the root view: the full window, edge to edge, including the area under the transparent status bar and the navigation bar with its bottom inset. Target < 100 ms on `Medium_Phone_API_35`. Nothing changes on screen while it is taken (the pressed item may still show its ripple; that is captured and fine) |
| 3. Cover | The snapshot is shown as an opaque full-window overlay, above every other layer (screens, navigation bar, snackbar, sheets, dialogs), pixel-aligned with what it replaces. Not even one frame may be offset under the status bar. The overlay blocks all touches |
| 4. Switch | Only once the overlay is on screen: the theme switches underneath (colour variables, navigation theme, status- and navigation-bar icon style). Bar icons flip on this frame (system-drawn, instant). The theme item's indicator **jumps** to its new place under the overlay, so the reveal shows it already there |
| 5. Reveal | A circular hole is cut in the snapshot. Centre = the layout centre of the newly selected item in window coordinates, whatever the input (touch, TalkBack, Switch Access, keyboard). Radius 0 → (distance from that centre to the farthest window corner) + `reveal-overscan` (24 dp), on `spring-reveal` (ζ 0.9, stiffness 75; settles ≈ 600 ms). Edge: hard and anti-aliased, with no feather, stroke, shadow or scale on the snapshot. The new theme is live under the hole (no second snapshot) |
| 6. Remove | The overlay is removed on the first frame the radius is ≥ the farthest-corner distance (≈ 510 ms, because the overscan lets it cross the corner before the spring's slow tail). The spring is not waited for. No stale frame may remain: the overlay and its image are released on that frame |

Rules:
- **No reveal, instant switch,** when: Reduced motion is on (§4.8: no fade either; the user chose instant); the effective theme does not change (System picked while the phone matches the current theme; Light or Dark picked when it is already showing); the snapshot fails or the overlay cannot be shown (switch instantly and tell the user nothing); the phone changes theme while System is selected.
- **Interruptions:** touches are blocked for the reveal (≈ 510 ms). System Back during the reveal ends it on that frame (overlay removed, new theme stays), then Back acts normally. The app leaving the foreground mid-reveal ends it the same way. A second theme change cannot start while one runs.
- **Layers above the snapshot:** none. A snackbar, sheet or dialog that is visible at the moment of capture is part of the snapshot and is revealed in its new colours like everything else.
- **Accessibility:** focus stays on the selected item. The reveal is not announced; the radio's checked state is the announcement.
- **Implementation latitude:** the mechanism (Skia snapshot + clip or mask, or the native fallback named in the brief) is the builder's, as long as steps 2–6 and the rules above hold.

### 4.13 Backup celebration (the one success moment)

A **named exception**, user decision 2026-12-03 (brief `docs/superpowers/specs/2026-12-03-backup-design.md`). After every successful export and import, a full-screen celebration plays: opaque `bg` backdrop, a solid `positive` check disc, a Skia confetti burst of the logo's shapes (round-capped strokes and dots) in brand colours, the headline "Data backed up!" (import: "Data restored!" with a counter-clockwise restore arrow instead of the check), counts that run up from 0, and a "Nice!" button. Full spec: `design/pages/settings.md` §14.9.

What the exception allows, **only here**:
- Green (`positive`) for a success state (§1.4), and a full-screen success moment (§5.13's "never a success toast" still holds for every snackbar, including the import failure).
- Numbers counting through intermediate values (§4.9): 0 → final over `celebrate-count` (900 ms, `ease-standard`), all counts landing together.
- Free-flying particles driven by physics (closed-form drag + gravity) instead of springs. Constants in §4.11 `confetti`.
- More than two groups in motion at once (§4.7), for about one second.

What still holds: no visible overshoot (the disc scales 0.4 → 1 on `spring-spatial-default`); interaction never blocked ("Nice!" and Back work from the first frame); exits fast (`spring-effects-fast` opacity, no slide); Reduced motion = no confetti, one `dur-quick` fade in and out.

Gate: rare (every few weeks), purpose = delight + confirming that the copy exists, which nothing else on screen shows. Saves, goal changes and every other success get **no** celebration. A future celebration needs its own user decision and its own entry here.

| Token | Value | Use |
|---|---|---|
| `celebrate-disc` | 60 ms | Disc scale/opacity start |
| `celebrate-burst` | 140 ms | Confetti start |
| `celebrate-check` | 180 ms | Check stroke draw start (`spring-spatial-slow` on path trim) |
| `celebrate-text` | 240 ms | Headline entrance; sub-line, counts, button follow at `stagger-entrance` (40) steps |
| `celebrate-count` | 900 ms | Count-up length, `ease-standard` |
| `confetti` | §4.11 | Piece count, shapes, physics, lifetime |

### 4.14 Launch intro (cold start)

The one authored moment on app open, user request 2026-12-04, **v2** the same day (v1 looked broken on the phone). Full spec: `design/pages/launch.md`; preview `design/previews/launch-intro-v2.html`. Concept **"Today's dot"**: the native splash hides onto a JS overlay whose first frame is identical to it. The mark lifts 30 dp into the stacked lockup, shrinks to 0.8 and fades to a 20% guide while the dot greys and shrinks to 60%. A pen then redraws the t over its guide in the logo's own stroke order: crossbar, then one continuous stroke down the stem, round the bowl and up the tail, which flicks into the dot. The dot lands: it swells back and fills `now-dot`, and one thin ripple spreads from it. `tracker` rises in below as one piece (never trimmed). The exit is a circle that opens from the dot's centre and shows the real app, in the app's theme, while the Dashboard entrance (§4.5) plays inside it.

| Token | Value | Use |
|---|---|---|
| `launch-hold` | 50 ms | Static native-identical frame after `SplashScreen.hide()`, before any motion |
| `launch-bar-at` | 110 ms | Crossbar ink starts (`spring-spatial-default` on path trim) |
| `launch-stroke-at` / `launch-stroke` | 200 ms / 320 ms | Main stroke ink (stem + bowl + tail, one path), `ease-launch`. The dot lands at 520 ms |
| `launch-ripple` | 380 ms, `ease-standard` | Ripple: radius +18 dp, width 4 → 1 dp, `now-dot` alpha 0.55 → 0 |
| `launch-word-at` | 560 ms | Wordmark colour `bg` → `text` (`spring-effects-default`) and rise `entrance-rise` (`spring-spatial-default`) |
| `launch-exit-not-before` | 900 ms | The exit starts at max(this, app ready), or on a tap once ready |
| `launch-mark-scale` | 0.8 | Final mark size relative to the native splash mark |
| `launch-ghost` | 0.2 | Guide colour = mix(`bg`, `text`, 0.2): the letter while it is redrawn, the dot while it waits |
| `launch-ghost-dot` | 0.6 | Dot scale while it waits to land |
| `launch-side-margin` | 32 dp | The lockup shrinks to keep this margin on windows narrower than 270 dp |

Springs: mark move `spring-spatial-slow`; guide colour and the wordmark colour `spring-effects-default`; dot wait scale `spring-spatial-default`; dot land scale `spring-spatial-fast` and colour `spring-effects-fast`; exit hole radius `spring-spatial-slow` to (farthest corner + `reveal-overscan`), overlay removed when it passes the corner (≈ 240 ms). Not `spring-reveal`: that stays the theme reveal's alone. Dashboard interactive at 900 ms, overlay gone ≈ 1140 ms, Dashboard at rest ≈ 1295 ms after the first frame.

What this entry allows, **only here**: motion on app open before the Dashboard (§4.9); a hold of up to 900 ms before the Dashboard entrance; one ripple ring on the dot (the dot's landing is the one place a ring is drawn; the theme reveal still has none); a dot whose size and colour change while it waits to land (the logo kit's "do not move the dot or change its gap" holds at rest: the dot never moves relative to the mark, and the at-rest lockup is exact). What still holds: no overshoot, cold start only (never resume), interaction from the exit's first frame, fades by colour mixing toward `bg` instead of opacity (no seams where strokes overlap), and reduced motion = no intro at all (today's launch). Gate: occasional (cold starts), purpose = preventing a jarring change (splash to app, phone theme to app theme) + brand identity (user decision), skippable by tap.

**First frame rule:** the intro canvas never uses `androidWarmup` (on a transparent canvas its first-frame bitmap stays visible under everything: the v1 "second mark"). The canvas paints its own `bg`, and the native splash hides only 4 UI frames after the canvas reports a size (launch.md §4.4).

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

Pressed (Phase 1, M3 Expressive): ripple + **shape morph** + **press scale**, together.
- Shape: `radius-full` (a 48 dp pill, 24 dp corners) → `radius-xs` (8) while pressed, back on release; `spring-effects-default` (§4.4). `text` and `text-danger` buttons have no container, so they only ripple (the ripple is bounded to a `radius-xs` rounded rect while pressed).
- Scale: full-width buttons `press-scale-wide`; buttons that hug their label `press-scale`; `spring-spatial-fast` in and out.
- Disabled: none of the three. Loading: no morph, no scale (the button is not pressable).
- The focus ring follows the current shape (it morphs with the button).
- Reduced motion: ripple only.

### 5.2 Icon button

48 × 48 touch area, 24 icon in `text`, ripple circle 40. Always has `accessibilityLabel`. Pressed: ripple + the icon scales to `press-scale` (`spring-spatial-fast`). No container, so no shape morph. Reduced motion: ripple only.

### 5.3 Top app bar (new)

Small top app bar, 64 tall, `bg` fill, no divider at rest; on scroll, fill becomes `surface` (`spring-effects-default` colour change, reduced motion: instant). Leading: logo (Dashboard) or `title-lg` title (History, Settings). Trailing: up to one icon button.

### 5.4 Navigation bar (new)

Material 3 navigation bar, **drawn in JS** from our tokens (a custom tab bar for expo-router's JS `Tabs`, Phase 2). It is not the native `NativeTabs` bar, so it recolours with the theme and is captured by the theme reveal snapshot (§4.12).

Destinations:
- **Phase 2: two.** Dashboard (`bar-chart-2`) and Settings (`settings`).
- **History feature: three.** History (`list`, route `(tabs)/history`) is inserted **between** them (Dashboard, History, Settings) as one more entry in the destinations list; the layout recomputes equal widths (412 dp: about 137 each). This also lifts the bar to M3's three-destination minimum.

Anatomy:
- Height 80 + the bottom system inset. Fill `surface`, extending behind the gesture area. Top `stroke-hairline` in `line`.
- Destinations share the width equally. With two at 412 dp, each column is 206 wide. The whole column is the touch target.
- Each destination: a 64 × 32 indicator area, 12 dp from the bar top, with the `icon-md` 24 icon centred in it. Under it, `space-1` (4) then the label: `label` weight (600) at 12/16 sp, tracking 0.01 em, always visible, centred, one line. At large font scales the label wraps to two lines and the bar grows; it is never truncated.

States:
| State | Indicator | Icon | Label |
|---|---|---|---|
| Selected | pill 64 × 32 `accent-container`, `radius-full` | `on-accent-container` | `text` |
| Unselected | none | `text-secondary` | `text-secondary` |
| Pressed | ripple `text` 12% bounded to the 64 × 32 pill shape | — | — |
| Focus-visible | 2 dp `focus` ring around the 64 × 32 indicator area | — | — |

Contrast: `on-accent-container` on `accent-container` 7.9 / 16.0, `text-secondary` on `surface` 7.6 / 6.5.

Behaviour:
- **No motion on switch** (high frequency, §4.9). The indicator, icon colours and screen content change on the same frame. No press scale (tapped many times a day); ripple only.
- Tapping the selected destination does nothing this phase.
- Each tab keeps its own state (scroll position, an open snackbar's Undo; see §5.13).
- Back: on Settings or History, Back goes to the Dashboard, instantly. On the Dashboard with nothing open, Back exits with the system's back-to-home preview.
- Layering: the bar sits above screen content and **below** the snackbar, sheet scrims, sheets, dialogs and the theme reveal overlay (one overlay host in the tab layout, §5.11). While a sheet or dialog is open, the bar is under the scrim and hidden from TalkBack (`importantForAccessibility="no-hide-descendants"`), like the screen content.
- Accessibility: `tablist`. Each destination is role `tab` with label "Dashboard" / "History" / "Settings" and its selected state. Focus order: after the screen's content.
- Reduced motion: nothing to change (it has no motion).

### 5.5 Card

`surface`, `radius-card`, padding `space-5`, `elevation-0`. Never nested. Card title row: `title` left, optional trailing icon button or `caption` meta right, 48 tall to fit a target.

### 5.6 Stat (new)

Label (`caption`, `text-secondary`) above value (`headline` for the lead stat, `stat` for the rest) and unit. Optional one-line sub-label (`caption`, `text-secondary`). Value colour: `text`, or `positive` when the stat is toward the goal / goal hit. No boxes, no icons, no background tints. Empty value: `—` in `text-secondary` with a sub-label explaining what is needed. Accessibility: one focusable element per stat, label reads "<label>, <value with unit spelled out>, <toward/away from goal>".

Stats grid: two equal columns, gap `space-3`: weight 2 × 2; steps uses the same two columns (average + Goal hit, then vs last week), because three across overflows at 360 dp (a column is 88 dp). At font scale ≥ 1.3 the row becomes a vertical list (label left, value right, 48 rows).

### 5.7 Range tabs (new)

Segmented control: track `surface-sunken`, `radius-full`, height 40 visual inside a 48 touch row, full card width. Five equal segments: `1W` `1M` `3M` `1Y` `All` (`label`). A chart may leave out a range its cadence cannot use; the remaining segments stay equal (waist: `1M` `3M` `1Y` `All`, `design/pages/dashboard.md` W3). Selected segment: pill thumb in `surface` (dark) / `surface` with `elevation-0` and `outline` 1 dp border (light), text `text`. Unselected text `text-secondary`. Thumb slides between segments (translateX + width, `spring-spatial-fast`; reduced motion: instant). Accessibility: role `tablist`, each segment role `tab`, labels "1 week", "1 month", "3 months", "1 year", "All time", selected state exposed.

Range tabs are for switching a **view** (chart range) only. Stored settings (Settings → Theme, Units) use the Choice group `fill` (§5.18), not range tabs (Phase 2 decision; see `design/pages/settings.md` §4). Open for the chart phase: the light-theme thumb's `outline` border is 2.6:1 against the `surface-sunken` track. Re-check it before range tabs are built.

### 5.8 Filter chips (new)

Single-select filter row (History: All · Weight · Waist · Steps). **Built as a Choice group §5.18, variant `hug`** (History feature, 2026-12-03): no separate chip component. Same anatomy as the date chips: 32 visual / 48 touch, padding 16, gap `space-2`, unselected 1 dp `outline` pill, selected = sliding indicator in `accent-container` with a 1 dp `on-accent-container` border at `radius-xs`, label `on-accent-container`. Same press, focus, motion and reduced-motion rules.

The earlier leading `check` on the selected chip is dropped, for the reason the date chips dropped it (§5.10): it changes the chip's width, so the sliding indicator would chase a reflowing row. The rounded-rect selected shape with its strong border is the non-colour cue. Always exactly one item selected. Accessibility: `radiogroup` (page specs give the label), each chip a `radio` with checked state.

### 5.9 Numeric input (new)

Borderless: value centered in `display-lg`, unit in `title` `text-secondary` right of the value. Under it a `stroke-underline` line, 160 wide, round caps, `outline` at rest, `focus` when focused, `danger` when invalid. Placeholder (last logged value) in `text-secondary`. Helper/error line below in `body-sm` (`text-secondary` / `danger` with leading `alert-circle` 16). Keyboard: `decimal-pad` for weight and waist (accept `,` and `.`), `number-pad` for steps.

### 5.10 Date chips (new)

A Choice group §5.18, variant `hug`: `Today`, `Yesterday`, `Other date` (leading `calendar` icon 16, kept when selected). `Other date` opens the platform Material date picker (`@expo/ui` `DateTimePicker`, mode date, `maximumDate` today); after picking, that chip's label becomes the date (`Tue 24 Nov`) and the indicator follows its new width. Picking today or yesterday in the picker selects that chip instead. Cancelling the picker changes nothing. The date picker dialog keeps its platform motion.

Phase 1 change: date chips no longer show a leading `check` when selected. The selected shape (rounded rect with a 1 dp `on-accent-container` border, §5.18) is the non-colour cue, and dropping the check keeps chip widths constant, so the sliding indicator never chases a reflowing row. Filter chips (§5.8, History) keep their check.

### 5.11 Bottom sheet (own component, Phase 1)

Built in-tree on Reanimated + Gesture Handler (user decision 2026-12-01), **not** `@expo/ui` `BottomSheet`. One component hosts the log sheet and the goal sheet (the goal sheet opens from the Dashboard and from Settings). One sheet open at a time. It is not a route.

Overlay host (Phase 2): sheets, their scrim, dialogs and the snackbar render in **one overlay host in the tab layout**, above both tab screens and the navigation bar. Screens render their sheets into it. Z-order, bottom to top:
1. Tab screen.
2. Navigation bar.
3. Snackbar.
4. Sheet scrim + sheet.
5. Dialog scrim + dialog.
6. Theme reveal overlay (§4.12).

A sheet therefore slides up **over** the navigation bar, never behind it, and its scrim dims the bar. While a sheet or dialog is open, the screen content **and the navigation bar** are hidden from TalkBack. Nothing else changes: Back handling, the predictive-back scale, keyboard tracking, focus return and the Phase 1 choreography behave as before.

Anatomy and tokens:
- Scrim: full window, `scrim`. Its opacity is derived from the sheet position (1 at rest, 0 fully off-screen), so it fades with open, close and drag without its own animation.
- Sheet: anchored to the bottom, full width (max 640, centered on wider windows), `surface-raised`, top corners `radius-sheet`, light theme `elevation-2`. Padding `space-6` sides and bottom (plus the bottom system inset when no keyboard is up).
- Drag handle: 32 × 4, `outline`, `radius-full`, 16 from the top, centered inside a 48 dp tall drag zone. Decorative for TalkBack (Close and Back are the accessible dismissals).
- Height: content-driven. Maximum = window height − status bar inset − 48 dp (a strip of scrim always shows above, so the modal reads as a layer). When content needs more (small phone + keyboard + large font), the body scrolls and the title row and the primary action stay pinned.
- Keyboard: the sheet's bottom edge sits on top of the IME. The IME inset follows the system keyboard animation **frame by frame** (window-insets animation); the sheet never runs its own animation to chase the keyboard. Library choice for IME tracking is the builder's, within the no-new-dependency rule (a new one needs user approval).

Motion (all position springs `overshootClamping: true`):

| Moment | Property | Token | Notes |
|---|---|---|---|
| Open | translateY sheet height → 0; scrim derived | `spring-spatial-slow` (≈ 300 ms) | Focus is requested on the first frame, so the keyboard rises in parallel. The slow spring is chosen because its length matches the Android IME animation: sheet and keyboard arrive together and read as one rise, instead of the sheet landing and then being shoved up |
| Close (Close, scrim tap, Back, Save, Delete, Clear goal) | translateY → sheet height; scrim derived | `spring-spatial-default` (≈ 195 ms) | The keyboard is dismissed on the same frame; both travel down together. Exit is faster than entrance. Unmount at rest |
| Drag down | translateY follows the finger **1:1** | none | Starts after 8 dp vertical movement anywhere on the sheet, except inside a body that is scrolled away from its top. Taps on chips and buttons still work. The keyboard stays up during the drag |
| Drag up past rest | rubber band: offset = finger × 0.2, max 16 dp | none | No hard stop, no stretch of the sheet |
| Release → close | as Close, with the release velocity | `spring-spatial-default` | Closes when downward velocity ≥ 0.5 dp/ms (a deliberate flick), or when dragged ≥ 30% of the sheet height and not moving up |
| Release → stay | translateY → 0 with the release velocity | `spring-spatial-default` | |
| Content height change (notice, error lines, edit-mode rows) | height; the top edge moves, the bottom stays on the keyboard | `LinearTransition` from `spring-spatial-default` | Entering content fades in `spring-effects-default`, leaving content fades out `spring-effects-fast` |

Reduced motion: open and close become a `dur-quick` opacity fade of sheet and scrim together (no slide). Drag stays 1:1; release-to-close fades out from where it is (`dur-quick`); release-to-stay snaps back instantly. Height changes are instant.

Behaviour:
- Dismiss: drag down, scrim tap, system Back, Close icon button. Unsaved input is discarded silently.
- Back with the keyboard up: Android hides the keyboard first (the sheet follows it down); the next Back closes the sheet.
- Accessibility: modal (content behind is hidden from TalkBack). Focus moves to the sheet title on open. On close, focus returns to the element that opened the sheet, or to its replacement if that element no longer exists (page specs name it).

Predictive back (Phase 1, user decision 2026-12-01). Values from androidx `BottomSheet.kt` / `internal/BackHandler.kt` (androidx-main, read 2026-12-01):
- Applies when a sheet is open, the keyboard is hidden and no dialog is on top. With the keyboard up, the first Back gesture belongs to the IME (system animation); a dialog on top takes Back as Cancel with its own exit (§5.12).
- During the gesture, raw progress `p` (0–1) is eased with M3's predictive-back curve, cubic-bezier(0.1, 0.1, 0, 1), giving `e`. The sheet scales around its **bottom center**: scaleX = 1 − (48 dp ÷ sheet width) × `e`, scaleY = 1 − (24 dp ÷ sheet height) × `e` (both capped at the sheet's size). The content inside counter-scales vertically (origin top center) so text keeps its proportions, as Compose does. No translate, no corner change. The scrim stays as it is. This is gesture-driven: no spring while the finger moves.
- Cancel (finger returns, gesture abandoned): `e` returns to 0 on `spring-spatial-default`.
- Commit: the sheet closes with the normal Close motion (`spring-spatial-default`, clamped), **keeping its current scale** during the close (Compose preserves the transform while hiding), scrim derived as usual.
- Reduced motion: no scale while the gesture runs; commit closes with the `dur-quick` fade; cancel does nothing visible.
- With no sheet open, the Dashboard does not intercept Back: Android plays its own back-to-home preview (the app window shrinks toward the home screen; on by default from Android 15, developer option on 13–14) and exits. History/Settings later: the system or router back preview to the Dashboard.
- Feasibility check (implementer, first): with `predictiveBackGestureEnabled: true`, (1) confirm that Back still reaches JS while a sheet is open (sheet closes, app does not exit; reports exist of apps targeting API 36 closing instead of dispatching Back to React Native), and (2) find a way to receive gesture progress in JS. React Native's `BackHandler` exposes only the press, not progress; progress likely needs a small local Expo module (Expo Modules API, in the repo, no new npm dependency) wrapping `OnBackPressedCallback.handleOnBackProgressed`. If (1) fails, keep the flag `false`. If only (2) fails, ship the flag on with Back closing the sheet normally (no gesture-following scale) and report back.

System bars under the scrim (Phase 1):
- The scrim covers the whole window, including the areas behind the transparent status bar and navigation bar (edge-to-edge). The sheet's own surface extends behind the bottom inset.
- Bar icon style follows contrast against what is actually behind them (computed, WCAG ratios for icon vs composite colour):

| Theme | Behind the status bar | Light icons | Dark icons | Use |
|---|---|---|---|---|
| Dark | `bg` + `scrim` (any layering) | 18.4 | 1.1 | light (unchanged) |
| Light | `bg` + one `scrim` (sheet open) | 2.6 | 6.7 | dark (unchanged) |
| Light | `bg` + two `scrim` layers (dialog over a sheet) | 5.5 | 3.1 | **switch to light** |

  Navigation bar area: covered by the sheet (`surface-raised`) or, under a dialog, `surface-raised` + `scrim` (light: dark icons 7.2), so its style never changes. Gesture-navigation handles adapt on their own. Phase 2: the app's navigation bar (§5.4) lies under the scrim and under the sheet, like screen content. "Theme" in this table means the app's effective theme (§1).
- Timing: a style switch happens on the frame the dialog scrim passes 50% of its opacity (in and out), so the icons change while the scrim is mid-fade rather than before or after it. Bar icon changes are system-drawn and instant; there is nothing to animate.
- On close everything returns to the screen's own style. If the scrim values change, recompute this table.

### 5.12 Dialog

Material 3 basic dialog: `surface-raised`, `radius-sheet`, padding 24, title `title-lg`, body `body-sm` `text-secondary`, actions right-aligned `text` buttons (destructive confirm = `filled-danger`). Focus moves to the dialog title; Back cancels (no predictive transform on dialogs: Back commits straight to the exit motion). Its own `scrim` layer sits above any open sheet and covers the system bars and the app's navigation bar (overlay host, §5.11); in light theme over a sheet, status-bar icons switch to light (§5.11 table).

Motion: enter opacity 0 → 1 (`spring-effects-default`) + scale 0.95 → 1 (`spring-spatial-default`), scrim opacity with `spring-effects-default`. Exit: opacity → 0 (`spring-effects-fast`), no scale. Reduced motion: `dur-quick` fade both ways.

Busy (backup feature): while `busy`, the confirm button shows its spinner, Cancel is disabled, and Back and scrim taps do nothing (`onCancel` is guarded), because the running work cannot be cancelled.

Alert variant (backup feature, new): one `text` action ("OK") and no cancel; Back = that action. For errors the user must read after a deliberate action (import of a bad file). Same anatomy, motion and focus rules.

### 5.13 Snackbar

`inverse-surface`, `radius-sm`, `body-sm` `inverse-text`, 48 min height, horizontal margin 16 (max width 640). Announced to TalkBack as a polite live region.

Position (Phase 2): bottom edge 16 dp **above the top of the navigation bar**. The bar stays visible and usable under it; the snackbar never covers the bar. It renders in the overlay host (§5.11), above the tab screens and the bar and below sheet scrims. It belongs to the app, not to one tab: **a tab switch does not dismiss it**, and its Undo still works from the other tab. Its timer keeps running across the switch.

Without action: message only, padding 16 horizontal, 14 vertical; held `snackbar-hold` (4 s).

With action (Phase 1: **Undo** only, user decision 2026-12-01):
- Anatomy: message left (`body-sm` `inverse-text`, max 2 lines, never truncated), one trailing text button right. Padding: 16 left, 8 right; the button is 48 tall (touch) with 12 horizontal padding. One line: 48 tall overall. If the message needs two lines, the snackbar grows to 68 and the button stays vertically centered. At font scale ≥ 1.5 the button moves below the message, right-aligned (M3 longer-action layout).
- Button label: `label` (600) in `inverse-text`. Not amber: amber text on the dark theme's Paper snackbar is 1.8:1. Weight, position and the pressed ripple mark it as the action. Pressed: ripple in `inverse-text` at 12%, bounded to a `radius-xs` rounded rect; no scale (a text button).
- Held for `snackbar-hold-action` (10 s, extended by Android's recommended timeout). The timer pauses while the snackbar is pressed or has TalkBack focus. With TalkBack on, it does not auto-dismiss at all: it stays until it is replaced, a sheet opens, or the user acts.
- Dismissed early by: tapping Undo, a new snackbar, or opening any sheet (on either tab). A tab switch is **not** a dismissal. Phase 2 drops Phase 1's "the screen losing focus" rule, since the snackbar now belongs to the app, not a screen. Opening a sheet ends the Undo window, so an Undo can never collide with a newer edit of the same data.
- Undo is one-shot: after tapping, the snackbar exits at once and does not come back. The result is shown by the screen itself (page specs), plus a polite TalkBack announcement ("Entry restored." / "Goal restored."). No second "restored" snackbar.
- Undo failure (write error): a new snackbar without action, "Couldn't undo. The entry is still deleted." / "Couldn't undo. Your goal is still cleared."
- Accessibility: the button has a full label ("Undo delete", "Undo clear goal"); the live-region text is the message plus "Undo available". Focus is never moved to the snackbar automatically. Touch target 48 × ≥ 48.

When to show (Phase 1 rule): **only when the effect of a save is not visible on screen**: a backdated save, an edit that moves an entry to another day, plus the two destructive actions, which show it to offer Undo: a delete and Clear goal. A successful export or import shows the celebration (§4.13), never a snackbar. Never for a change the user can see happen (today's value changing, a goal being set or changed). Never as decoration or a "success" toast. When no snackbar shows, the page still announces the result to TalkBack (page specs give the text).

Motion: enter opacity 0 → 1 (`spring-effects-default`) + translateY 8 → 0 (`spring-spatial-default`). Exit opacity → 0 (`spring-effects-fast`), including the exit on Undo. A new snackbar replaces a visible one at once (old exits, new enters, no queue). Opening a sheet dismisses a visible snackbar. Reduced motion: `dur-quick` fade both ways.

### 5.14 List row (History, Settings)

Min 56 (one line) / 72 (two line). Dividers: none between rows; month headers (History) and section headers (Settings) separate groups. Trailing value in `body` `text-secondary` (Settings) or date (History). Every list row uses the inset variant below; there is no full-bleed variant (a full-bleed ripple would draw square corners at the screen edges, §3.2). History rows add the Swipe-to-delete row (§5.22) and their own content (history.md §4).

**Inset variant (Phase 2 for Settings; History uses it from the History feature):**
- Shape: the pressable sits 8 dp inside each screen edge (within the 640 max column) with `radius-sm` corners. Inner padding is 8 horizontal, so the text still starts on the 16 dp gutter. The ripple (`text` 12%) and the focus ring are bounded to this shape, because the system allows no square corners.
- Content: leading label in `body` `text`. Optional second line in `body-sm` `text-secondary` (two-line, min 72). Trailing value in `body` (tabular figures) `text-secondary`, then `chevron-right` `icon-sm` 20 `text-secondary` with a `space-2` gap when the row opens something. No leading icon unless a later spec needs one (Export / Import).
- Overflow: when label and value do not fit on one line, the value moves under the label (two-line, 72) and the chevron stays vertically centred. The value is never truncated.
- Pressed: ripple + `press-scale-wide` (`spring-spatial-fast`), no shape morph. Reduced motion: ripple only.
- Description (backup feature): an optional second line under the label (`body-sm` `text-secondary`, wraps, never truncated) makes the row two-line (min 72). Used by Export data / Import data. Label + description read as one name: "Export data, saves a copy to your folder".
- Busy (backup feature): the chevron slot (20 × 20) shows a 20 dp indeterminate spinner in `text-secondary` when the row's work runs longer than 200 ms; no fade, no colour change, `accessibilityState.busy`. Rows blocked by a running operation ignore presses (no ripple, no scale) without changing colour, and expose `disabled`.
- Accessibility: one focusable element, role `button`, label "<label>, <value spoken in full>" (e.g. "Goal, lose to 78.0 kilograms"). The chevron is hidden from TalkBack.

### 5.15 Progress bar (steps, new)

Shared component (`src/components/ProgressBar.tsx`). Track: `stroke-progress` line in `surface-sunken`, `radius-full`, full card width. Fill: same stroke in `data` from 0 to `min(steps/target, 1)`, both ends round at every frame; any value above 0 draws at least an 8 dp dot, 0 draws no fill. When steps ≥ target the fill is `positive`, and the card shows a `check` 16 + "Goal hit" (`label`, `positive`) on its own row under the bar, `space-3` above, at every font scale (user decision 2026-12-03); the row appears and disappears with the card's height change (`spring-spatial-default`, opacity in `spring-effects-default`, out `spring-effects-fast`). Fill change animates (`spring-spatial-slow`); a colour change runs with it (`spring-effects-default`), not after it; reduced motion: instant. Never animates on mount (app open, resume). Accessibility: role `progressbar`, value text "Steps today, 6,240 of 10,000, 62 percent." (percent rounded down) / "…, goal hit." Spec: `design/pages/dashboard.md` Steps slice.

### 5.16 Skeleton

Static blocks in `surface-sunken` (`radius-sm` blocks, `radius-full` text bars) at the exact size of what they replace. No shimmer. Shown only if data takes longer than 200 ms; content replaces it with a `dur-quick` fade. Exception (user, 2026-12-04): the History tab shows it at once for one frame on its first open, before the list mounts.

### 5.17 Inline notice (new)

`surface-sunken` fill, `radius-sm`, padding 12, `body-sm` `text`, leading icon 20. Used for "this day already has an entry" in the log sheet.

Motion: appears with height 0 → content (`spring-spatial-default` layout transition) and opacity 0 → 1 (`spring-effects-default`), started together; disappears with opacity → 0 (`spring-effects-fast`) and height → 0 (`spring-spatial-default`). Content below it moves with the same height spring. If the notice text changes while shown (another conflicting day), the text crossfades in place (out `spring-effects-fast`, in `spring-effects-default`). Reduced motion: instant.

### 5.18 Choice group (new, Phase 1)

Single-select row with **one sliding selection indicator**. Used for date chips (§5.10), the goal direction (goal sheet), and, from Phase 2, the Settings Theme (System / Light / Dark) and Units (kg, cm / lb, in) pickers. In the brief these are the "segmented control". Not a mode switch (that is Range tabs §5.7, neutral thumb); a choice group picks a value, so its selection takes the selection colour.

| | `hug` (date chips) | `fill` (goal direction, Settings theme and units) |
|---|---|---|
| Item width | label + padding 16 each side | equal share of the row |
| Visual height / touch | 32 / 48 | 40 / 48 |
| Row | left-aligned, gap `space-2`, wraps at large font scale | full width, gap `space-2`, one row; stacks vertically when a label would break inside a word (below) |
| Label | `label` | `label` |

States:
- Unselected: 1 dp `outline` border, `radius-full`, label `text-secondary`.
- Selected: the indicator sits under the item: fill `accent-container`, 1 dp border `on-accent-container`, corner `radius-xs`; label `on-accent-container`; the item's own outline is hidden. The rounded-rect shape with a strong border is the non-colour cue (pill outline vs rounded rect; border ≥ 3:1 in both themes: amber on `surface-raised` dark, Ink on white light).
- Pressed: ripple bounded to the item, outline morphs `radius-full` → `radius-xs` (`spring-effects-default`), item scales to `press-scale` (`spring-spatial-fast`). Pressing previews the selected shape.
- Focus-visible: 2 dp `focus` ring offset 2, following the current shape.
- Disabled: not used in Phase 1.
- Nothing selected (allowed; e.g. a goal not yet set): all items unselected, no indicator. The Settings pickers always have one item selected.
- `fill`, stacked (Phase 2): when any label would break inside a word at the current font scale (measured, not guessed), the group lays its items out vertically: full width, 40 visual / 48 touch each, gap `space-2`, same states. This supersedes goal-sheet.md §7 "never two rows of items". Settings "System" stacks from about 1.5× on 360 dp; the goal sheet's "Maintain" from about 1.3× (estimates; the measured rule decides).

Motion on selection change:

| Element | Property | Token |
|---|---|---|
| Indicator | translateX + width to the new item | `spring-spatial-fast` |
| Old item outline | opacity 0 → 1 | `spring-effects-default` |
| New item outline | opacity 1 → 0 | `spring-effects-fast` |
| Labels | colour swap (`on-accent-container` ↔ `text-secondary`) | `spring-effects-default` |
| First selection (nothing selected before) | indicator opacity 0 → 1 at the item, no slide, no scale | `spring-effects-default` |
| Selected item's label changes width (Other date → `Tue 24 Nov`) | item width (layout transition) and indicator width, same spring | `spring-spatial-fast` |
| Items wrapped onto two rows, or a stacked `fill` group (large font) | indicator does not slide diagonally or vertically: fades out at the old item (`spring-effects-fast`) and in at the new one (`spring-effects-default`) | |

Reduced motion: indicator jumps, colours swap instantly, no press scale or morph.

Under a theme reveal (§4.12) the indicator jumps to the new item: the overlay covers the change and the reveal is the motion.

Accessibility: `radiogroup` with a label (page specs give it); each item a `radio` with checked state; touch target 48 tall, ≥ 48 wide.

### 5.19 Odometer number (new, Phase 1)

Displays a value that can change in place with a digit roll. Used for today's weight (`display`), the lead stat (`headline`) and the other stats (`stat`). Rules in §4.6.

Anatomy:
- The value string is a row of character cells in the value's type token with tabular figures, so every digit cell has the same width and nothing shifts when digits change.
- Each cell is clipped to the token's line box (`display` 48, `headline` 36, `stat` 28 at 1.0 font scale; the clip grows with the capped font scale). A rolling glyph travels exactly one line box, so it leaves and enters fully hidden.
- Cells: digits, the decimal separator, the grouping separator, the sign (`−` U+2212, `+`). A sign that changes is a changed cell and rolls like a digit.
- The unit (` kg`, ` kg/wk`) is static text beside the odometer, never part of it.

Change behaviour:
- Same string length: compare cell by cell; changed cells roll (old glyph out, new glyph in) in the direction of the numeric change (§4.6), translateY `spring-spatial-default`, old opacity → 0 `spring-effects-fast`, new opacity 0 → 1 `spring-effects-default`. Unchanged cells do not move.
- Different length, or a non-numeric value on either side (`—`, `Reached`): whole-value crossfade (out `spring-effects-fast`, in `spring-effects-default`). Layout width snaps to the new value at the start of the crossfade (no width animation).
- A new value while a roll is running: the running roll jumps to its end state, then the new roll starts from there.
- Colour change of the value (`text` ↔ `positive`): `spring-effects-default`, simultaneous.
- Reduced motion: instant swap.

Accessibility: the odometer is one text element whose accessible label is the full current value with its unit spelled out ("82.4 kilograms"); cells are hidden from TalkBack. The odometer itself is not a live region; page specs announce results.

### 5.20 Section header (Settings, Phase 2)

One line of `caption` in `text-secondary`, sentence case, on the 16 dp gutter, `accessibilityRole="header"`. Spacing: `space-8` above (the first header on a screen sits `space-4` under the top app bar), `space-2` below to a choice group, 0 below to a list row (the row's own centring provides the gap). It names the controls under it. It is not an eyebrow and never sits above another heading. No divider, fill or icon. Later features add a section as one Section header followed by rows or a choice group.

### 5.21 Backup celebration (backup feature, one-off)

Full-window layer in the overlay host (§5.11, same level as a modal: above the navigation bar and snackbar, below the theme reveal). Opaque `bg` backdrop; 112 dp `positive` disc with an 8 dp round-capped check in `bg` (import: a counter-clockwise restore arrow in the same stroke); headline `display` `text`; sub-line `body` `text-secondary`; counts `title` tabular in `text` with `text-secondary` separators; one full-width `filled` button. Confetti in one Skia `Canvas` between backdrop and content. Motion and the exception it rests on: §4.13. Layout, copy, timeline, physics, TalkBack and reduced motion: `design/pages/settings.md` §14.9. Not reusable for other successes.

### 5.22 Swipe-to-delete row (History feature, new)

A list row (§5.14, inset variant) that deletes when swiped **left** past a delete point, with no dialog; Undo in the snackbar is the safety net. Reusable for any later list whose rows delete with Undo (lifting tracker sets). It is an accelerator: the row's tap path must also reach a delete (with confirm), so the swipe is never the only way. User decision 2026-12-03 (History).

Anatomy (two layers in the row's inset `radius-sm` shape, clipped to it):
- **Slot** (back): the full row shape, `surface-sunken`. A `trash-2` `icon-md` 24 sits 24 dp from the slot's right edge, vertically centred, fixed to the slot (the row uncovers it; it does not travel). Icon `text-secondary`.
- **Row** (front): the normal row content on an opaque `bg` fill with `radius-sm` corners, so its rounded trailing edge shows against the slot as it moves. Ripple and focus ring as §5.14.
- Nothing is drawn behind a row at rest. No swipe affordance or hint at rest.

Gesture (constants in §4.3):
- Direction: leftward (end-to-start) only. Rightward does nothing; an active swipe dragged back right stops at rest (clamped, no rubber band).
- Start: after `swipe-activate` (16 dp) leftward while vertical travel stays under `swipe-fail-y` (10 dp). Vertical travel first gives the touch to the list scroll, and while the list scrolls no row swipe starts. While a row is swiped, the list does not scroll. One row at a time.
- The row follows the finger 1:1, from 0 to −row width.
- **Armed:** at `swipe-arm` (40% of the row width) the slot turns `danger` and the icon `on-danger` (`spring-effects-default`); below `swipe-disarm` (32%) it returns to `surface-sunken` / `text-secondary`. Armed is the only threshold cue (no haptics in v1): a large luminance step (`danger` vs `surface-sunken` 6.3 dark / 4.5 light), never hue alone.
- **Release:** armed, or a leftward fling ≥ `swipe-fling` (1.0 dp/ms) after ≥ 20% → **delete**. Otherwise → spring back to 0 (`spring-spatial-default`, release velocity, `overshootClamping`).
- Delete: the write starts on release. The row continues off the left edge (`spring-spatial-default`, release velocity, clamped); after `delay-follow` (100 ms) the row leaves the list: opacity → 0 on `spring-effects-fast`, and the rows below move up to their new place on `spring-spatial-default` (a layout transition of the list's cells, on the UI thread; the row's own height no longer animates). The list drops the row at once, so FlashList relayouts once. Snackbar with Undo at 200 ms (§5.13). At rest ≈ 300 ms.
- Undo / failed write: the row returns to the list at once and fades in (`spring-effects-default`) while the rows below slide down to make room (`spring-spatial-default`), no slide back. Off-screen rows just reappear.
- System gestures: Android owns drags that start in its gesture insets at either screen edge (Back). The component sets **no** gesture-exclusion rects; a drag starting at the right edge is Back, not a delete.
- Press: drag start cancels the row's press (ripple fades, `press-scale-wide` returns).

Accessibility:
- A custom accessibility action **"Delete entry"** on the row does exactly what the swipe does (immediate delete, same snackbar and Undo, the row leaving without the slide). It is the non-drag path required by WCAG 2.5.7 and serves TalkBack, Switch Access and keyboard users alike.
- After an action delete, accessibility focus moves to the row now in the slot (next; previous if it was last; the empty state's title if the list emptied). The snackbar announces itself; focus never moves to it.
- The slot and its icon are hidden from TalkBack.

Reduced motion: the drag still tracks the finger. Armed colour change instant. Release below the delete point snaps back instantly. Delete: row and slot fade out together (`dur-quick`), then the gap closes instantly. Undo: instant.

### 5.23 Launch intro overlay (launch feature, v2)

A full-window, edge-to-edge overlay rendered once per JS context, outside `SQLiteProvider`, above every other layer. Container background: `bg` of the **phone's** scheme (read once, frozen), the same as the native splash, until the exit starts; then transparent. One Skia canvas (no `androidWarmup`, not `opaque`) draws, back to front, inside a group clipped by the exit hole: its own `bg`, the ripple ring, the letter guide strokes, the trimmed ink strokes (crossbar, and stem + bowl + tail as one path) in `text`, the dot in `now-dot`, and the wordmark as round-capped stroked paths in `text`, never trimmed. Geometry is the centreline data generated from `design/logo/build_logo.py`. The name is never set in Manrope (logo kit rule). Fades mix colours toward `bg`; nothing animates opacity except the ripple. Hidden from accessibility; nothing announced. A tap skips once the app is ready (the hole opens from the dot's current centre). Behaviour, geometry and timeline: `design/pages/launch.md`; motion: §4.14.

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
- Range change: the x and y domains animate from old to new (`spring-spatial-default`); marks are recomputed per frame from the animated scales, so the chart zooms rather than morphs. Gridline labels crossfade (`dur-quick`). Reduced motion: `dur-quick` crossfade between the two states.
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
borderRadius: { xs: '8px', sm: '12px', card: '20px', sheet: '28px', full: '9999px' },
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

Strokes, chart sizes, elevation and motion are not Tailwind concerns: export them from `src/theme/tokens.ts` under the same names (`stroke.trend = 3`, `motion.springSpatialDefault`, `motion.easeStandard = [0.2, 0, 0, 1]`, ...; full motion list in §4.11).
