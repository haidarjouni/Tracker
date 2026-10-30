---
name: tracker-design
description: 'Implement or restyle screens and UI components in the Tracker Expo app using its StarChart-derived design system and NativeWind/Tailwind. Use for new pages, layouts, forms, cards, and visual changes in this project. Exclude database, business logic, and other changes without UI work.'
---

# Tracker Design

Apply Tracker's space-themed visual system to the UI work the user requested. Preserve the fitness tracker's terminology and behavior; visual guidance does not authorize adding features or redesigning unrelated screens.

## Before implementation

1. Read the project's `AGENTS.md`, the relevant feature code, and [references/design.md](references/design.md) before writing UI code. The reference is the maintained design contract, adapted from the supplied StarChart document.
2. Inspect `package.json`, `tailwind.config.js`, `src/theme/tokens.json`, `src/global.css`, and existing shared components. Recheck actual versions and registered tokens instead of assuming the reference's proposed setup is already installed.
3. Follow the repository's versioned Expo documentation requirement before touching Expo or React Native APIs. Keep routes and navigators in `src/app/`, feature screens in `src/features/`, and reusable UI outside the route tree.

## Implement the requested UI

- Reuse existing primitives and semantic tokens. If needed foundations are missing, register only those required for the requested work before using their classes. Keep shared color values in `src/theme/tokens.json` so Tailwind and navigation can consume the same values.
- Use the installed NativeWind 4/Tailwind 3 approach unless the project has since migrated. The reference contains proposed configuration, font prerequisites, exact-size utilities, and native interaction recipes; it does not represent installed app code.
- Keep complete class strings visible to Tailwind's scanner. Use React Native components, mobile pressed/focus/selected states, safe areas, accessible labels, and flexible layouts. Use documented native styles for properties that class names cannot reliably express.
- Preserve the palette and typography while using routines, completed sets, personal records, and body progress as examples. Keep star yellow selective, glows restrained, and metrics readable. Do not introduce children's chores, points systems, or cosmic product features.
- Account for Android first and retain iOS compatibility. Check contrast, font scaling, keyboard access, disabled/error states, and reduced motion. Use the reference's platform fallbacks for glow effects.

## Verify

Run project lint and typecheck. For changed UI, inspect the requested screen on an available mobile runtime: narrow layout, large text, keyboard behavior where applicable, and the relevant loading, empty, error, and interaction states. If runtime inspection is unavailable, report that limitation without claiming visual verification.
