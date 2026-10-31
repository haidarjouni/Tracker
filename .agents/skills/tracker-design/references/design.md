# Tracker design system

## Purpose and scope

Adapted from the user-supplied **WattVision** design document. Retain its calm, technical character: charcoal backgrounds, cyan data and actions, restrained red/green states, rounded cards, Inter typography, and monospaced measurements. Tracker is a personal offline fitness app; examples use body measurements, routines, workouts, completed sets, and personal records.

This reference is self-contained; the original Downloads file is not needed. It defines future UI work. Updating this skill does not change existing screens, theme tokens, dependencies, or fonts.

Contents: [palette](#palette), [typography](#typography), [spacing and layout](#spacing-and-layout), [component guidance](#component-guidance), [implementation and migration](#implementation-and-migration), [verification](#verification).

## Palette

Use these semantic colors as the target contract. Additional surfaces and control outlines fill gaps in the source while preserving its palette.

| Token / class suffix                             | Value     | Role                                                |
| ------------------------------------------------ | --------- | --------------------------------------------------- |
| `background`, `surface`                          | `#121212` | App background                                      |
| `surface-raised`                                 | `#1E1E1E` | Cards                                               |
| `surface-sunken`                                 | `#121212` | Inputs within cards                                 |
| `surface-overlay`                                | `#252525` | Sheets, menus, pressed rows                         |
| `accent`                                         | `#00E5FF` | Primary actions, selected states, main chart series |
| `success`                                        | `#32D74B` | Successful save or completed workout                |
| `error`                                          | `#FF453A` | Invalid input, failures, destructive actions        |
| `foreground`, `content-primary`                  | `#FFFFFF` | Main text                                           |
| `muted`, `content-secondary`, `content-tertiary` | `#98989D` | Labels, supporting text, metadata                   |
| `border-default`                                 | `#2C2C2E` | Decorative card borders, dividers, chart grid       |
| `border-control`                                 | `#707075` | Essential control outlines                          |
| `alert-surface`                                  | `#3A1C1C` | Error panel background                              |
| `chart-area`                                     | `#30D158` | Optional secondary area-chart tint                  |

Cyan is the dominant accent. Use green and red only for meaningful states with a text label or icon; do not label an increase in body weight or a decrease in waist size as good or bad without feature context. Keep backgrounds dark and neutral. Use icons that identify Tracker actions, such as a dumbbell, ruler, or history symbol, with visible labels where meaning is unclear.

### Contrast and state

- Require at least 4.5:1 for ordinary enabled text. Secondary text meets this on the opaque neutral surfaces above, including overlays (approximately 5.34:1).
- Cyan-filled actions and selected chips use `#121212` labels and icons, not white. Dark labels on cyan provide approximately 12.18:1 contrast. Use dark labels on filled red or green controls too.
- The source's `#2C2C2E` border is decorative. It must not be the only way to locate an input, selection control, or focus state. Essential boundaries use `border-control`, which exceeds 3:1 against the listed neutral surfaces; focus uses a visible cyan outline.
- Source red text on `alert-surface` narrowly clears 4.5:1 (approximately 4.52:1). Prefer white explanatory text with a red label, icon, or edge. Recheck any opacity or tint rather than assuming the opaque ratios still apply.
- Disabled controls expose their disabled state and remain identifiable. Avoid blanket opacity reductions that make necessary labels unreadable. Selection, success, and errors must remain understandable without color.

## Typography

Use **Inter** for headings, body, labels, and editable fields. Use **JetBrains Mono** as the default numeric family for prominent measurements, timers, and aligned history values. Fira Code was an alternative in the source; use it only if a future task explicitly chooses it.

Sizes below are CSS px for web and logical layout units for native, with system text scaling enabled. Use minimum heights and allow wrapping instead of clipping enlarged text.

| Role                             | Family / weight                    | Size  | Line height |
| -------------------------------- | ---------------------------------- | ----- | ----------- |
| Screen heading                   | Inter 600                          | 24    | 30          |
| Section heading                  | Inter 600                          | 20    | 26          |
| Prominent measurement            | JetBrains Mono 700                 | 24–28 | 32–36       |
| Body and action label            | Inter 400 / 600                    | 14–16 | 20–24       |
| Editable input                   | Inter 400                          | 16    | 24          |
| Supporting label / history value | Inter 400–500 / JetBrains Mono 400 | 14    | 20          |
| Brief metadata                   | Inter 400–500                      | 12    | 16          |

Default to 14 for compact body copy and 16 for longer reading or primary actions. Reserve 12 for brief metadata, not instructions or editable text. Keep units visible: `78.4 kg`, `84 cm`, `3 × 10 reps`, or `42:15`. A measurement can use a smaller adjacent unit if both remain readable and announced together.

The desktop source uses 32px KPIs. Tracker's phone default is 24–28; avoid large hero numbers and oversized headers. Use typography and alignment to clarify information, with one prominent value per card when useful.

## Spacing and layout

Use a compact rhythm of 4, 8, 12, 16, 24, and 32 logical units. Default card padding is **12–16**, related-element gaps **8–12**, and screen horizontal padding **16**. Use 20–24 between distinct sections when needed; large empty bands are not a default.

Cards retain the source's **16** corner radius with a subtle 1-unit decorative border. Use **12** for controls and **9999** for compact pill chips; actions can use a 12-unit radius. Keep effects minimal: flat surfaces, clear outlines, and no decorative halos or animated data-card effects.

The source's 12-column desktop dashboard becomes:

- A single-column scrollable phone screen with a short title, the main measurement or action, and relevant history.
- One or two measurement cards per row only when labels, units, and scaled text fit comfortably; stack them on narrow phones.
- A full-width trend chart with supporting feedback inline below it. Do not reserve a narrow side panel for alerts.
- Additional columns on tablets or web only when they improve reading order. Do not require horizontal scrolling to read ordinary forms or history.

Keep content flexible across safe areas and keyboard changes. Use at least **44 × 44** logical units for every interactive target, including icons and small visual chips. Compact refers to information density, not smaller touch areas. Use minimum heights, generous enough internal padding, and wrapping so controls can grow with system font scaling.

## Component guidance

### Measurement and workout cards

Use a raised charcoal surface, 16 radius, 12–16 padding, and a decorative border. Show a short label, the value with unit, and only useful supporting context such as the date. A workout card can show routine name, duration, and completed sets without forcing every value into a tiny cell.

Keep the primary measurement cyan where emphasis helps; routine content stays white or secondary gray. A personal record may receive a concise label or icon rather than an elaborate celebration.

### Actions and selection

- Primary: cyan fill, dark Inter 600 label, 12 radius, minimum 44 height, and about 12–16 horizontal / 10 vertical padding.
- Secondary: neutral surface, white label, and a visible control outline. Use cyan for selected or focused state.
- Destructive: a clearly labeled red action for deletion; filled variants use dark text. Use error feedback for validation without making an ordinary save action destructive.
- Filters: compact pills with a minimum 44 target. Selected pills can use cyan fill and dark text; expose selected state.
- Pressed feedback: a subtle neutral surface change or tested color adjustment. Keep focus visible and do not depend on web hover for mobile operation.

Favor labels such as "Save", "Add measurement", and "Start workout". One clear primary action per task is usually enough.

### Forms

Use persistent labels, 16-unit editable text, 12 radius, minimum 44 height, and `border-control` for the resting input boundary. Use cyan on focus and red plus a concise explanation for invalid values. Keep units next to the field, avoid placeholders as the only label, and provide an appropriate keyboard without changing validation rules.

Helpers appear only when they resolve ambiguity. Keep values, validation, and the main action visible or reachable with the keyboard open. Preserve existing behavior for dates, decimals, draft edits, and saving.

### History and lists

Translate desktop tables to compact rows: date or workout at the leading edge, measurement and unit aligned at the trailing edge, and optional secondary context below. Use monospaced values, 8–12 vertical spacing, and subtle dividers. Interactive rows retain a minimum 44 height and can grow for large text.

Stack secondary details when a row gets crowded. Essential actions stay discoverable without hover. Use the existing list infrastructure appropriate to data size and avoid rendering long histories all at once.

### Charts and feedback

Use cyan for the main series, thin `#2C2C2E` grid lines, muted axis labels, and explicit units. An optional green area tint follows the source; use it only if it clarifies the data. Plot actual Tracker values faithfully without smoothing away meaningful changes. Keep labels legible, avoid thick borders, and pair the chart with a readable latest value or summary.

Errors may use the source's dark-red panel and 4-unit red leading edge with white explanation text. Use a short message and a clear recovery action such as "Try again". Empty and loading states should be brief and useful. Essential feedback belongs inline or in an accessible existing sheet, not in hover-only tooltips.

## Implementation and migration

### Installed state at this update

The working tree uses Expo **58** (`~58.0.21`), NativeWind **4.2.7**, and Tailwind CSS **3.4.17**. Reinspect these files before implementation; this snapshot can change.

- `src/theme/tokens.json` currently contains the purple theme: background `#1E1B4B`, raised `#2E2A6E`, sunken `#141136`, overlay `#3D3890`, purple `nebula: #A78BFA`, yellow `star: #FDE047`, success `#4ADE80`, and error `#F87171`. Its content colors are `#F5F3FF`, `#DDD6FE`, and `#C4B5FD`, with border `#8B82C3`.
- `tailwind.config.js` imports those colors. Its font aliases use Fredoka 600/700 for headings, DM Sans 400/500/600 for body, and Space Mono 400 for numbers. Its `h1` size is 36. These are migration inputs, not the target design.
- `package.json` includes `@expo-google-fonts/fredoka`, `@expo-google-fonts/dm-sans`, and `@expo-google-fonts/space-mono`. `src/app/_layout.tsx` loads those families. Inter and JetBrains Mono are not yet installed or registered.
- The root navigation theme uses `colors.nebula`; `src/app/(tabs)/_layout.tsx` uses `colors.star` for the active tab and DM Sans for tab labels. Shared `ActionButton`, `AppStartup`, and body feature UI also consume existing tokens or font classes.

### Future UI migration

When a UI task authorizes applying this contract, update the relevant shared foundations and consumers together:

1. Put target colors in `src/theme/tokens.json`; preserve compatible semantic aliases such as `foreground` and `muted`. Replace direct uses of old accent keys with `accent` in the affected UI, navigation, and startup surfaces. Do not leave undefined token references; remove old keys only after checking their consumers.
2. Bundle licensed Inter 400/500/600 and JetBrains Mono 400/700 fonts for offline use using the installed Expo version's supported workflow. Follow `AGENTS.md` for versioned docs and SDK-compatible package installation. Update the root loader, Tailwind aliases, and any direct family names together, including error/fallback startup paths. Verify actual Android and iOS family names and weight support; a font utility alone does not load a font.
3. Remap existing `heading-bold` and `heading-semibold` aliases to Inter 600 if retained, body aliases to the appropriate Inter weights, and `mono` to JetBrains Mono 400; add a dedicated numeric bold alias for measurements. Reduce the heading scale and add 24–28 measurement styles. Avoid relying on synthesized custom-font weights.
4. Keep the NativeWind 4 preset, Tailwind 3 setup, and existing CSS directives. Use complete class alternatives. Put text colors and families on text components rather than assuming wrapper inheritance.
5. Express exact design sizes in px-valued theme extensions or static arbitrary utilities such as `p-[12px]` and `gap-[8px]`. Existing `sp-3` is 16, not 12; the current named scale has no 12-unit step. NativeWind's installed default `inlineRem` is 14, so ordinary Tailwind spacing keys must not be described as exact native px values. Do not change global rem sizing for an isolated screen.
6. Check affected consumers before removing old font dependencies or aliases. This skill update itself performs none of that migration.

## Verification

For future UI work, verify a narrow phone layout, system font scaling, at least 44-by-44 targets, actual text/control contrast, pressed and focus states, accessible names and states, and keyboard visibility. Check relevant loading, empty, error, and save states. Preserve existing fitness data semantics and respect reduced motion. Test Android first and iOS where available.

Run project lint and typecheck. Report unavailable runtime checks clearly. A documentation-only update needs skill/frontmatter validation, working reference links, Markdown/YAML formatting, and confirmation that the target guidance is consistent throughout.
