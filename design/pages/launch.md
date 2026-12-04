# Launch intro (cold start), v2

Spec for the branded intro between Android's native splash and the Dashboard. Design only. Tokens and components come from `design/DESIGN.md` (§4.14 is the system entry for this spec, §5.23 the component). v1 was written and shipped on 2026-12-04; this is v2, written the same day after the user watched v1 on the phone ("looks bad and buggy"). Preview: `design/previews/launch-intro-v2.html` (open by double-click; Replay, phone theme, app theme, slow-mo, scrubber, frame step; `#t=520&light&opposite` deep-links to a paused frame).

**What changed from v1, and why**

| v1 problem (seen in the user's recording) | v2 answer |
|---|---|
| A big static copy of the mark stayed at the centre for the whole intro, under the moving mark and the name | Root cause found in Skia 2.14's Android code: `androidWarmup` makes `SkiaPictureView.onDraw` paint a bitmap of the first picture onto the view itself, and nothing clears it. The intro canvas was transparent, so that bitmap showed through every empty pixel. v2: no `androidWarmup`, the canvas paints its own background, and the native splash stays up until the canvas has drawn (§4.4) |
| The letter-by-letter write-on of `tracker` read as garbage mid-way ("tack·.", "tacka:") | The name is never trimmed. It rises in as one piece, with the same 8 dp rise the Dashboard cards use (§8) |
| The intro was in the phone's theme and the app in the other one: a hard light/dark jump at the end | The exit is a circle that opens out of today's dot and shows the real app underneath, in the app's theme. It is the same move as the Settings theme reveal, so a theme difference reads as a reveal and not as a flash (§6, §8) |
| The mark only slid; the user wants the t itself animated, with a moment for the dot | The pen redraws the t in its own stroke order, the tail flicks, and today's dot lands: it fills amber and sends one ripple (§2) |

Kept from v1: the pixel-identical native-splash handoff and its geometry, the three moments in `splash.ts`, cold start only, tap to skip once the app is ready, reduced motion = no intro, hidden from TalkBack, test seams at pure-logic level, and the Check by hand list.

---

## 1. Summary

| | |
|---|---|
| Job | Turn the static splash mark into the app's own story, once per cold start: the trend is drawn, today's entry lands, and the app opens out of that dot |
| Audience | The owner, opening the app once to a few times a day, usually to log a value. Cold starts are rarer than resumes (Android keeps the process) |
| Mode | Experience inside an Operate app: one short authored moment, then the tool |
| Primary action | None. The intro never asks for anything. A tap skips it once the app is ready (§8.5) |
| Design source | `design/DESIGN.md` (project design system; there is no project design skill). Logo geometry: `design/logo/build_logo.py`, `design/logo/final/` |
| Platform | Android only (Expo SDK 58, React Native, New Architecture). Reanimated 4 + `@shopify/react-native-skia` 2.14, both installed. No new library, no Lottie, no `app.json` change, no rebuild |

Frequency gate (find-animation-opportunities): cold start is "occasional" (a few times a day at most; resumes never play it). Purpose: **preventing a jarring change** (native splash to app, and a phone/app theme difference) plus brand identity, which the user asked for. It passes because it plays on cold start only, runs while the app loads anyway, makes the Dashboard usable at 900 ms (≤ 1.2 s target), and can be skipped with a tap.

---

## 2. Direction

**"Today's dot."** The Tracker mark is a lowercase t drawn as one round-capped monoline: the stem drops, the bowl turns, the tail rises into a trend line, and the separate dot is today's entry (logo README). The intro tells exactly that, in the logo's own construction:

1. **The mark steps back.** On the first moving frame the native mark lifts into its place in the stacked lockup, shrinks a little and fades to a quiet guide (20%). The dot dims to the same grey and shrinks to 60%: today is not logged yet.
2. **The pen redraws the t over its guide.** Crossbar first, left to right. Then one continuous pen stroke: the stem drops (it speeds up like something falling), turns through the bowl, and flicks up the tail. The tail points straight at the dot's centre (that is how `build_logo.py` places the dot), so the flick visibly "throws" at it. The faint guide is always there, so a half-drawn t still reads as a t, never as a broken glyph.
3. **Today's dot lands.** The instant the tail ends, the dot swells back to full size and fills amber, and one thin amber ripple spreads from it and fades. This is the only colour in the intro, and it arrives exactly where the logo puts colour.
4. **The name arrives.** `tracker` rises in below the mark as one piece (the stacked lockup, which the kit names for splash use).
5. **The app opens out of the dot.** A circle opens from the dot's centre and grows past the screen corners, revealing the Dashboard underneath (its normal cold-start entrance plays inside it). The intro started from today's point, and the app opens from it.

Why it fits: every beat is the logo's own meaning (drop, turn, rise, today's point), drawn with the logo's own centrelines, in the logo's two colours. The ripple and the opening circle are the same shape at two scales: the ripple hints at the reveal 380 ms before it happens. The exit reuses the app's existing theme-reveal grammar (DESIGN.md §4.12), so it is not a new effect.

Motion personality: DESIGN.md §4's "calm and precise". No overshoot anywhere: the dot swells on `spring-spatial-fast` (ζ 0.9) and never bounces. One ripple, no particles, no glow, no tagline.

**Logo kit rules during motion.** At rest the lockup is exact to the vector (`tracker-stacked*.svg`). The dot never moves relative to the mark. Its size changes only during the 470 ms before it lands (the gap is wider while it is small); the at-rest gap is the kit's. The ghost (20%) and the dot's grey are motion states, never a resting logo.

**Rejected (do not build):**
- **Per-glyph write-on of `tracker`** (v1). Partly trimmed letters read as other letters. The name is a label, not the hero.
- **The horizontal slide** (v1). The moving mark crossed the letters being written, and it left the mark at 54 dp, too small to carry an animation. The stacked lockup keeps the mark large and moves it only 30 dp, straight up.
- **A full-screen fade exit** (v1). In a theme mismatch it was a hard Ink ↔ Paper swap.
- **Erasing the mark and drawing it from nothing.** The first frame must equal the native splash; a blank frame after it would be a flash. The guide keeps the shape on screen the whole time.
- **A bounce, squash or second ripple on the dot.** DESIGN.md §4 bans visible overshoot (user decision 2026-12-01). One ring is enough.
- **The dot flying in, or moving along the trend line.** The kit forbids moving the dot.
- **Mint anywhere.** Mint means data (DESIGN.md §1.4) and is not in the logo.
- **Flying the lockup into the top app bar.** It crosses over a third of the screen and needs a mid-flight recolour.
- **A tagline, Manrope text, a haptic.** Unchanged from v1: no time to read it, the kit forbids retyping `tracker`, and v1 has no haptics.

---

## 3. Layout

One full-window overlay (edge to edge, under the status bar and the navigation bar), above every other layer. It contains one Skia `Canvas` that fills the overlay.

### 3.1 Coordinate frame

- **Origin `O`** = window centre, shifted **1.41 dp up**: `O = (W / 2, H / 2 − 1.41)`. `W`, `H` = the overlay's own layout size (the full window). `O` is the centre of the mark's ink in the native frame (the logo's optical lift; derivation in §3.2).
- All logo geometry is in **lockup units (L)**: the coordinate space of `design/logo/final/tracker-horizontal.svg` (= `build_logo.py` `lockups()` before the viewBox padding). v1's data module already uses these units; v2 reuses it (§4.2).
- Reference points in L: symbol ink centre `S = (125.53, 115.00)`; wordmark ink centre `Wc = (772.06, 115.00)`; dot centre `(228.99, 134.43)`, radius 22.06.

### 3.2 Native splash, and how the 120 dp icon maps to the visible mark (unchanged from v1)

`expo-splash-screen` (`imageWidth: 120`) draws the 1024 px splash image into a 120 × 120 dp square at the centre of the Android 12+ `windowSplashScreenAnimatedIcon` canvas (288 × 288 dp, the "no icon background" spec; `splashscreen_logo.png` is 288/432/576/864/1152 px for mdpi to xxxhdpi). Android masks that canvas with a **192 dp circle**. The 120 dp square fits inside it (its diagonal is 170 dp), so **the mask clips nothing**.

The visible mark inside the 120 dp image (ink, from `splash-icon.svg`: x 96 → 928, y 118.2 → 881.8 of 1024):

| | Value |
|---|---|
| Ink width × height | **97.5 × 89.5 dp** |
| Ink centre | window centre x; **1.41 dp above** window centre y |
| Letter stroke | 13.33 dp |
| Dot diameter | 17.13 dp; centre at **O + (40.18, 7.55) dp** |
| Native scale | `kN = 0.388363` dp per L unit (89.479 dp ÷ 230.4 L) |

The light and dark splash PNGs have the same geometry. Only the colours differ.

### 3.3 Final pose: the stacked lockup

The kit's stacked lockup (`build_logo.py` `lockups()`, stacked branch): symbol ink height = 1.6 × wordmark ink height, centred above it, gap = 0.35 × wordmark ink height. The mark ends at **`m = 0.8`** of its native size and the whole lockup is centred vertically on `O`.

| Element | Final size / position (dp, relative to `O`) |
|---|---|
| Whole lockup ink | 205.37 × 131.98 dp, centred on `O` (y −65.99 → +65.99) |
| Symbol ink | 78.0 × 71.58 dp, centre at **(0, −30.20)**; letter stroke 10.66, dot Ø 13.71 |
| Dot centre | **(+32.15, −24.16)** |
| Gap symbol → wordmark | 15.66 dp |
| Wordmark ink | 205.37 × 44.74 dp, centre at **(0, +43.62)**; stroke 5.13 dp; scale `kWord = 0.233018` dp per L |

So the mark moves **straight up 30.20 dp** and scales 1 → 0.8 about its ink centre. Nothing moves sideways. The mark's x centre is the wordmark's x centre (the kit centres the symbol's ink over the wordmark's ink).

```
Native frame (F0)                      Final pose (≥ 760 ms)

                                            ┌──────┐
          ┌──────────┐                      │  t·  │  78 × 71.6
          │    t·    │  97.5 × 89.5   ──►    └──────┘    ▲ −30.20
          │          │                         15.7
          └──────────┘                    t r a c k e r  205.4 × 44.7
               ▲ O                              ▼ +43.62
```

**Narrow windows:** if `W − 2 × 32 < 205.37`, multiply every final-pose value above (`m`, the lift, the wordmark offset and `kWord`) by `f = (W − 64) / 205.37`. This never triggers on a phone 270 dp wide or wider. Wide windows (tablet, unfolded foldable): same dp sizes, centred; nothing grows. Orientation is locked to portrait (`app.json`).

### 3.4 Draw order (back to front)

1. Background fill, `bg` (§4.4: the canvas must cover every pixel itself).
2. Ripple ring (under the letter, so the letter stays crisp where the ring passes the tail).
3. Letter guide (the four letter strokes, colour animated from `text` to the guide colour).
4. Letter ink (crossbar and main stroke, trimmed, in `text`).
5. Dot.
6. Wordmark.

Layers 1–6 sit inside one group clipped by the exit hole (§8.2 D).

---

## 4. Components

### 4.1 `LaunchIntro` (changed, DESIGN.md §5.23)

Rendered **once per JS context**, as the last child of the root layout's outermost view, outside `SQLiteProvider` (it must draw before migrations finish and before `PreferencesProvider` renders). Unchanged placement from v1.

| Part | Spec |
|---|---|
| Container | Absolute fill. Background = splash-scheme `bg` **until the exit's first frame**, then transparent (UI-thread animated style, keyed on hole radius > 0, §4.4). It blocks touches until the exit starts; from the exit's first frame it is `pointerEvents="none"`. Hidden from accessibility (§10). No container opacity animation in v2 |
| Canvas | One Skia `Canvas`, absolute fill. **No `androidWarmup`.** `opaque` stays false (the exit needs a transparent hole), so it is the default `TextureView`. `onSize` shared value for the handoff (§4.4). No per-frame React state: every animated value is a Reanimated shared value passed to Skia props |
| Hole group | Skia `Group` whose `clip` is a circle at the dot's current centre with radius `h` and `invertClip`, so everything inside the circle is cut away. Contains layers 1–6 of §3.4. `h` = 0 until the exit |
| Symbol group | Skia `Group`, transform `[translateX O.x, translateY O.y + lift × p, scale kN × (1 − (1 − m) × p), translateX −125.53, translateY −115]` with `p` from §8.1. Contains: guide strokes, ink strokes, dot |
| Guide strokes | The four symbol primitives (crossbar, stem, bowl, tail; §4.2) as stroked paths, colour `mix(text, guide, g)` (§6) |
| Ink strokes | Two stroked paths in `text`: **crossbar** (`end` = `bar`) and **main stroke** = stem + bowl + tail as **one continuous path** (`end` = `main`). Not drawn at all while their trim is ≤ 0.001 (a zero-length round cap would be a stray dot) |
| Dot | Filled circle at the dot centre, radius 22.06 L × dot scale, colour per §8.1 |
| Ripple | Stroked circle (no fill) centred on the dot, drawn in the **overlay's dp space** (not scaled by the symbol group), radius / width / alpha per §8.1. Not drawn before landing or after `rp` = 1 |
| Wordmark group | Skia `Group`, transform `[translateX O.x, translateY O.y + 43.62 + 8 × (1 − wr), scale kWord, translateX −772.06, translateY −115]`. The 15 wordmark primitives (§4.2) as stroked paths, **never trimmed**, colour `mix(bg, text, w)`. Not drawn while `w` ≤ 0.001 |

Stroke rules (all primitives): `style: stroke`, `strokeCap: round`, `strokeJoin: round`, stroke width = 2 × hw in L units (the group scale converts it). Symbol hw **17.157**, wordmark hw **11**. Drawn this way, a stroked centreline with round caps is the same shape as the filled outlines in the SVG files.

Fades are done by **mixing colours toward `bg`, never by opacity**, so overlapping strokes (crossbar over stem, the k's legs, the e's bar) never show darker seams, and no save-layer is needed. The only alpha in the intro is the ripple, which overlaps nothing of its own.

### 4.2 Logo centreline data (`src/lib/logoGeometry.ts`, small change)

Same data as v1, generated from `design/logo/build_logo.py`, in L units. Do not hand-edit; regenerate if the logo changes. Arc angles are in screen degrees (y down); the path starts at `from` and runs `sweep`.

**Symbol** (hw 17.157):

| # | Primitive | Length (L) |
|---|---|---|
| 1 | line (17.16, 80.69) → (125.00, 80.69), crossbar, drawn left to right | 107.84 |
| 2 | line (63.73, 16.96) → (63.73, 151.77), stem, top to bottom | 134.81 |
| 3 | arc c (125.00, 151.77) r 61.28, from 180°, sweep −135°, bowl | 144.39 |
| 4 | line (168.33, 195.10) → (189.13, 174.30), rising tail | 29.42 |
| 5 | dot c (228.99, 134.43) r 22.06 (fill) | |

**New export: `MAIN_STROKE`** = primitives 2, 3, 4 joined into one path (moveTo stem top, lineTo stem bottom, arc, lineTo tail end). They are already continuous: the stem ends exactly where the arc starts, and the arc ends exactly where the tail starts. Total 308.62 L. Trim fractions: stem ends at **0.4368**, bowl ends at **0.9047**. One path means one round cap (the pen tip) and no seams at the joins.

**Wordmark** (hw 11), unchanged from v1 (now never trimmed, so pen direction no longer matters):

| Glyph | Primitives |
|---|---|
| t | line (342.39, 80) → (394.39, 80); line (362.39, 36) → (362.39, 160); arc c (402.39, 160) r 40 from 180° sweep −135° |
| r | line (474.68, 80) → (474.68, 200); arc c (518.68, 124) r 44 from 180° sweep +100° |
| a | ring c (620.32, 140) r 60; line (680.32, 80) → (680.32, 200) |
| c | arc c (784.32, 140) r 60 from 315° sweep −270° |
| k | line (872.74, 30) → (872.74, 200); line (936.74, 80) → (872.74, 144); line (898.74, 118) → (946.08, 200) |
| e | line (984.08, 140) → (1104.08, 140); arc c (1044.08, 140) r 60 from 360° sweep −315° |
| r | line (1150.08, 80) → (1150.08, 200); arc c (1194.08, 124) r 44 from 180° sweep +100° |

Wordmark ink box: x 331.39 → 1212.73, y 19 → 211 (centre 772.06, 115).

### 4.3 Splash control (`src/ui/splash.ts`, unchanged from v1)

| Moment | When | Does |
|---|---|---|
| **Native handoff** | F0: the intro's canvas has drawn (§4.4) | `SplashScreen.hide()`. No listeners fire |
| **App ready** | Today's trigger: the first dashboard read settles (success or error), or the 500 ms cap after migrations (`startSplashCap`) | Marks ready. No listeners fire while the intro runs |
| **Intro exit** | `max(F0 + 900 ms, app ready)`, or a skip (§8.5) | The hole starts opening; `onSplashHidden` listeners fire on this frame, so `Rise` (Dashboard entrance) needs no change |

When the intro does not play (reduced motion; intro failed, §9), everything stays as today: app ready → native hide + listeners in one step.

### 4.4 First frame and handoff (new, replaces v1's two-rAF start)

The rule: **the native splash is hidden only onto a canvas that has already drawn, and no static copy of anything may exist under the canvas.**

1. **No `androidWarmup`** on this canvas. (Its Android implementation paints a bitmap of the first picture in `SkiaPictureView.onDraw` and never clears it: `node_modules/@shopify/react-native-skia/android/src/main/java/com/reactnative/skia/SkiaPictureView.java`. On a transparent canvas that bitmap is the v1 "second mark".)
2. **The canvas paints its own `bg`** as its first node (layer 1, §3.4), inside the hole group. So the canvas is opaque everywhere except the hole, and nothing under it can ever show while the intro plays.
3. **The container's `bg`** is only a backstop for the frames before the canvas surface exists (all of them hidden under the native splash). It turns transparent on the exit's first frame, on the UI thread, so the hole shows the app. Order does not matter by one frame: before the switch the hole shows the same `bg`, which looks like a hole that has not opened yet.
4. **F0 (handoff)** = the **4th UI frame after the canvas reports a non-zero size** through its `onSize` shared value, counted with a Reanimated `useFrameCallback` (UI thread, not JS `requestAnimationFrame`). On that frame: `introHandoff()` (`SplashScreen.hide()`) via `scheduleOnRN`, and every animation of §8.1 is scheduled from that same frame.
5. The motion itself waits `launch-hold` (50 ms) after F0, so the native splash is gone before anything moves (unchanged from v1).

If a bare `bg` frame (no mark) is ever seen at the handoff on a device, raise the frame count from 4 to 6. Do not go back to `androidWarmup`.

---

## 5. Typography

None. The name is the wordmark drawing (the kit forbids retyping `tracker`). No text, so font scale does not apply: the logo keeps its dp size at every font scale, like the native splash.

---

## 6. Spacing and colour

**Splash scheme.** The native splash follows the **phone's** theme (DESIGN.md §3.6), so the intro does too: `Appearance.getColorScheme()` read **once** when the intro module first evaluates, before `PreferencesProvider` can call `Appearance.setColorScheme`, frozen for the intro's life. Unchanged from v1.

| Role | Value (splash scheme) | Dark | Light |
|---|---|---|---|
| Background | `bg` | Ink | Paper |
| Letter at rest, ink strokes, wordmark at rest | `text` | Paper | Ink |
| **Guide** (letter while redrawn, dot while waiting) | `mix(bg, text, 0.2)` = token `launch-ghost` | Paper at 20% over Ink | Ink at 20% over Paper |
| Dot at rest and after landing | `now-dot` | Amber | Deep amber |
| Ripple | `now-dot` at alpha 0.55 → 0 | | |

All colours come from `colors[splashScheme]` in `src/theme/tokens.ts`; the guide is mixed at runtime (Skia `interpolateColors` / `mixColors`). No raw hex. The guide is decorative (no contrast duty).

Spacing: the 32 dp narrow-window margin (`space-8`) is the only spacing value. Everything else is the logo's own proportions (§3.3).

**Theme mismatch** (app pinned Light or Dark against the phone). The intro is in the phone's colours (it must match the native splash). At the exit, the hole shows the real app in the app's theme, growing from the dot exactly like the Settings theme reveal grows from the tapped option. The user sees the theme arrive as a circle, not as a full-screen flash. When the themes match, the hole shows the same `bg` and the effect is the logo being cleared by the circle while the Dashboard cards rise inside it.

**System bars:** ThemeRoot owns the status-bar and navigation-bar icon style throughout (the v1 built fallback; keep it). In the mismatch case the icons are in the app's theme on the phone-theme intro for under 1 s.

---

## 7. Responsive behaviour

- Portrait only (locked). Origin and sizes come from the overlay's layout, so any window size works (§3.3 narrow rule; wide windows centre at the same dp size).
- Edge to edge: the overlay covers the status-bar and navigation-bar areas, exactly like the native splash. **Do not** apply safe-area insets: the native icon is centred on the full window.
- Display size (density) changes scale native and JS identically (both in dp).
- Foldables: a fold or unfold during the intro relayouts the overlay. Recompute `O`, the final pose and the hole target from the new layout and jump to them (no animation for the relayout).

---

## 8. Interactions and motion

### 8.1 Animated values

All are Reanimated shared values, **all scheduled on the UI thread at F0** with `withDelay` (times in ms from F0). Springs are DESIGN.md §4.1 tokens via `spring()`; `withTiming` uses the curves named.

| Value | Range | Driven by | Drives |
|---|---|---|---|
| `p` mark move | 0 → 1 | `withDelay(50, withSpring(1, spring('spatialSlow')))` | translateY `lift × p` (lift = −30.20 dp); scale `1 − 0.2 p` (× kN) |
| `g` guide | 0 → 1 | `withDelay(50, withSpring(1, spring('effectsDefault')))` | letter guide colour `mix(text, guide, g)`; dot colour before landing `mix(now-dot, guide, g)` |
| `gs` dot wait | 0 → 1 | `withDelay(50, withSpring(1, spring('spatialDefault')))` | dot scale before landing `1 − 0.4 gs` (1 → 0.6, `launch-ghost-dot`) |
| `bar` crossbar ink | 0 → 1 | `withDelay(110, withSpring(1, spring('spatialDefault')))` | crossbar `end` (clamp ≤ 1) |
| `main` main ink | 0 → 1 | `withDelay(200, withTiming(1, { duration: 320, easing: Easing.bezier(0.4, 0.2, 0.8, 0.65) }))` (`ease-launch`) | main stroke `end`. Stem done at ≈ 384 ms, bowl at ≈ 504, tail at 520 |
| `lc` dot colour | 0 → 1 | `withDelay(520, withSpring(1, spring('effectsFast')))` | dot colour after landing `mix(guide, now-dot, lc)` |
| `ls` dot size | 0 → 1 | `withDelay(520, withSpring(1, spring('spatialFast')))` | dot scale after landing `0.6 + 0.4 ls` |
| `rp` ripple | 0 → 1 | `withDelay(520, withTiming(1, { duration: 380, easing: ease-standard }))` | ring radius `dot radius + 18 × rp` dp; stroke width `4 − 3 rp` dp; colour `now-dot` at alpha `0.55 × (1 − rp)` |
| `w` name colour | 0 → 1 | `withDelay(560, withSpring(1, spring('effectsDefault')))` | wordmark colour `mix(bg, text, w)` |
| `wr` name rise | 0 → 1 | `withDelay(560, withSpring(1, spring('spatialDefault')))` | wordmark translateY `8 × (1 − wr)` dp (`entrance-rise`) |
| `h` hole | 0 → R | at the exit: `withSpring(R, spring('spatialSlow'))` | hole radius, centred on the dot's current centre. `R` = distance from the dot's rest centre to the farthest window corner + `reveal-overscan` (24 dp) |

"Before / after landing": a derived value picks the pre-landing formula while `lc` = 0 and `ls` = 0, and the post-landing one from the first frame they are > 0. The pre-landing springs settle by ≈ 245 ms, long before 520, so the switch is seamless (both read 0.6 and the guide colour at 520).

Dot centre on screen (for the ripple and the hole): `O + (103.46, 19.43) × kN × (1 − 0.2 p) + (0, lift × p)`. At rest: **O + (32.15, −24.16) dp**.

Why two timing curves where the system prefers springs (DESIGN.md §4.2): the main stroke must **arrive at speed** (the flick into the dot); a spring always decelerates to rest. The ripple's fade must end exactly when its growth ends; a spring has no fixed end. Everything else is a spring.

Migrations and the dashboard read run on the JS thread at the same time and cannot stall any of this. Only the exit needs JS (the ready signal).

### 8.2 Timeline

Times are ms from **F0 = the frame the native splash is hidden onto the drawn canvas** (§4.4).

| Phase | Start | Duration | What |
|---|---|---|---|
| H. Handoff hold | 0 | 50 | Static native-identical frame. `SplashScreen.hide()` was called on F0 |
| A. Step back | 50 | ≈ 300 (`p`); guide ≈ 165 | The mark lifts 30.2 dp and shrinks to 0.8, one decelerating move. At the same time the letter fades to the 20% guide and the dot greys and shrinks to 60% |
| B. Redraw | 110 (crossbar), 200 (main) | crossbar ≈ 195; main 320 | Crossbar inks left to right (110–≈300). The pen drops down the stem (200–384, speeding up), turns the bowl (384–504), flicks the tail (504–520) |
| C. Land | **520** | dot ≈ 140; ripple 380 | The dot swells 0.6 → 1 and fills amber; one ripple ring spreads 18 dp and fades (520–900) |
| D0. Name | 560 | ≈ 195 | `tracker` rises 8 dp and fades in from `bg` |
| D1. Hold | ≈ 760 | ≥ 140 | Complete stacked lockup, still (ripple finishing). It is read here |
| E. Exit | **E = max(900, app ready)** | ≈ 240 to clear | The hole opens from the dot's centre (`spring-spatial-slow`) and passes the farthest corner at ≈ E + 240 ms; the overlay unmounts on that frame. Container `pointerEvents` none and container bg transparent from E. `onSplashHidden` fires at E → the Dashboard entrance (DESIGN.md §4.5) plays inside the growing hole |

Budget (data ready before 900 ms, the usual case): Dashboard **interactive at 900 ms**, overlay gone ≈ **1140 ms**, last Dashboard card at rest ≈ 900 + 395 = **1295 ms**. Within the 1.2–1.4 s target.

### 8.3 Frame-by-frame table (60 Hz; values from the spring step responses and curves)

Window 412 × 915 dp (`R` = 538.6 + 24 = 562.6). `lift` and `x` in dp; `bar`, `main` = ink trims; "dot" = dot scale / dot colour progress toward amber after landing (before landing the colour is greying); `ring` = ripple progress / alpha; `name` = colour / rise dp; `h` = hole radius dp. "–" = not drawn.

| t (ms) | Phase | p | lift | scale | guide g | dot | bar | main | ring | name | h |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | H (F0) | 0 | 0 | 1.000 | 0 | 1.00 amber | – | – | – | – | 0 |
| 33 | H | 0 | 0 | 1.000 | 0 | 1.00 amber | – | – | – | – | 0 |
| 50 | A starts | 0 | 0 | 1.000 | 0 | 1.00 amber | – | – | – | – | 0 |
| 67 | A | .036 | −1.1 | .993 | .15 | .97 | – | – | – | – | 0 |
| 100 | A | .224 | −6.8 | .955 | .60 | .84 | – | – | – | – | 0 |
| 117 | A + B | .340 | −10.3 | .932 | .75 | .77 | .02 | – | – | – | 0 |
| 150 | A + B | .549 | −16.6 | .890 | .91 | .68 grey | .30 | – | – | – | 0 |
| 200 | A + B | .778 | −23.5 | .844 | .99 | .62 grey | .73 | 0 | – | – | 0 |
| 233 | A + B | .872 | −26.3 | .826 | 1 | .61 grey | .88 | .06 | – | – | 0 |
| 300 | B | .966 | −29.2 | .807 | 1 | .60 grey | .99 | .20 | – | – | 0 |
| 367 | B (stem) | .995 | −30.1 | .801 | 1 | .60 grey | 1 | .39 | – | – | 0 |
| 400 | B (bowl) | .999 | −30.2 | .800 | 1 | .60 grey | 1 | .50 | – | – | 0 |
| 467 | B (bowl) | 1 | −30.2 | .800 | 1 | .60 grey | 1 | .75 | – | – | 0 |
| 500 | B (bowl) | 1 | −30.2 | .800 | 1 | .60 grey | 1 | .90 | – | – | 0 |
| 520 | B ends: tail at the dot | 1 | −30.2 | .800 | 1 | .60 grey | 1 | 1 | – | – | 0 |
| 533 | C | 1 | −30.2 | .800 | 1 | .64 / .19 | 1 | 1 | .01 / .54 | – | 0 |
| 550 | C | 1 | −30.2 | .800 | 1 | .73 / .55 | 1 | 1 | .09 / .50 | – | 0 |
| 567 | C + D0 | 1 | −30.2 | .800 | 1 | .82 / .78 | 1 | 1 | .25 / .41 | .03 / 7.9 | 0 |
| 600 | C + D0 | 1 | −30.2 | .800 | 1 | .94 / .96 | 1 | 1 | .53 / .26 | .48 / 5.6 | 0 |
| 633 | C + D0 | 1 | −30.2 | .800 | 1 | .98 / .99 | 1 | 1 | .68 / .17 | .79 / 3.1 | 0 |
| 667 | C + D0 | 1 | −30.2 | .800 | 1 | 1 / 1 | 1 | 1 | .79 / .12 | .93 / 1.4 | 0 |
| 750 | D0 → D1 | 1 | −30.2 | .800 | 1 | 1 / 1 | 1 | 1 | .93 / .04 | 1 / 0.1 | 0 |
| 850 | D1 | 1 | −30.2 | .800 | 1 | 1 / 1 | 1 | 1 | .99 / .00 | 1 / 0 | 0 |
| 900 | **E**: exit starts, `onSplashHidden`, Dashboard interactive | | | | | | | | – | | 0 |
| 917 | E | | | | | | | | | | 20 |
| 950 | E (card 2 starts) | | | | | | | | | | 126 |
| 1000 | E | | | | | | | | | | 309 |
| 1067 | E | | | | | | | | | | 468 |
| 1100 | E | | | | | | | | | | 510 |
| 1140 | hole passes the farthest corner → overlay unmounts | | | | | | | | | | ≥ 538.6 |
| 1295 | | | | | | | | | | | last of six Dashboard cards at rest |

The ζ 0.9 overshoot of `p` (0.15%) moves the mark 0.05 dp at most: invisible, no clamping. Trims are clamped to ≤ 1.

### 8.4 Data ready before or after the intro (unchanged from v1, new numbers)

| Case | Behaviour |
|---|---|
| Ready before 900 ms (normal: migrations + read are typically < 100 ms) | Exit at exactly 900 |
| Ready after 900 ms | The lockup holds, completely still (no loop, no spinner, no pulse), until ready, then exits |
| Read slow (500 ms cap after migrations) | The cap marks app ready, so the intro exits and the Dashboard entrance plays on skeletons (DESIGN.md §4.5) |
| Migrations slow (no cap today) | The lockup holds until migrations finish. Same as today's native splash |
| Read fails | App ready fires on error too; the intro exits onto the Dashboard error state |

### 8.5 Interactions

| Input | Behaviour |
|---|---|
| **Tap anywhere** before E, app ready | **Skip:** the exit starts on that frame from wherever the motion is. The hole opens from the dot's **current** centre; whatever is half drawn is simply cut away by it. Nothing jumps to its end pose first. The tap is consumed |
| Tap, app **not** ready | Ignored. The intro continues; the exit starts at ready |
| Tap during the exit | Passes through to the Dashboard (`pointerEvents` none from E) |
| System Back | Not intercepted (Android backgrounds the app; next row) |
| App leaves the foreground mid-intro | Every value jumps to its end (`p`, `g`, `gs`, `bar`, `main`, `lc`, `ls`, `w`, `wr` = 1; `rp` = 1 so no ring); the overlay stays. On return: if ready, run the exit normally; otherwise hold until ready |
| Theme or font-scale change mid-intro | Ignored by the intro (scheme frozen, no text). The app beneath updates as usual and the hole shows it |

No press feedback, no ripple from the tap: the overlay is not a control.

### 8.6 Motion table

| Element | Trigger | Property | Duration / spring | Easing | Delay (from F0) | Reduced motion |
|---|---|---|---|---|---|---|
| Mark | F0 | translateY 0 → −30.20 dp, scale 1 → 0.8 | `spring-spatial-slow` (≈ 300 ms) | spring ζ 0.9 | 50 | Intro does not play (§8.7) |
| Letter guide | F0 | colour `text` → guide | `spring-effects-default` (≈ 165 ms) | spring ζ 1 | 50 | Does not play |
| Dot (waiting) | F0 | colour `now-dot` → guide; scale 1 → 0.6 | `spring-effects-default`; `spring-spatial-default` | spring | 50 | Does not play |
| Crossbar ink | F0 | path `end` 0 → 1 | `spring-spatial-default` (≈ 195 ms) | spring ζ 0.9 | 110 | Does not play |
| Main stroke ink | F0 | path `end` 0 → 1 | 320 ms | `ease-launch` cubic-bezier(0.4, 0.2, 0.8, 0.65) | 200 | Does not play |
| Dot (land) | F0 | scale 0.6 → 1; colour guide → `now-dot` | `spring-spatial-fast` (≈ 140 ms); `spring-effects-fast` (≈ 105 ms) | spring, no overshoot | 520 | Does not play |
| Ripple | F0 | radius +0 → +18 dp, width 4 → 1 dp, alpha 0.55 → 0 | 380 ms | `ease-standard` | 520 | Does not play |
| Wordmark | F0 | colour `bg` → `text`; translateY 8 → 0 dp | `spring-effects-default`; `spring-spatial-default` | spring | 560 | Does not play |
| Hole (exit) | E = max(900, ready) or skip | radius 0 → R | `spring-spatial-slow`; overlay removed when radius ≥ farthest corner (≈ 240 ms) | spring ζ 0.9 | 0 | Does not play |
| Dashboard cards | E (`onSplashHidden`) | DESIGN.md §4.5 entrance | unchanged | unchanged | `stagger-entrance` | unchanged (off) |

### 8.7 Reduced motion (unchanged from v1)

When Android "Remove animations" is on (Reanimated `useReducedMotion()`, read synchronously at the intro's first render), **the intro does not render at all**. The launch is exactly today's: the native splash stays until app ready, hides on the app's first frame, and the Dashboard entrance is off (DESIGN.md §4.8). Nothing in the intro carries information, so "fewer animations" means none.

---

## 9. States

| State | Behaviour |
|---|---|
| Normal cold start | §8.2 |
| Reduced motion | No intro (§8.7) |
| Resume from background (hot start) | No intro: the root layout does not remount; module-level "played" flag in the JS context |
| Activity recreated with the JS context alive (warm start) | No intro (flag already set). ASSUMPTION, §13 |
| Intro fails (Skia throws, or no non-zero canvas size within 500 ms of mounting) | Unmount silently; fall back to today's path (app ready → native hide + listeners). Never leave the native splash or a blank overlay stuck. The native splash is still up in this case (F0 never happened), so the fallback is invisible |
| Slow data | §8.4 |
| Empty / first run | Same intro. Nothing in it depends on data |
| Error | §8.4 "Read fails" |

---

## 10. Accessibility

- **TalkBack:** the overlay is hidden from accessibility (`importantForAccessibility="no-hide-descendants"`, `accessibilityElementsHidden`). **Nothing is announced.** Focus lands on the Dashboard; the app's name is spoken from the top app bar's lockup label. Under TalkBack a single tap explores, so the intro is not skipped by touch; it ends on its own at 900 ms.
- **Reduced motion:** §8.7.
- **Contrast:** the resting logo colours on `bg` are the kit's and the native splash's (`text` on `bg` 17.3:1 in both themes). The light dot (deep amber on Paper, about 2.9:1) is a logotype part, which WCAG exempts. The guide colour (20%) and the ripple are decorative motion states with no contrast duty.
- **Touch targets:** not applicable (the whole window is the skip area).
- **Flashing:** none. The amber fill covers a 14 dp dot. The exit is one circular wipe, not a flash; in the theme-mismatch case the luminance change sweeps across the screen over ≈ 240 ms instead of switching at once, which is gentler than v1's full-screen crossfade.
- **Time limits:** the user never has to act; nothing times out.

---

## 11. UX copy

None on screen. No accessibility label (hidden from accessibility). No tagline.

---

## 12. Flow

```
App icon tap (cold start)
  → Android native splash (static mark; phone theme)          [system, while the JS bundle loads]
  → canvas has drawn (4 UI frames after onSize) → F0: native splash hidden onto the identical intro frame
  → 50 ms: mark lifts + greys to a guide; 110–520 ms: the pen redraws the t
  → 520 ms: today's dot lands (amber, one ripple); 560 ms: "tracker" rises in
  → E = max(900 ms, app ready) or tap: the app opens out of the dot (circle), Dashboard entrance inside it
  → Dashboard (interactive from E; overlay gone ≈ E + 240)
```

Entry: cold start only. Exit: always to the Dashboard. No back path into the intro.

---

## 13. Assumptions and open decisions

- ASSUMPTION: 4 UI frames after the canvas reports a non-zero size, the TextureView surface exists and the canvas has drawn. Not provable from JS; Check by hand item 1. If a bare-background frame is seen, raise to 6 frames.
- ASSUMPTION: `Appearance.getColorScheme()` read when the intro module first evaluates returns the phone's scheme (unchanged from v1).
- ASSUMPTION: the native splash view is gone within 50 ms of `SplashScreen.hide()` (unchanged from v1). If the first motion frames jump, lengthen `launch-hold` in 16 ms steps.
- ASSUMPTION: a warm start (Activity recreated, JS context alive) does not replay the intro (unchanged from v1).
- ASSUMPTION: Skia `Group` `clip` + `invertClip` with a circle path animates per frame from a derived value without re-recording the scene (the theme reveal already does an equivalent hole). If it does not, draw the background and contents into a layer and punch the hole with a `dstOut` circle instead. Either way the visual is the same.
- Decided here (not the implementer's call): stacked lockup end pose, mark scale 0.8; the guide-and-redraw concept; colour mixing instead of opacity; one ripple; hole exit from the dot; no trimming of the wordmark; reduced motion = no intro; tap skips only when ready.
- Flag (outside this feature, not checked): the theme-reveal cover canvas also uses `androidWarmup`. Its snapshot is opaque so no stale copy has been seen there, but the same leftover bitmap could in principle show through its growing hole. Worth one look when someone next touches `themeReveal.tsx`.
- Open for the user: whether 900 ms feels right on the phone (the still lockup is ≈ 140 ms plus the ripple's tail). Moving the exit to 960 ms keeps the Dashboard at rest by ≈ 1355 ms.

---

## 14. Test seams (pure logic only)

No component, screen or root-layout test (CLAUDE.md). Pure modules, tested directly:

1. **`launchPlan({ reducedMotion })`** (`src/lib/launch.ts`): `{ play: false }` when reduced; else `{ play: true, hold: 50, barAt: 110, strokeAt: 200, strokeMs: 320, landAt: 520, rippleMs: 380, wordAt: 560, exitNotBefore: 900 }` from `motion` tokens. Tests: reduced → no play; `landAt === strokeAt + strokeMs`; strictly increasing `hold < barAt < strokeAt < landAt < wordAt < exitNotBefore`.
2. **`exitAt(readyAt)`**: `null` while not ready; else `max(900, readyAt)`. Tests: ready 40 → 900; ready 1200 → 1200; null → null.
3. **`tapAction({ ready, exiting })`**: unchanged; four combinations.
4. **`launchGeometry(W, H)`**: returns `{ origin, kN, m, lift, wordY, kWord, dotRest, holeTarget }`. Tests: 412 × 915 → origin (206, 456.09), m 0.8, lift −30.20, wordY 43.62, kWord 0.233018, dotRest (238.15, 431.93), holeTarget 562.6 (± 0.1); 360 × 800 → dotRest (212.15, 374.43), holeTarget 499.5; W 240 → `f = 176 / 205.37`, m = 0.8 f, lift = −30.20 f, wordmark ink width = W − 64.
5. **`dotCenter(geo, p)`**: the dot's centre for mark progress `p` (used by the ripple and the hole; a worklet in the component, the same formula as a pure function here). Tests: `p = 0` → O + (40.18, 7.55); `p = 1` → `dotRest`.
6. **Logo centreline data** (`src/lib/logoGeometry.ts`): existing v1 tests stay, plus `MAIN_STROKE`: continuous (stem end = arc start and arc end = tail start, ± 0.01), segment lengths 134.81 / 144.39 / 29.42 (± 0.05), trim fractions 0.4368 and 0.9047 (± 0.0005).
7. **`splash.ts`**: unchanged tests (intro playing: app ready does not fire `onSplashHidden`; the exit fires it once; no intro: app ready fires it as today; a second exit is a no-op).

---

## 15. Check by hand (phone, hot reload; cold start = swipe the app away, then open)

1. **Handoff, dark phone, dark app:** the swap from native splash to intro is invisible (no jump, flash, size change, and no frame without the mark). **There is only ever one mark on screen**, never a large still copy behind the moving one.
2. The step back: the mark lifts and shrinks smoothly while it greys; the dot greys and shrinks with it.
3. The redraw: crossbar left to right, then the stem drops, turns and flicks up. A half-drawn t always reads as a t (the guide is visible under it).
4. The landing: the dot fills amber the moment the tail arrives; one ripple, no bounce; then `tracker` rises in below, centred under the mark.
5. Final lockup matches `design/logo/final/tracker-stacked-on-dark.svg` in proportion (dot gap, symbol-to-name gap).
6. The exit: a circle opens from the dot and the Dashboard cards rise inside it; no flash, no leftover frame after the circle passes the corners.
7. Light phone, light app: same, with Ink letters, a deep-amber dot and a light grey guide.
8. **Phone light, app pinned Dark (and the reverse):** the intro is in the phone's colours, and the app's theme arrives as the growing circle, not as a jump. Status-bar icons are readable once the app shows.
9. Tap at about 400 ms (mid-redraw): the circle opens at once from the dot and the Dashboard arrives. A tap during the circle reaches the Dashboard.
10. Android "Remove animations" on: no intro, today's launch.
11. Press Home during the intro, then return: no replay and no half-finished state.
12. Resume from background: no intro.
13. TalkBack on: nothing announced, focus lands on the Dashboard.
14. Total feel: the Dashboard is usable about 0.9 s after the intro appears and fully settled by about 1.3 s.
