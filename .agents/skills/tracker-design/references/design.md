# Tracker design system

## Approved direction

Tracker is a compact offline health utility inspired by the light WattVision dashboard. Lead with today's status and one logging action. Detailed tools belong on focused screens. Use clear hierarchy, compact sections, predictable interactions, and concise feedback; avoid oversized headers, repeated outlined boxes, decorative effects, and permanent forms on Home.

Update this reference before implementing new design decisions. Keep modules small and focused. Preserve saved records, measurement semantics, step shortcuts, and unsaved-change protection. Startup timing is outside this redesign.

## Foundations

| Role                       | Light     | Dark      |
| -------------------------- | --------- | --------- |
| Background / surface       | `#F7F8FA` | `#121212` |
| Raised card                | `#FFFFFF` | `#1E1E1E` |
| Input surface              | `#FFFFFF` | `#121212` |
| Overlay / pressed          | `#EEF1F4` | `#252525` |
| Primary text               | `#18232D` | `#FFFFFF` |
| Secondary text             | `#596573` | `#A1A1AA` |
| Decorative border          | `#E1E5EA` | `#2C2C2E` |
| Essential control boundary | `#74808C` | `#707075` |
| Accent                     | `#2563EB` | `#8AB4FF` |
| Soft accent                | `#EAF0FE` | `#192D4D` |
| On accent                  | `#FFFFFF` | `#121212` |
| Success                    | `#24733D` | `#32D74B` |
| Error                      | `#B42318` | `#FF5147` |
| Error surface              | `#FFF0EE` | `#3A1C1C` |
| Modal scrim                | `#000000` | `#000000` |

Keep colors in `src/theme/tokens.json`; navigation and NativeWind consume the same semantic tokens. Modals dim the underlying screen with the scrim token at 50% opacity in both themes. Text requires 4.5:1 contrast; essential boundaries require 3:1. Pair state colors with labels/icons. Do not judge body changes as good/bad without goal context.

- Typography: installed Inter 400/500/600. Headings 24/30, sections 16/24 or 20/26, body 14/21 or 16/24, metadata 12/16, inputs 16/24. Reserve JetBrains Mono 700 at 24–28/32–36 for prominent measurements; history and supporting values use Inter.
- Spacing: 4, 8, 12, 16, 24, 32 logical units. Screen margins 16, card padding 12–16, related gaps 8–12. Maximum content width 640.
- Shape: cards 16 radius, controls 12, subtle dividers, no decorative halos or shadows.
- Preserve minimum 44 × 44 touch targets and system text scaling. Use minimum heights and wrapping; stack paired cards on narrow layouts or large text.
- Use consistent 20–24-unit Font Awesome Free Solid SVG definitions through the shared Icon wrapper and installed react-native-svg renderer. Import only the icons used; keep them bundled offline. Icon buttons have accessible names and focus/pressed feedback. Tab icons accompany labels.
- Preserve NativeWind 4 / Tailwind 3 and complete static utility strings. Exact spacing uses px-valued tokens (`compact` = 12, `sp-3` = 16); ordinary Tailwind rem keys are not exact native px.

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

Primary actions use blue fill, `on-accent` labels, 12 radius, minimum 44 height. Secondary links/icon buttons use quiet surfaces and focus indicators. Inputs retain essential outlines. Segmented choices use a neutral track, raised selected surface, accent label, and accessible selection.

Loading, empty, and error states are local and concise. Successful saves show brief inline status plus screen-reader announcement after returning. Never substitute an old value into today's summary. Extend existing SQLite only for approved exercise and routine features; no onboarding, goals, or streaks.

### Exercises-first phase (approved November 2026)

Workout uses a centered 24-unit title without a chevron or view-switch control, a wide neutral Start Empty Workout button, Routines heading with folder-plus, and side-by-side New Routine / Explore actions. The routine-management phase below enables New Routine and folder-plus; Start Empty remains disabled. Explore opens the functional exercise browser. Stack action buttons at narrow widths or large text.

The root-stack browser has Back / centered Exercises / Create, outlined search, equal equipment and muscle filters, and a virtualized list. Header side slots expand with text scaling; Create uses a compact 14-unit single-line label and retains a 44-unit touch target. At large text sizes or very narrow widths, place the title above the Back/action row to preserve readable controls. Sections are Recently Viewed, Custom Exercises, then Exercise Library; each exercise appears once. Rows align a 52-unit static thumbnail, emphasized name, primary target muscle, optional Custom tag, and chevron with subtle dividers. Search and filter state and scroll position survive detail/editor navigation. Filters match primary or secondary muscles. No results offers Create Custom Exercise.

Detail has Back / centered wrapping exercise name / More options and a Summary / History / How to underlined tab row, without bottom tabs. Summary shows one static illustration, primary and secondary muscles (None if empty), logging-help modal, and a heaviest-weight-only line graph with 3 months / year / all-time selection. Each graph point is maximum entered external weight in a completed workout; exclude assisted and non-weight modes. Graph/history show honest empty states until the workout engine exists. No volume, 1RM, leaderboard, sharing, animation, video, or invented records. How to shows the same static illustration and numbered instructions. Preserve image aspect ratio and readable name/text fallbacks.

Barbell help includes the bar and plates. Two-dumbbell help sums both dumbbells; single-dumbbell movements explain actual load used. More options persist an exercise-specific kg/lb preference, inheriting global units initially. Custom entries additionally expose Edit, Duplicate, and confirmed Archive.

Custom editor uses persistent labels, required name/equipment/tracking mode/one primary muscle, optional secondary muscles, numbered written instructions, and optional private phone photo. Mode is immutable after first save. Protect unsaved changes and retain forms on failure. Photos can be picked, replaced, or removed; failures leave text usable. Create, edit, duplicate, and archive are functional offline. Bundled definitions are read-only. Catalog entries use one primary (first source-listed) and normalized secondary muscles, stable IDs and licensed local static art.

Keep catalog/data, repositories, photo handling, forms, detail tabs, and chart modules focused. Session logging/timers and backup/restore remain deferred.

### Routine-management phase (approved November 2026)

Follow the full current-phase contract in `docs/tracker-local-workout-specification.md`. Keep the Workout header and disabled Start Empty Workout. Under Routines show folder-plus and Organize (wrap controls for narrow widths/large text), then New Routine / Explore, then one virtualized grouped list. My Routines is permanent and first; custom groups follow creation order. Group headers have an arrow, wrapping name and count, plus a separate menu for custom folders; empty groups remain visible. Cards use raised surfaces with 12–16 padding and 16 radius, a title/more row, one-line ellipsized exercise preview ("No exercises yet" currently), and disabled Start Routine. Card navigation never fires from menu/Start/drag controls.

New/rename routine and folder dialogs have persistent name labels and Cancel / Save, keyboard-safe layout, blank-name validation, saving state, and recoverable inline errors. The routine bottom sheet is bottom-aligned above the safe area, displays the selected name, and contains exactly Duplicate Routine, Edit Routine, Delete Routine; dismiss through scrim or Android Back. Destructive confirmations name their target. Folder deletion preserves routines by moving them to My Routines. All successful changes provide accessible feedback.

The root-stack routine page has a fixed compact navigation row: Back on the left, "Routine" centered in Inter 500 at 16/24, and a three-dot options button on the right. Below the row, the scrollable content starts with the wrapping routine name at 24/30, then full-width disabled Start Routine. Exercises uses the smaller 16/24 section style; Edit Routine beside it is an accent-colored text action at 14/21, with a transparent resting surface and a minimum 44-unit touch target (stack at large text). Follow with "No exercises yet". The three-dot menu offers Duplicate Routine, Edit Routine, and confirmed Delete Routine; duplicating keeps the original detail open, and successful deletion returns to Workout. Both Edit Routine entry points share the current rename dialog; exercise programming comes later. Use the reference screenshots only for hierarchy and layout: preserve Tracker's existing semantic colors and light/dark themes, and omit creator/sharing, graphs, statistics, and placeholder exercise tables. Empty routines can be saved permanently; workout Start validation comes later. Use concise "Workout logging coming later" guidance for disabled Start controls.

Long-press drag uses a moving-card indicator and accent insertion marker; support empty groups, edge scrolling, and 600 ms collapsed-header hover expansion. Cancel/interruption restores order and temporary expansion. Respect reduced motion. Inline Organize / Done exposes labeled Move Up, Move Down, and Move to Folder controls with at least 44-unit targets; disable drag in this mode. Changes commit immediately, so Done only exits. Preserve list position on detail navigation and persisted expansion on restart. No emulator verification.

## Verification

Run lint, typecheck, and relevant Jest tests. Cover Today logging, dated editing, save failure/deletion, guarded navigation, settings persistence, focus refresh, midnight rollover, partial/empty records, and chart selection. Review narrow layout, large text, keyboard, accessible names/states, and contrast. Do not launch emulators; report unavailable physical-device visual checks honestly.
