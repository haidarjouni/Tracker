# Launch intro (cold start)

Spec for the branded intro between Android's native splash and the Dashboard. Design only. Tokens and components come from `design/DESIGN.md` (§4.14 is the system entry for this spec). Written 2026-12-04.

---

## 1. Summary

| | |
|---|---|
| Job | Make opening the app feel like Tracker: the mark the user already sees on the native splash makes room, and the name `tracker` is written out beside it in the logo's own stroke. Then the Dashboard arrives |
| Audience | The owner, opening the app once to a few times a day, usually to log a value. Cold starts are rarer than resumes (Android keeps the process) |
| Mode | Experience inside an Operate app: one short authored moment, then the tool |
| Primary action | None. The intro never asks for anything. A tap skips it (§8.3) |
| Design source | `design/DESIGN.md` (project design system; there is no project design skill). Logo geometry: `design/logo/build_logo.py` and `design/logo/final/` |
| Platform | Android only (Expo SDK 58, React Native, New Architecture). Reanimated 4 + `@shopify/react-native-skia` 2.14, both installed. No new native library, no Lottie, no `app.json` change, no rebuild |

Frequency gate (find-animation-opportunities): cold start is "occasional" (a few times a day at most; resumes never play it). Purpose: **preventing a jarring change** (native splash → app) and brand identity, which the user asked for. It passes only because it is short (overlay gone 935 ms after the first JS frame), plays on the cold start only, runs while the app loads anyway, and can be skipped with a tap.

---

## 2. Direction

**"Written in one stroke."** The Tracker mark is a lowercase t drawn as one round-capped monoline: the stem drops, the tail rises into a trend line, and the separate dot is today's entry. The intro keeps that mark rigid, because the kit forbids moving the dot or changing its gap. The mark glides left into its place in the horizontal lockup. Then the wordmark `tracker` writes itself out to its right in the same round-capped stroke: pen down, pen along the letter's path, pen up, one letter after another, left to right. Left to right is the direction time runs in every Tracker chart, so the name grows the way a line grows in the app, one day at a time.

Why this and not a straight copy of Hevy's slide plus fade-in: the slide is kept (it is the spatial part the user liked), but the name is not faded in as generic text. It is drawn from the logo's own construction. `build_logo.py` builds every letter from centreline strokes (lines, arcs, one ring) with round caps. Those centrelines become trimmed Skia strokes, so the write-on is the logo being drawn the way it was built. At rest the result is the official horizontal lockup, exact to the vector.

No new colour, no glow, no particles, no bounce. The motion personality stays DESIGN.md §4's "calm and precise": springs with no visible overshoot.

**Rejected (do not build):**
- **Redrawing the symbol itself (stem drops, tail climbs, dot lands).** It would be the most literal reading of the mark, but the native splash already shows the full symbol. Erasing it to redraw it would be a visible flash at the handoff.
- **Moving or pulsing the dot on its own.** The logo kit forbids moving the dot or changing its gap. A pulse is the ambient now-dot pulse that the dashboard spec already rejected.
- **A mint trend line sweeping under the name.** Mint means data (§1.4) and is not part of the logo.
- **Flying the lockup into the top app bar's lockup.** The flight would cross over a third of the screen, which breaks the 1/3 rule. It would also need to recolour mid-flight when the app theme differs from the phone theme, and it adds a second motion the user would watch on every cold start.
- **A tagline.** It would not be readable inside 0.8 s. It adds copy to every cold start, and the kit has no tagline lockup. The mark and the name already say what the app is.
- **Manrope text for the name.** The logo kit rules say "Retype `tracker` in a font: don't. Use the wordmark file." The wordmark's monoline strokes are not Manrope glyphs, and text cannot be trimmed along a pen path. The name is drawn from the wordmark geometry (§4.2).
- **A haptic.** v1 has no haptics (CLAUDE.md), and the user did not cause the intro.

---

## 3. Layout

One full-window overlay (edge to edge, under the status bar and the navigation bar), above every other layer. It contains one Skia `Canvas` that fills the overlay.

### 3.1 Coordinate frame

- **Origin `O`** = window centre, shifted **1.41 dp up**: `O = (W / 2, H / 2 − 1.41)`. `W` and `H` are the overlay's own layout size, which is the full window. Why 1.41: the native splash centres its 120 dp image on the window, and the mark's ink sits 12/1024 of the image above the image centre (the logo's optical lift). `O` is the centre of the mark's ink in the native frame.
- All logo geometry is in **lockup units (L)**: the coordinate space of `design/logo/final/tracker-horizontal.svg`, which equals `build_logo.py` `lockups()` before the viewBox padding. Exact numbers are in §4.2.
- Reference points in L: symbol ink centre `S = (125.53, 115.00)`, lockup ink centre `C = (606.36, 115.00)`. Lockup ink box: x 0 → 1212.73, y −0.20 → 230.20.

### 3.2 Native splash, and how the 120 dp icon maps to the visible mark

`expo-splash-screen` (`imageWidth: 120`) draws the 1024 px splash image into a 120 × 120 dp square at the centre of the Android 12+ `windowSplashScreenAnimatedIcon` canvas. That canvas is 288 × 288 dp, the "no icon background" spec. The generated `splashscreen_logo.png` files are 288/432/576/864/1152 px for mdpi to xxxhdpi. Android masks that canvas with a **192 dp circle**. The 120 dp square fits inside it (its diagonal is 170 dp), so **the mask clips nothing**.

The visible mark inside the 120 dp image (ink, from `splash-icon.svg`: x 96 → 928, y 118.2 → 881.8 of 1024):

| | Value |
|---|---|
| Ink width × height | **97.5 × 89.5 dp** |
| Ink centre | window centre x; **1.41 dp above** window centre y |
| Letter stroke | 13.33 dp |
| Dot diameter | 17.13 dp |
| Native scale | `kN = 0.388363` dp per L unit (89.479 dp ÷ 230.4 L) |

The light and dark splash PNGs have the same geometry (checked: crossbar, stem and dot positions match). Only the colours differ.

### 3.3 Final pose (the horizontal lockup)

The mark ends at **`m = 0.56`** of its native size, so the lockup is `kF = 0.56 × kN = 0.217483` dp per L unit:

| Element | Final size / position (dp, relative to `O`) |
|---|---|
| Whole lockup ink | 263.75 × 50.11 dp, centred on `O` (x −131.88 → +131.88) |
| Symbol ink | 54.6 × 50.1 dp, centre at **x −104.57**, y 0 (letter stroke 7.46, dot 9.60) |
| Gap symbol → wordmark | 17.47 dp (the lockup's own 0.32 × symbol width) |
| Wordmark ink | 191.68 × 41.76 dp, x −59.80 → +131.88, vertically centred on `O` (stroke 4.78 dp) |

So the mark only moves **horizontally** (104.57 dp, under a third of a 360 dp window) and shrinks. Nothing moves vertically. The lockup's vertical centre is the native mark's centre.

```
Native frame (t = 0)                  Final pose (t ≥ 645 ms)

          ┌──────────┐
          │    t·    │  97.5 × 89.5        ┌────┐
          │          │                     │ t· │ tracker
          └──────────┘                     └────┘
               ▲ O                       54.6 dp  17.5   191.7 dp
                                         |←──────── 263.75 dp ───────→|
```

**Narrow windows:** if `W − 2 × 32 < 263.75`, use `kF = (W − 64) / 1212.73` and `m = kF / kN`. The lockup keeps 32 dp side margins. This never triggers on a phone 328 dp wide or wider. Wide windows (tablet, unfolded foldable): same dp sizes, centred; nothing grows. Orientation is locked to portrait (`app.json`).

---

## 4. Components

### 4.1 `LaunchIntro` (new, DESIGN.md §5.23)

A full-window overlay rendered **once per JS context**, as the last child of the root layout's outermost view. It must be outside `SQLiteProvider`, because `SQLiteProvider` renders nothing until migrations finish and `PreferencesProvider` renders nothing until the theme is applied. The intro must draw before both.

| Part | Spec |
|---|---|
| Container | Absolute fill, background = `bg` of the **splash scheme** (§6), `opacity` animated (the exit). It blocks touches until the exit starts; from the exit's first frame it is `pointerEvents="none"`. Hidden from accessibility (§10) |
| Canvas | One Skia `Canvas`, absolute fill, with `androidWarmup` (the theme reveal's fix for the first frame on Android). No per-frame React state: every animated value is a Reanimated shared value passed to Skia props |
| Symbol group | Skia `Group`, transform `[translateX O.x + X, translateY O.y, scale kN × s, translateX −125.53, translateY −115]`, with `X` and `s` from one progress `p` (§8.1). Contains the five symbol primitives of §4.2: four letter strokes in `text`, the dot in `now-dot` |
| Wordmark group | Skia `Group`, transform `[translateX O.x, translateY O.y, scale kF, translateX −606.36, translateY −115]` (static). Contains seven glyph groups. Each glyph's primitives are stroked paths in `text` with `end` = that glyph's trim (§8.1) |

Stroke rules (all primitives): `style: stroke`, `strokeCap: round`, `strokeJoin: round`, stroke width = 2 × hw in L units (the group scale converts it). Symbol hw **17.157**, wordmark hw **11**. Dots are filled circles. Drawn this way, a stroked centreline with round caps is the same shape as the filled outlines in the SVG files.

The symbol may instead be drawn from the filled outline paths of `tracker-horizontal.svg` (it never trims). Pick one per symbol. Do not mix.

A glyph is **not drawn at all** until its trim is > 0.001. A zero-length trimmed path must never leave a stray cap dot before the pen starts.

### 4.2 Logo centreline data (new data module)

The geometry comes from `design/logo/build_logo.py` (`symbol_raw` + `fit`, `glyphs`, `KERN`, `lockups`), in lockup units. Do not hand-edit it: if the logo changes, regenerate it from the script. Arc angles are in screen degrees (y down). `sweep = a2 − a1` exactly as in the script, and the path starts at `from`. The path direction is the pen direction (the write-on follows it).

**Symbol** (hw 17.157; fixed, never trimmed):

| # | Primitive |
|---|---|
| 1 | line (17.16, 80.69) → (125.00, 80.69), crossbar |
| 2 | line (63.73, 16.96) → (63.73, 151.77), stem |
| 3 | arc c (125.00, 151.77) r 61.28, from 180°, sweep −135°, bowl |
| 4 | line (168.33, 195.10) → (189.13, 174.30), rising tail |
| 5 | dot c (228.99, 134.43) r 22.06 (fill, `now-dot`) |

**Wordmark** (hw 11), by glyph, in writing order:

| Glyph | Primitives (all start together within the glyph) |
|---|---|
| t | line (342.39, 80) → (394.39, 80); line (362.39, 36) → (362.39, 160); arc c (402.39, 160) r 40 from 180° sweep −135° |
| r | line (474.68, 80) → (474.68, 200); arc c (518.68, 124) r 44 from 180° sweep +100° |
| a | ring c (620.32, 140) r 60 from 0° sweep −360° (build it as two −180° arcs so the direction holds: right → top → left → bottom, like a handwritten a); line (680.32, 80) → (680.32, 200) |
| c | arc c (784.32, 140) r 60 from 315° sweep −270° |
| k | line (872.74, 30) → (872.74, 200); line (936.74, 80) → (872.74, 144); line (898.74, 118) → (946.08, 200) |
| e | line (984.08, 140) → (1104.08, 140); arc c (1044.08, 140) r 60 from 360° sweep −315° |
| r | line (1150.08, 80) → (1150.08, 200); arc c (1194.08, 124) r 44 from 180° sweep +100° |

7 glyphs and 15 primitives. Inside a glyph, all of its primitives trim from 0 to 1 together, each along its own direction: stems top to bottom, bars left to right, bowls in pen order.

### 4.3 Splash control (`src/ui/splash.ts`, changed behaviour)

Today a single moment, `hideSplashOnce`, both hides the native splash and fires `onSplashHidden`, which starts the Dashboard entrance. The intro splits it into three moments:

| Moment | When | Does |
|---|---|---|
| **Native handoff** | The intro's first frame is on screen (§8.2 F0) | `SplashScreen.hide()`. No listeners fire |
| **App ready** | Exactly today's trigger: the first dashboard read settles (success or error), or the 500 ms cap after migrations (`startSplashCap`) | Marks ready. No listeners fire while the intro runs |
| **Intro exit** | `max(F0 + 770 ms, app ready)`, or a skip (§8.3) | Overlay exit starts; `onSplashHidden` listeners fire on this frame, so `Rise` (Dashboard entrance) needs no change |

When the intro does not play (reduced motion; intro failed, §9), everything stays as today: app ready → native hide + listeners in one step.

---

## 5. Typography

None. The name is the wordmark drawing (§2 rejected Manrope). No text is shown, so font scale does not apply: the logo is a graphic and keeps its dp size at every font scale, like the native splash.

---

## 6. Spacing and colour

**Splash scheme.** The native splash follows the **phone's** theme (DESIGN.md §3.6), so the intro uses the phone's scheme too, not the app's. Read `Appearance.getColorScheme()` **once**, when the intro module first evaluates, before `PreferencesProvider` can call `Appearance.setColorScheme`. Freeze it for the intro's life: never subscribe, never re-read.

| Role | Token (splash scheme) | Dark value | Light value | Matches native |
|---|---|---|---|---|
| Overlay background | `bg` | Ink | Paper | splash `backgroundColor` #0D1113 / #F2F5F4 |
| Letter + wordmark | `text` | Paper | Ink | splash icon letter |
| Dot | `now-dot` | Amber | Deep amber | splash icon dot |

Colours are read from `colors[splashScheme]` in `src/theme/tokens.ts`. Raw hex is not allowed. Spacing: the 32 dp narrow-window margin (`space-8`) is the only spacing value. Everything else is the logo's own proportions (§3.3).

**Theme mismatch** (app pinned Light or Dark against the phone): the intro is in the phone's colours. At the exit, the overlay's opacity fade is also the crossfade into the app's theme (Ink ↔ Paper for about 165 ms). No other treatment. This is the same acceptance as DESIGN.md §3.6.

**System bars while the intro shows:** the status-bar and navigation-bar icon style follows the **splash scheme** (light icons on Ink, dark on Paper). From the exit frame they follow the app theme (ThemeRoot, as today). If the implementation cannot get this ordering without fighting `ThemeRoot`'s `StatusBar`, the allowed fallback is to let ThemeRoot own the bars throughout. That is wrong only in the theme-mismatch case and for under 1 s. Say which way was built in the implementer report.

---

## 7. Responsive behaviour

- Portrait only (locked). Origin and sizes come from the overlay's layout, so any window size works (§3.3 narrow rule; wide windows centre at the same dp size).
- Edge to edge: the overlay covers the status bar and navigation bar areas, exactly like the native splash. **Do not** apply safe-area insets: the native icon is centred on the full window, not the safe area.
- Display size (density) changes scale native and JS identically, because both are in dp.
- Foldables: a fold or unfold during the intro relayouts the overlay. Recompute `O` from the new layout and jump to the new geometry (no animation for the relayout).

---

## 8. Interactions and motion

### 8.1 Animated values

| Value | Range | Driven by |
|---|---|---|
| `p` (mark progress) | 0 → 1 | `withSpring` **`spring-spatial-slow`** (`spring('spatialSlow')`, settles ≈ 297 ms) |
| `X` (mark translateX, dp) | `X = −104.57 × p` | derived |
| `s` (mark scale) | `s = 1 − (1 − m) × p` = 1 → 0.56 | derived (same spring: translate and scale are one motion) |
| `trim[i]` (glyph i, i = 0…6) | 0 → 1 | `withDelay(160 + 40 × i, withSpring(1, spring('spatialDefault')))`, started at motion start; clamp the drawn value to ≤ 1 |
| `o` (overlay opacity) | 1 → 0 | `withSpring(0, spring('effectsDefault'))` at the exit (settles ≈ 166 ms) |

All values are scheduled on the UI thread at once, at motion start (`withDelay`). Migrations and the dashboard read run on the JS thread at the same time and cannot stall the intro. Only the exit needs JS (the ready signal).

### 8.2 Timeline

Times are ms from **F0 = the intro's first drawn frame** (= native handoff).

| Phase | Start | Duration | What |
|---|---|---|---|
| H. Handoff hold | 0 | 50 | Static native-identical frame. `SplashScreen.hide()` is called at F0; the hold makes sure the native splash is gone before anything moves |
| A. Make room | 50 | ≈ 297 (spring) | Mark slides left 104.57 dp and scales 1 → 0.56 about its ink centre (`spring-spatial-slow`). One decelerating stroke |
| B. Write | 210 (t) … 450 (last r) | each ≈ 194 (spring) | Glyphs write left to right, `stagger-entrance` 40 ms apart: t 210, r 250, a 290, c 330, k 370, e 410, r 450. Last at rest ≈ 645 |
| C. Hold | 645 | ≥ 125 | Complete lockup, still. It is read here |
| D. Exit | **E = max(770, app ready)** | ≈ 166 | Overlay opacity 1 → 0 (`spring-effects-default`); `pointerEvents` none from E; `onSplashHidden` fires at E → Dashboard entrance (DESIGN.md §4.5) plays under the fading overlay. Overlay unmounts at the first frame `o` < 0.01 (≈ E + 165) |

Why the write starts at 210: the mark's right edge passes the t's left edge (x −59.80) at about 230 ms, while the dot is still a few dp to the right. The t's pen starts on its crossbar, whose row lies above the dot (crossbar y −10 to −5 dp, dot y −0.6 to +9.4 dp at that moment). By the time the t's stem pen reaches the dot's height (≈ 267 ms) the dot has passed (right edge −67.8 dp vs stem −55.5 dp). So no stroke is ever drawn under the moving mark. Starting earlier would collide; starting later wastes time.

Budget (data ready before 770, the usual case): overlay gone ≈ **935 ms** after F0; Dashboard entrance last card at rest ≈ 770 + 395 = **1165 ms**, within the 1.2 s target. The first Dashboard number is readable at about 850 ms.

### 8.3 Frame-by-frame table (60 Hz; values computed from the spring step responses)

`X` in dp; trims for t r a c k e r; `o` = overlay opacity. "–" = glyph not drawn yet.

| t (ms) | Frame | Phase | p | X | s | t | r | a | c | k | e | r | o | Dashboard |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | F0 | H | 0 | 0 | 1.000 | – | – | – | – | – | – | – | 1 | mounted under overlay, cards at opacity 0 |
| 17 | F1 | H | 0 | 0 | 1.000 | – | – | – | – | – | – | – | 1 | |
| 33 | F2 | H | 0 | 0 | 1.000 | – | – | – | – | – | – | – | 1 | |
| 50 | F3 | A starts | 0 | 0 | 1.000 | – | – | – | – | – | – | – | 1 | |
| 67 | F4 | A | .036 | −3.8 | .984 | – | – | – | – | – | – | – | 1 | |
| 100 | F6 | A | .224 | −23.5 | .901 | – | – | – | – | – | – | – | 1 | |
| 133 | F8 | A | .446 | −46.6 | .804 | – | – | – | – | – | – | – | 1 | |
| 150 | F9 | A | .549 | −57.4 | .758 | – | – | – | – | – | – | – | 1 | |
| 200 | F12 | A | .778 | −81.4 | .658 | – | – | – | – | – | – | – | 1 | |
| 250 | F15 | A + B | .906 | −94.7 | .601 | .30 | – | – | – | – | – | – | 1 | |
| 300 | F18 | A + B | .966 | −101.0 | .575 | .73 | .40 | .03 | – | – | – | – | 1 | |
| 350 | F21 | B | .991 | −103.6 | .564 | .93 | .79 | .50 | .10 | – | – | – | 1 | |
| 400 | F24 | B | .999 | −104.5 | .560 | .99 | .95 | .83 | .59 | .20 | – | – | 1 | |
| 450 | F27 | B | 1 | −104.6 | .560 | 1 | .99 | .96 | .87 | .67 | .30 | – | 1 | |
| 500 | F30 | B | 1 | −104.6 | .560 | 1 | 1 | 1 | .97 | .90 | .73 | .40 | 1 | |
| 550 | F33 | B | 1 | −104.6 | .560 | 1 | 1 | 1 | 1 | .98 | .93 | .79 | 1 | |
| 600 | F36 | B | 1 | −104.6 | .560 | 1 | 1 | 1 | 1 | 1 | .99 | .95 | 1 | |
| 645 | F39 | C | 1 | −104.6 | .560 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | |
| 770 | F46 | D starts (E) | 1 | −104.6 | .560 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | `onSplashHidden`: log card starts rising |
| 800 | F48 | D | | | | | | | | | | | .66 | card 2 starts (40 ms stagger) |
| 850 | F51 | D | | | | | | | | | | | .17 | first number readable |
| 900 | F54 | D | | | | | | | | | | | .03 | |
| 935 | F56 | done | | | | | | | | | | | <.01 → unmount | entrance continues |
| 1165 | F70 | | | | | | | | | | | | | last of six cards at rest |

The spring overshoot of ζ 0.9 (0.15%) moves `X` by 0.1 dp at most. It is invisible and needs no clamping. The trims are clamped to ≤ 1 anyway, so a stroke never draws past its end.

### 8.4 Data ready before or after the intro

| Case | Behaviour |
|---|---|
| Ready before 770 ms (normal: migrations + read are typically < 100 ms) | Exit at exactly 770 |
| Ready between 770 ms and the cap | The lockup holds, completely still (no loop, no spinner, no pulse), until ready, then exits. Same wait as today's splash, just branded |
| Read slow (500 ms cap after migrations) | Today's cap marks app ready, so the intro exits and the Dashboard entrance plays on skeletons (DESIGN.md §4.5, unchanged) |
| Migrations slow (no cap today) | The lockup holds until migrations finish. That is today's behaviour with the native splash; there is nothing to show before them |
| Read fails | Today's flow: app ready fires on error too; the intro exits onto the Dashboard error state |

### 8.5 Interactions

| Input | Behaviour |
|---|---|
| **Tap anywhere** during H, A, B or C, app ready | **Skip:** the exit (D) starts on that frame from wherever the motion is. Partly written glyphs and a mid-slide mark fade with the overlay; nothing jumps to the end pose first. The tap is consumed (it never reaches the Dashboard). Purpose: an impatient user is never held |
| Tap, app **not** ready | Ignored (there is nothing to reveal). The intro continues; the exit starts at ready |
| Tap during D | Passes through to the Dashboard (`pointerEvents` none from E; the entrance never blocks interaction, §4.5) |
| System Back | Not intercepted. Android sends the app to the background (Dashboard is the root): see next row |
| App leaves the foreground mid-intro | All motion jumps to its end values (`p` = 1, every trim = 1); the overlay stays. On return: if ready, run D normally (fade + entrance: still part of this cold start, not a resume); otherwise hold until ready |
| Theme or font-scale change mid-intro | Ignored by the intro (scheme frozen, no text). The app beneath updates as usual |

No press feedback, no ripple: the overlay is not a control.

### 8.6 Motion table

| Element | Trigger | Property | Duration / spring | Easing | Delay | Reduced motion |
|---|---|---|---|---|---|---|
| Mark | Motion start (F0 + 50) | translateX 0 → −104.57 dp, scale 1 → 0.56 | `spring-spatial-slow` (≈ 297 ms) | spring, ζ 0.9 | 0 | Intro does not play (§8.7) |
| Glyph i (t r a c k e r) | Motion start | path `end` 0 → 1 | `spring-spatial-default` (≈ 194 ms) | spring, ζ 0.9 | 160 + 40 i ms (`stagger-entrance`) | Does not play |
| Overlay | E (max(770, ready)) or skip | opacity 1 → 0 | `spring-effects-default` (≈ 166 ms) | spring, ζ 1 | 0 | Does not play |
| Dashboard cards | E (`onSplashHidden`) | DESIGN.md §4.5 entrance | unchanged | unchanged | `stagger-entrance` | unchanged (off) |

### 8.7 Reduced motion

When Android "Remove animations" is on (Reanimated `useReducedMotion()`, read synchronously at the intro's first render), **the intro does not render at all**. The launch is exactly today's: the native splash stays until app ready, hides on the app's first frame, and the Dashboard entrance is off (§4.8).

Why not a crossfade to a static lockup: it would add about 0.5 s of waiting for users who chose fewer animations, and the name is on the Dashboard's top app bar (the horizontal lockup) on its first frame anyway. "Fewer and gentler" here means none, because nothing in the intro carries information.

---

## 9. States

| State | Behaviour |
|---|---|
| Normal cold start | §8.2 |
| Reduced motion | No intro (§8.7) |
| Resume from background (hot start) | No intro: the root layout does not remount. The intro is gated by a module-level "played" flag in the JS context |
| Activity recreated with the JS context alive (warm start, e.g. after Back on Android < 12) | No intro (flag already set). Same as today's splash handling. ASSUMPTION, see §13 |
| Intro fails (Skia throws, or no first canvas draw within 500 ms of the intro mounting) | Unmount the intro silently. Fall back to today's path (app ready → native hide + listeners). Never leave the native splash or a blank overlay stuck |
| Slow data | §8.4 |
| Empty / first run | Same intro. Nothing in it depends on data |
| Error | §8.4 "Read fails" |

---

## 10. Accessibility

- **TalkBack:** the overlay is hidden from accessibility (`importantForAccessibility="no-hide-descendants"`, `accessibilityElementsHidden`). **Nothing is announced.** The logo carries no information the Dashboard does not already give, and an announcement that the overlay removes after 0.8 s would interrupt the reading of the Dashboard. TalkBack focus lands on the Dashboard as today; the app's name is spoken from the top app bar's lockup label. Under TalkBack a single tap explores rather than activates, so the intro is not skipped by touch; it ends on its own at 770 ms.
- **Reduced motion:** §8.7.
- **Contrast:** the logo colours on `bg` are the brand kit's and the native splash's (`text` on `bg` 17.3:1 in both themes). The light dot (deep amber on Paper, about 2.9:1) is part of a logotype, which WCAG exempts, and it carries no meaning on its own.
- **Touch targets:** not applicable (the whole window is the skip area).
- **Flashing:** none. The only full-screen change is the exit fade (≈ 166 ms, one transition, not a flash). In the theme-mismatch case it is a single Ink ↔ Paper crossfade, well under the three-flashes-per-second threshold.
- **Time limits:** the user never has to act; nothing times out.

---

## 11. UX copy

None on screen. No accessibility label, because the overlay is hidden from accessibility. No tagline (§2).

---

## 12. Flow

```
App icon tap (cold start)
  → Android native splash (static mark; phone theme)       [system, while the JS bundle loads]
  → F0: LaunchIntro first frame = identical mark            [native splash hidden underneath, invisible swap]
  → 50 ms: mark glides left + shrinks; 210-645 ms: "tracker" writes out
  → E = max(770 ms, app ready) or tap: overlay fades (≈ 166 ms) while the Dashboard entrance plays
  → Dashboard (interactive from E)
```

Entry: cold start only. Exit: always to the Dashboard (launch always opens the Dashboard). There is no back path into the intro.

---

## 13. Assumptions and open decisions

- ASSUMPTION: `Appearance.getColorScheme()` read when the intro module first evaluates returns the phone's scheme (nothing has called `setColorScheme` yet in a fresh process). Check by hand with the app pinned against the phone.
- ASSUMPTION: the native splash view is gone within 50 ms of `SplashScreen.hide()` (SDK 58, Android, no fade). If the first motion frames are seen to jump on device, lengthen the hold (H) in 16 ms steps. Do not start the motion earlier.
- ASSUMPTION: a warm start (Activity recreated, JS context alive) does not replay the intro, matching today's `hidden` flag in `splash.ts`. If the native splash is seen to stick in that case, that is an existing bug, not this feature.
- ASSUMPTION: under TalkBack the intro plays visually and is not touch-skippable (single tap explores). It ends at 770 ms on its own.
- Decided here (not the implementer's call): no tagline; wordmark drawn from logo centrelines, not Manrope; reduced motion = no intro; tap = skip only when ready; exit = overlay fade with the entrance underneath, which overlap.
- Implementer must report, not decide: which status-bar approach was built (§6).
- Open for the user: none required. Optional: whether the 125 ms hold (C) feels long enough to read the name on device. Raising `exitNotBefore` from 770 to 820 stays inside 1.2 s.

---

## 14. Test seams (pure logic only)

No component, screen or root-layout test (CLAUDE.md). Pure modules, tested directly:

1. **`launchPlan({ reducedMotion })`** (e.g. `src/lib/launch.ts`): returns `{ play: false }` when reduced, else `{ play: true, hold: 50, glyphDelays: [160, 200, 240, 280, 320, 360, 400] (relative to motion start), exitNotBefore: 770 }`. Tests: reduced → no play; 7 delays, strictly increasing by `staggerEntrance`.
2. **`exitAt(readyAt: number | null, now: number)`**: `null` while not ready; else `max(770, readyAt)`. Tests: ready 40 → 770; ready 900 → 900; not ready → null.
3. **`tapAction({ ready, exiting })`**: `'skip'` when ready and not exiting; `'ignore'` otherwise. Tests for all four combinations.
4. **`launchGeometry(W, H)`**: returns `{ origin, kN, kF, m, symbolX }`. Tests: 412 × 915 → origin (206, 456.09), kF 0.217483, m 0.56, symbolX −104.57; W 300 → kF = 236 / 1212.73 and m = kF / kN; ink width of the final lockup ≤ W − 64.
5. **Logo centreline data** (e.g. `src/lib/logoGeometry.ts`): tests that there are 7 glyphs and 15 primitives in order t r a c k e r; that stems run top to bottom (`p.y < q.y`) and bars left to right; symbol hw 17.157, wordmark hw 11; and, as a guard against drift, that the computed ink box is x 0 → 1212.73, y −0.20 → 230.20 (± 0.05).
6. **`splash.ts`** (existing tests updated): with the intro playing, app ready does not fire `onSplashHidden`; the intro exit fires it once; with no intro, app ready fires it as today; a second exit call is a no-op.

---

## 15. Check by hand (phone, hot reload; cold start = swipe the app away, then open)

1. Dark phone, dark app: the swap from native splash to intro is invisible (no jump, flash or size change at F0). Then the mark glides left, "tracker" writes out letter by letter, and the Dashboard arrives.
2. Light phone, light app: same, with Ink letters and a deep-amber dot on Paper.
3. Phone light, app pinned Dark (and the reverse): the intro is in the phone's colours, and the exit crossfades into the app theme with no flash. Check the status-bar icons are readable during the intro.
4. Final lockup: it matches the Dashboard's top-bar lockup in proportion (dot gap, letter spacing), and no stroke is drawn under the moving dot during the first letters.
5. Tap at about 300 ms: the intro fades out at once and the Dashboard entrance plays. A tap during the fade reaches the Dashboard.
6. Android "Remove animations" on: no intro, today's launch.
7. Press Home during the intro, then return: no replay and no half-finished state.
8. Resume from background: no intro.
9. TalkBack on: nothing announced, and focus lands on the Dashboard.
10. Total feel: the Dashboard is usable about 0.8 s after the intro appears. It should not feel slower than "a beat".
