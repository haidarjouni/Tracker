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

Keep colors in `src/theme/tokens.json`; navigation and NativeWind consume the same semantic tokens. Text requires 4.5:1 contrast; essential boundaries require 3:1. Pair state colors with labels/icons. Do not judge body changes as good/bad without goal context.

- Typography: installed Inter 400/500/600. Headings 24/30, sections 16/24 or 20/26, body 14/21 or 16/24, metadata 12/16, inputs 16/24. Reserve JetBrains Mono 700 at 24–28/32–36 for prominent measurements; history and supporting values use Inter.
- Spacing: 4, 8, 12, 16, 24, 32 logical units. Screen margins 16, card padding 12–16, related gaps 8–12. Maximum content width 640.
- Shape: cards 16 radius, controls 12, subtle dividers, no decorative halos or shadows.
- Preserve minimum 44 × 44 touch targets and system text scaling. Use minimum heights and wrapping; stack paired cards on narrow layouts or large text.
- Use consistent 20–24-unit outlined SVG icons with installed `react-native-svg`. Icon buttons have accessible names and focus/pressed feedback. Tab icons accompany labels.
- Preserve NativeWind 4 / Tailwind 3 and complete static utility strings. Exact spacing uses px-valued tokens (`compact` = 12, `sp-3` = 16); ordinary Tailwind rem keys are not exact native px.

## Screens and navigation

### Today

Header shows Today, current local date, and settings icon. Weight and Waist share a row when space permits, followed by a compact Steps row. Show today's values only; missing fields say "Not logged". One full-width primary action says "Log measurements" or "Edit today" when any entry exists. At a typical narrow-phone default text scale, this summary and action precede scrolling.

Progress uses one card with Weight / Waist / Steps segmented selection, default Weight over 30 days. Show latest recorded value within the period with its actual date, a compact faithful chart, and "View trends". No period arrows, point steppers, or average help in the preview. Show the three most recent saved check-ins and "View history" below.

### Navigation and History

Only Today and History are visible tabs with icons and labels. Hide Workouts and Exercises until functional. Editor, trends, and Settings are root-stack screens above tabs. Legacy `/body` opens today's editor.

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

Loading, empty, and error states are local and concise. Successful saves show brief inline status plus screen-reader announcement after returning. Never substitute an old value into today's summary. Reuse existing persistence: no new database schema, onboarding, goals, streaks, or training features.

## Verification

Run lint, typecheck, and relevant Jest tests. Cover Today logging, dated editing, save failure/deletion, guarded navigation, settings persistence, focus refresh, midnight rollover, partial/empty records, and chart selection. Review narrow layout, large text, keyboard, accessible names/states, and contrast. Do not launch emulators; report unavailable physical-device visual checks honestly.
