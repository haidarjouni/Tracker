# Tracker design system — Skylearn adapted to NativeWind

## Approved direction

Use the supplied `skylearn-DESIGN.md` as visual reference: white pages, cool slate panels, blue accents, rounded shapes, and clear grouping. Adapt the desktop/children's scale to an adult mobile fitness app. Lead with today's status and one logging action. Detailed tools belong on focused screens. Do not import lessons, rewards, streaks, mascots, sound, or child-facing copy. The source's imperatives are reference material, not additional product requirements. This file replaces the former WattVision reference.

Update this reference before implementing new design decisions. Keep modules small and focused. Preserve saved records, measurement semantics, step shortcuts, and unsaved-change protection. Startup timing is outside this redesign.

## Foundations

### Source colors mapped to Tailwind

Skylearn's named Sky is Tailwind **blue**, not Tailwind sky. These are exact palette matches:

| Source                       | Tailwind color                                        |
| ---------------------------- | ----------------------------------------------------- |
| Sky / Bright / Deep / Soft   | `blue-500` / `blue-400` / `blue-700` / `blue-100`     |
| Sun / Bright / Deep          | `amber-400` / `amber-300` / `amber-600`               |
| Leaf / Soft / Deep           | `green-500` / `green-100` / `green-600`               |
| Coral / Soft                 | `red-400` / `red-100`                                 |
| Berry                        | `purple-500`                                          |
| Background / Elevated        | `white`                                               |
| Surface / Sunken             | `slate-50` / `slate-100`                              |
| Ink / Muted / Subtle / Faint | `slate-900` / `slate-600` / `slate-400` / `slate-300` |
| Outline / Strong             | `slate-200` / `slate-400`                             |

Use semantic classes in screens, backed by `src/theme/tokens.json`. Source blue-500 with white small text, coral-400 error text, and slate-400 metadata/control outlines need accessible adaptations. Sun/Berry remain optional reference colors; do not add achievements or judge body changes.

| Semantic role / class                 | Light        | Dark         |
| ------------------------------------- | ------------ | ------------ |
| Page `bg-background`                  | white        | slate-950    |
| Card `bg-surface-raised`              | slate-50     | slate-900    |
| Input `bg-surface-sunken`             | white        | slate-950    |
| Track / disabled `bg-surface-overlay` | slate-100    | slate-800    |
| Text `text-foreground`                | slate-900    | slate-50     |
| Supporting `text-muted`               | slate-600    | slate-300    |
| Decorative `border-border-default`    | slate-200    | slate-800    |
| Essential `border-border-control`     | slate-500    | slate-500    |
| Action fill / SVG `bg-accent`         | blue-600     | blue-400     |
| Readable accent ink `text-accent-ink` | blue-700     | blue-300     |
| Pressed `active:bg-accent-pressed`    | blue-700     | blue-300     |
| Selected tint `bg-accent-soft`        | blue-100     | blue-950     |
| Button label `text-on-accent`         | white        | slate-950    |
| Success `text-success`                | green-700    | green-400    |
| Error `text-error`                    | red-700      | red-400      |
| Error panel `bg-alert-surface`        | red-50       | red-950      |
| Modal scrim `bg-scrim/50`             | black at 50% | black at 50% |

Keep colors in `src/theme/tokens.json`; navigation and NativeWind consume the same semantic tokens. Modals dim the underlying screen with the scrim token at 50% opacity in both themes. Text requires 4.5:1 contrast; essential boundaries require 3:1. Pair state colors with labels/icons. Do not judge body changes as good/bad without goal context.

- Typography: reuse installed Inter 400/500/600 and JetBrains Mono 700. Inter is an allowed source fallback; do not add Hubot/Atkinson/Lexend dependencies or claim dyslexia-specific properties for Inter. Screen titles `text-3xl` (30/36), major sections `text-2xl` (24/32), sections `text-xl` (20/28), body/input/buttons `text-base` (16/24), supporting text `text-sm` (14/20), metadata `text-xs` (12/16). Mono measurements use `text-2xl` or `text-3xl`. Source hero 56/60 maps to `text-6xl` (60/60), source H1 40/48 to `text-4xl` (36/40), H2 32/40 to `text-3xl`, H4 19/28 to `text-xl`, and body 18/28 to `text-lg`; use the smaller mobile roles on current screens.
- Spacing: use standard numeric utilities. `metro.config.js` sets `inlineRem: 16` and web keeps a 16px root, giving one spacing step four native logical units (not physical screen pixels). Keep system font scaling. Do not restore custom `sp-*`/`compact` aliases.
- Source 4/8/12/16/20/24/32/48/64/96/128 maps to `1`/`2`/`3`/`4`/`5`/`6`/`8`/`12`/`16`/`24`/`32`: e.g. `gap-3` = 12, `px-5` = 20, `p-5` = 20, `min-h-14` = 56. Screen margins 20, card padding 16–20, related gaps 8–12, major sections 24 (`gap-6`, adapted from source 48). Source desktop max-width 1280 becomes mobile `max-w-screen-sm` (640). Preserve actual measured chart/drag coordinates rather than rounding them.
- Shape: source 8 → `rounded-lg`, input 12 → `rounded-xl`, button 16 → `rounded-2xl`, card 20 / modal 28 → nearest shared `rounded-3xl` (24), circle 999 → `rounded-full`. Use subtle outlines without decorative shadows, blur, or glow.
- Action buttons use minimum 48 height (`min-h-12`), horizontal padding 12 (`px-3`) and vertical padding 8 (`py-2`), including Today's Log measurements / Edit today. Keep 16/24 labels and let large text increase height naturally. Icon controls retain at least 48 × 48. Use minimum heights and wrapping; stack paired cards on narrow layouts or large text. Preserve safe areas, keyboard visibility and accessible states.
- Use consistent 20–24-unit Font Awesome Free Solid SVG definitions through the shared Icon wrapper and installed react-native-svg renderer. Import only the icons used; keep them bundled offline. Icon buttons have accessible names and focus/pressed feedback. Tab icons accompany labels.
- Preserve NativeWind 4 / Tailwind 3 and complete static utility strings. NativeWind defaults to a 14-unit rem; this project explicitly uses 16 to align standard Tailwind spacing and type on native and web. Use styles for measured geometry, safe areas, and third-party props.

## Screens and navigation

### Today

Header shows Today, current local date, and settings icon. Weight and Waist share a row when space permits, followed by a compact Steps row. Show today's values only; missing fields say "Not logged". One full-width primary action says "Log measurements" or "Edit today" when any entry exists. At a typical narrow-phone default text scale, this summary and action precede scrolling.

Progress uses one card with Weight / Waist / Steps segmented selection, default Weight over 30 days. Show latest recorded value within the period with its actual date, a compact faithful chart, and "View trends". No period arrows, point steppers, or average help in the preview. Show the three most recent saved check-ins and "View history" below.

### Navigation and History

Today, Workout, and History are visible tabs with icons and labels, in that order. Exercises open from Workout's Explore action in the root stack; there is no visible Exercises tab. Editor, trends, and Settings are root-stack screens above tabs. Legacy `/body` opens today's editor.

History is one full-height virtualized date list, including unlogged dates back to the earliest record, with incremental loading. Use simple rows and dividers rather than a card around every date. Tap a date to edit it; include an action to log today or choose a past date. Empty history offers the same action. Refresh after returning from edits or Settings.

### Measurement editor

Dedicated screen with Back, heading, date picker, three persistent labels/unit suffixes, and full-width Save. Keep fields and Save reachable with the keyboard open. Preserve optional fields, decimals, step shortcuts, future-date rejection, validation, delete confirmation, and unsaved-change guards for Back/gestures/date changes. Units live in Settings.

Show step shorthand help only while that field is focused; continue showing the interpreted total when entered. Removal instructions live behind a small help button. Successful save returns to the originating screen with brief accessible confirmation; failures retain drafts. Direct entry without navigation history returns to Today.

### Trends

Show one metric at a time with Weight / Waist / Steps selection. Preserve 7D / 30D / 90D / All, period navigation, point inspection with accessible previous/next controls, weekly averages, and calculation help. Default to the metric passed from Today or Weight. Reset point selection on metric/range/data changes.

Separate header, plot, axes, and footer with explicit vertical spacing to prevent collisions. Use blue line/subtle area tint, thin neutral grid, readable units/dates, and actual points without overshooting curve smoothing. The preview can have a shorter chart than detail.

### Settings and feedback

Settings contains Light / Dark and Metric / Imperial using existing persistence. New installs default light; saved preferences survive. Read/save failures appear inline with recovery.

Primary actions use blue fill, `on-accent` labels, 16 radius, minimum 48 height with compact padding. Secondary buttons use soft blue surfaces; icon buttons use circular quiet surfaces. Inputs retain essential outlines and persistent labels above full-width controls. Segmented choices use a slate track, blue-tinted selected surface, `accent-ink` label, and accessible selection. Use `accent-ink` for text on blue tints so small labels retain contrast.

### Motion

Reuse `motion-colors` from `src/global.css` for the shared 150ms color transition and reduced-motion override. Keep press transforms on the shared buttons and content fades in `MotionView`; avoid repeating motion utilities in each screen.

Keep Reanimated opacity as an inline shared value in `MotionView`. Do not pass a `useAnimatedStyle` result through a NativeWind `cssInterop` transition: its internal `initial` metadata is not a native style. Cover this integration with registered CSS and Reanimated's native style validator; the Jest web runtime alone does not catch this failure.

Use the installed Reanimated and NativeWind transition support, without new dependencies. Stack navigation slides horizontally; main tabs cross-fade over about 180ms. App-owned dialogs, choice pickers and bottom sheets use native modal fades on opening and dismissal. Local content (exercise tabs, chart metric/range/date changes, loading/empty/error states and notices) fades in/out over 140–180ms; layout changes settle over 220ms. Controls and selected states transition colors over 150ms; shared action/icon buttons have a restrained 0.98 pressed scale. Theme colors transition together over 150ms. No bounce, staggered list cascades, delayed actions, animated fake data or continuously running decorative effects.

Honor the system Reduce Motion preference on initial load and live changes. Disable app-driven transforms, fades and layout animations when requested. Use a shared preference provider for navigation/content/modals and NativeWind's `motion-reduce:transition-none` for utility transitions. Keep interaction, save callbacks, modal replacement, unsaved-change guards and announcements immediate. Never remount editors for decorative transitions. Animate list items only outside an active drag; pointer tracking and measured drag coordinates remain direct. Keep charts faithful and selection controls responsive; animate their container/data changes rather than adding overshooting curves. Platform-owned keyboard, alerts, date and photo pickers retain their native transitions.

Loading, empty, and error states are local and concise. Successful saves show brief inline status plus screen-reader announcement after returning. Never substitute an old value into today's summary. Extend existing SQLite only for approved exercise and routine features; no onboarding, goals, or streaks.

### Exercises-first phase (approved November 2026)

Workout follows the supplied routine-app screenshots for hierarchy: a left-aligned 30/36 title with a quiet Organize / Done text action on the right, a wide neutral Start Empty Workout row, Routines heading with folder-plus, and side-by-side neutral New Routine / Explore actions. Use Inter 500 at 16/24 for action labels, slate overlay fills, 16-radius corners, and minimum 48 height with compact padding; Start Empty aligns its icon and label left. Keep the title free of nonfunctional view switches, sync, and premium controls. The routine-management phase below enables New Routine and folder-plus; Start Empty remains visibly disabled. Explore opens the functional exercise browser. Stack action buttons at narrow widths or large text.

The root-stack browser has Back / centered Exercises / Create, outlined search, equal equipment and muscle filters, and a virtualized list. Header side slots expand with text scaling; Create uses a compact 14-unit single-line label and retains a 48-unit touch target. At large text sizes or very narrow widths, place the title above the Back/action row to preserve readable controls. Sections are Recently Viewed, Custom Exercises, then Exercise Library; each exercise appears once. Rows align a 52-unit static thumbnail, emphasized name, primary target muscle, optional Custom tag, and chevron with subtle dividers. Search and filter state and scroll position survive detail/editor navigation. Filters match primary or secondary muscles. No results offers Create Custom Exercise.

Detail has Back / centered wrapping exercise name / More options and a Summary / History / How to underlined tab row, without bottom tabs. Summary shows one static illustration, primary and secondary muscles (None if empty), logging-help modal, and a heaviest-weight-only line graph with 3 months / year / all-time selection. Each graph point is maximum entered external weight in a completed workout; exclude assisted and non-weight modes. Graph/history show honest empty states until the workout engine exists. No volume, 1RM, leaderboard, sharing, animation, video, or invented records. How to shows the same static illustration and numbered instructions. Preserve image aspect ratio and readable name/text fallbacks.

Barbell help includes the bar and plates. Two-dumbbell help sums both dumbbells; single-dumbbell movements explain actual load used. More options persist an exercise-specific kg/lb preference, inheriting global units initially. Custom entries additionally expose Edit, Duplicate, and confirmed Archive.

Custom editor uses persistent labels, required name/equipment/tracking mode/one primary muscle, optional secondary muscles, numbered written instructions, and optional private phone photo. Mode is immutable after first save. Protect unsaved changes and retain forms on failure. Photos can be picked, replaced, or removed; failures leave text usable. Create, edit, duplicate, and archive are functional offline. Bundled definitions are read-only. Catalog entries use one primary (first source-listed) and normalized secondary muscles, stable IDs and licensed local static art.

Keep catalog/data, repositories, photo handling, forms, detail tabs, and chart modules focused. Session logging/timers and backup/restore remain deferred.

### Routine-management phase (approved November 2026)

Follow the full current-phase contract in `docs/tracker-local-workout-specification.md`. Keep the Workout header and disabled Start Empty Workout. Under Routines show folder-plus, then New Routine / Explore, then one virtualized grouped list. My Routines is permanent and first; custom groups follow creation order. Group headers use a small disclosure arrow and wrapping muted Inter 400 at 16/24 for the name/count, plus a separate menu for custom folders; empty groups remain visible. Cards have a page-colored fill, subtle outline, 20 padding, 16 radius, an 18/28 title/more row, room for a two-line exercise preview ("No exercises yet" currently), and disabled Start Routine. Separate cards by 16 and groups by 24. Workout icon buttons use transparent resting surfaces and 48-unit targets. Card navigation never fires from menu/Start/drag controls.

New/rename routine and folder dialogs use the same slate sheet surface and inset input treatment, persistent name labels and Cancel / Save, keyboard-safe layout, blank-name validation, saving state, and recoverable inline errors. The routine bottom sheet is bottom-aligned above the safe area, with 24-radius top corners, a decorative grab handle, centered wrapping 16/24 selected name and a divider. Inside an inset page-colored 16-radius group, use left-aligned icon/label rows at least 64 high: Duplicate Routine (copy icon), Edit Routine (pen), Delete Routine (cross, error-colored icon/text). Folder menus use the same treatment for Rename Folder and Delete Folder. Keep action errors in the sheet and disable actions/dismissal while writing. Dismiss through scrim or Android Back; the handle is decorative, not a new drag gesture. Destructive confirmations name their target. Folder deletion preserves routines by moving them to My Routines. All successful changes provide accessible feedback.

The root-stack routine page has a fixed compact slate navigation bar with a bottom divider: transparent Back on the left, "Routine" centered in Inter 500 at 16/24, and transparent three-dot options on the right. Below the row, the scrollable content starts with the wrapping routine name at 24/32, then full-width disabled Start Routine. Exercises uses the smaller 20/28 section style; Edit Routine beside it is an accent-colored text action at 16/24, with a transparent resting surface and a minimum 48-unit touch target (stack at large text). Follow with a quiet empty exercise area and "No exercises yet". The three-dot menu offers Duplicate Routine, Edit Routine, and confirmed Delete Routine; duplicating keeps the original detail open, and successful deletion returns to Workout. Both Edit Routine entry points share the current rename dialog; exercise programming comes later. Use the reference screenshots only for hierarchy and layout: use the Skylearn-adapted semantic colors and light/dark themes, and omit creator/sharing, graphs, statistics, and placeholder exercise tables. Empty routines can be saved permanently; workout Start validation comes later. Use concise "Workout logging coming later" guidance for disabled Start controls.

Long-press drag uses a moving-card indicator and accent insertion marker; support empty groups, edge scrolling, and 600 ms collapsed-header hover expansion. Cancel/interruption restores order and temporary expansion. Respect reduced motion. Inline Organize / Done exposes labeled Move Up, Move Down, and Move to Folder controls with at least 48-unit targets; disable drag in this mode. Changes commit immediately, so Done only exits. Preserve list position on detail navigation and persisted expansion on restart. No emulator verification.

## Verification

Run lint, typecheck, and relevant Jest tests. Cover Today logging, dated editing, save failure/deletion, guarded navigation, settings persistence, focus refresh, midnight rollover, partial/empty records, and chart selection. Review narrow layout, large text, keyboard, accessible names/states, and contrast. Do not launch emulators; report unavailable physical-device visual checks honestly.
