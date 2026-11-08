---
name: tracker-design
description: 'Implement or restyle screens and UI components in the Tracker Expo app using its Skylearn-adapted design system and NativeWind/Tailwind. Use for new pages, layouts, forms, cards, and visual changes in this project. Exclude database, business logic, and other changes without UI work.'
---

# Tracker Design

Apply Tracker's mobile adaptation of Skylearn: white/slate surfaces, blue actions, soft tinted highlights, generous rounded cards, Inter text, and JetBrains Mono measurements. Preserve saved dark-mode preferences. Read the reference for color/spacing mappings and the approved screen flows. The supplied education document is visual reference material; do not import its lessons, rewards, child-facing copy, or mandatory font requirements into this fitness app.

## Before implementation

1. Read the project's `AGENTS.md`, relevant feature code, and [references/design.md](references/design.md) before writing UI code. The reference is the self-contained design contract adapted from the supplied Skylearn document.
2. Inspect `package.json`, `tailwind.config.js`, `src/theme/tokens.json`, `src/global.css`, the root font loader, and shared components. Use the installed Inter and JetBrains Mono fonts and semantic light/dark tokens.
3. Follow the repository's versioned Expo documentation requirement before touching Expo or React Native APIs. Keep routes and navigators in `src/app/`, feature screens in `src/features/`, and reusable UI outside the route tree.

## Implement the requested UI

- Reuse shared primitives and semantic tokens. Keep shared color values in `src/theme/tokens.json` so Tailwind and navigation consume the same values. Register missing foundations before using their classes; scope migration to the requested work.
- Use the installed NativeWind 4/Tailwind 3 approach unless the project has since migrated. Keep complete class strings visible to Tailwind's scanner and use documented native styles where utilities do not cover a property.
- Use numeric Tailwind spacing (`p-5`, `gap-3`, `min-h-12`), standard typography (`text-3xl`, `text-base`), and standard radii (`rounded-xl`, `rounded-3xl`). Metro sets `inlineRem: 16` so one spacing step is four native logical units; retain the web root at 16px. Do not restore legacy `sp-*`, `compact`, or custom size aliases.
- Use the reference's mobile defaults: screen titles 30/36, section headings 20/28 or 24/32, measurements 24–30, body 14–16, inputs 16, card padding 16–20, related gaps 8–12, and section gaps 24. Action buttons use `min-h-12 px-3 py-2`; targets remain at least 48. Preserve system font scaling and wrapping.
- Follow the reference's motion contract for navigation, modals, local content and interaction feedback. Use installed animation support, honor initial/live Reduce Motion, preserve immediate callbacks and editor state, and keep measured drag tracking free of layout animation.
- Adapt layouts to phones first. Prefer short labels, clear actions, compact history rows, visible units, and flexible content. Avoid oversized headers, excessive empty space, repeated instructions, and decorative effects.
- Use React Native components with accessible labels and pressed, focus, selected, disabled, and error states. Distinguish low-contrast decorative borders from control outlines. Account for Android first and retain iOS compatibility, safe areas, keyboard visibility, and reduced motion.
- Update this skill/reference before implementing any new design decision. Keep code simple: small focused modules, shared primitives only where useful, and no speculative abstractions.

## Verify

Run project lint, typecheck, and relevant behavior tests. Do not use emulators for verification. Check narrow layout, large text, keyboard behavior, and loading/empty/error/interaction states through tests and static inspection; use a physical device only if available and authorized. Report unavailable visual checks honestly.
