# Tracker design direction

The app is the logo, opened up. The mark is one monoline, round-capped stroke: a lowercase **t** whose stem drops, whose tail rises into a trend line, and which ends on a separate dot that means "today's entry". Every screen reuses that stroke, that curve and that dot. Nothing is borrowed from fitness templates.

Mode: **Operate.** The user opens the app every morning to log one number and see which way they are trending. Standard Material 3 structure (navigation bar, bottom sheet, dialogs, snackbars), native controls, high scanability. The brand lives in the details below, not in decoration.

Physical scene: one person, at home, early morning beside the scale, often in low light, then again in the evening for steps. That is why dark is the reference theme. Light mode is a full, separately checked scheme for daytime use. The app follows the system setting by default, and the user can pin Light or Dark in Settings (Phase 2).

## How each major choice comes from the logo

| Logo trait | UI decision | Where |
|---|---|---|
| **The dot is today's entry**, set apart from the tail by a small gap | Every chart ends on an amber **now-dot**. The trend line stops 4 dp short of it, the same gap-to-dot ratio as the logo (0.4). One entry = only the dot, no line, which is the logo's dot alone. The empty chart shows a baseline waiting for its first dot. | DESIGN.md §6.2, dashboard states |
| **One monoline stroke, round caps, round joins** | All lines are round-capped: the 3 dp trend line, 1.5 dp dashed goal line (pill-shaped dashes), 2 dp Feather icons, the input underline, and the 8 dp steps progress bar. Steps bars are vertical round-capped strokes, like the t's stem. | DESIGN.md §3.3, §3.5, §6.2 |
| **Soft curves, no harsh corners** | Trend lines use a monotone cubic curve: smooth like the logo's bowl, but never overshooting the real data. Every control that behaves like a stroke (buttons, chips, range tabs, nav indicator, progress) is fully rounded, its ends being round caps. Containers use one 20 dp card radius. No square corners anywhere. | DESIGN.md §3.2, §6.1 |
| **Two colours at most: letter + dot** | Each screen is neutral (Ink/Paper surfaces) plus one amber point of attention: the primary button, or the now-dot, or the selected tab. Amber means "act here / you are here", never decoration. Mint is reserved for data, green for goal reached. | DESIGN.md §1.4 |
| **Stem drops, tail climbs** | Weight and waist read toward the goal direction: a drop on a "lose" goal shows in Signal green. Moving away is never red. It is shown calmly in neutral text with the signed number and words. | Dashboard §8, DESIGN.md §1.4 |
| **Wordmark and symbol read as one system** | The UI face is Manrope: geometric, open, round-shouldered, with tabular figures so numbers do not jitter. The logo is never retyped: the top app bar uses the horizontal lockup and Settings ends on the stacked lockup. | DESIGN.md §2, §3.6 |
| **Calm, precise, very smooth** | Material 3 Expressive motion on its standard (no-bounce) springs, everything at rest within ~300 ms. Controls answer a press by morphing squarer, the way the logo's round stroke meets a corner. One authored moment per save: the sheet sinks away, the log card changes, and only the digits that changed roll to their new value. Later, on the chart, the line extends and the now-dot is placed, with no overshoot. (Revised 2026-12-01 for Phase 1: the earlier ≈8% "landing" settle was dropped by the user.) | DESIGN.md §4, dashboard Phase 1 slice |

## Steps chart colour (the one open colour role)

Steps bars use **mint at reduced strength** (`data-quiet`) on days below target and **Signal green** (`positive`) on days at or above target. The 7-day average line is full mint, like every other trend line, drawn on a thin surface-coloured casing so it stays readable over green bars. Amber is kept out of the chart except for the now-dot. Reasons:
- Mint already means "measured data". Steps are data, so they take mint, and the three charts read as one family.
- Green on goal days is exactly its brand role (goal hit). The dashed target line carries the same fact by position, so colour is never the only signal.
- An amber chart would make the whole chart look tappable ("action") and would bury the now-dot. Amber keeps one meaning per screen.

## What was rejected

- The data-driven palette and type suggestions (blue primary, glassmorphism, Lora/Raleway) from the design database. Blue is explicitly banned, glass fights "calm and precise", and a serif fights the monoline mark.
- Material You dynamic colour. The palette is the brand.
- A FAB. It would add a second amber primary on the Dashboard next to the log card. Logging lives in the cards and in a `+` app bar action.
- Red for "moving away from goal". Weight fluctuates daily, and red would turn a calm trend app into a judgement.
- Chart draw-on animations and count-up numbers. The app is opened every day to read data. Motion there only slows reading. (Phase 1 allows one exception the user chose: a ≤ 300 ms fade-and-rise of the cards on cold start only, which never delays the first readable number.)

## Direction contract

THESIS: A daily log whose every surface is drawn with the logo's single round-capped stroke and ends on its dot. It refuses the fitness-dashboard default of coloured stat tiles, rings and gradients.

OWN-WORLD: Ink and Paper neutrals. One amber point per screen (the action or the now-dot). Mint for data, green only for goal reached. Round-capped monoline strokes for lines, bars, icons, underlines and progress. Fully rounded controls, 20 dp cards, Manrope with tabular figures.

STORY: The user logs today's weight in two taps. The trend line extends and the dot lands on today. At a glance they see whether the 7-day average moves toward the goal, then steps against target and waist when due.

FIRST VIEWPORT: Top app bar with the horizontal lockup and `+`. The log-weight card (amber Log button) or today's value. Below it the weight card: 7-day average in `headline`, two stats, range tabs, and the start of the trend chart ending on the amber now-dot.

FORM: Brand-pinned Material 3 Operate app. seed: none (pinned): "The owner wants the app's design to grow out of the logo, not be a generic fitness template."

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
