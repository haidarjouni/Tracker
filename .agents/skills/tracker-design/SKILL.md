---
name: tracker-design
description: 'Implement or restyle screens and UI components in the Tracker Expo app using its WattVision-derived design system and NativeWind/Tailwind. Use for new pages, layouts, forms, cards, and visual changes in this project. Exclude database, business logic, and other changes without UI work.'
---

# Tracker Design

Apply Tracker's compact WattVision visual system: cool gray backgrounds, white cards, blue actions, restrained red/green states, Inter text, and JetBrains Mono for prominent measurements. Preserve saved dark-mode preferences. Read the reference for the approved Today, Workout, History, measurement editor, trends, exercise library/details/custom editor, and Settings flows.

## Before implementation

1. Read the project's `AGENTS.md`, relevant feature code, and [references/design.md](references/design.md) before writing UI code. The reference is the self-contained design contract adapted from the supplied WattVision document.
2. Inspect `package.json`, `tailwind.config.js`, `src/theme/tokens.json`, `src/global.css`, the root font loader, and shared components. Use the installed Inter and JetBrains Mono fonts and semantic light/dark tokens.
3. Follow the repository's versioned Expo documentation requirement before touching Expo or React Native APIs. Keep routes and navigators in `src/app/`, feature screens in `src/features/`, and reusable UI outside the route tree.

## Implement the requested UI

- Reuse shared primitives and semantic tokens. Keep shared color values in `src/theme/tokens.json` so Tailwind and navigation consume the same values. Register missing foundations before using their classes; scope migration to the requested work.
- Use the installed NativeWind 4/Tailwind 3 approach unless the project has since migrated. Keep complete class strings visible to Tailwind's scanner and use documented native styles where utilities do not cover a property.
- Use the reference's compact defaults: headings 20–24, prominent measurements 24–28, body 14–16, inputs 16, card padding 12–16, and related gaps 8–12 logical units. Preserve at least 44-by-44 touch targets and system font scaling.
- Adapt layouts to phones first. Prefer short labels, clear actions, compact history rows, visible units, and flexible content. Avoid oversized headers, excessive empty space, repeated instructions, and decorative effects.
- Use React Native components with accessible labels and pressed, focus, selected, disabled, and error states. Distinguish low-contrast decorative borders from control outlines. Account for Android first and retain iOS compatibility, safe areas, keyboard visibility, and reduced motion.
- Update this skill/reference before implementing any new design decision. Keep code simple: small focused modules, shared primitives only where useful, and no speculative abstractions.

## Verify

Run project lint, typecheck, and relevant behavior tests. Do not use emulators for verification. Check narrow layout, large text, keyboard behavior, and loading/empty/error/interaction states through tests and static inspection; use a physical device only if available and authorized. Report unavailable visual checks honestly.
