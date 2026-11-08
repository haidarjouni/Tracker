# Repository Guidelines

## Project Structure & Module Organization

Tracker is an offline Android fitness app built with Expo SDK 58, React Native, strict TypeScript, and SQLite. This guide lives in `src/`; paths below are relative to the repository root (`..` from here).

- `src/app/`: thin Expo Router routes and `_layout.tsx` navigation layouts.
- `src/features/<feature>/screens/`: feature screens; colocate feature components, hooks, types, and repository functions nearby.
- `src/components/ui/`: shared UI primitives and startup states.
- `src/db/`: database initialization and ordered migrations.
- `src/theme/`, `src/lib/`, `src/services/`: shared tokens, utilities, and device integrations.
- `assets/`: images; `__tests__/`: tests outside the route tree.

Keep SQL in repository functions rather than UI components. Append schema changes to `src/db/migrations/index.ts`.

## Build, Test, and Development Commands

Run from the repository root using npm and the committed `package-lock.json`:

- `npm ci`: install locked dependencies.
- `npm start`: start Expo; `npm run android`: start Expo for Android. Use a physical device for verification; do not launch an emulator.
- `npm run lint` and `npm run typecheck`: required checks before completing changes.
- `npm run format:check`: check Prettier formatting; `npm run format`: apply it.
- `npm test -- --runInBand`: run Jest; `npm run test:coverage`: generate CI coverage reports.

## Coding Style & Naming Conventions

Use two-space indentation, single quotes, semicolons, and trailing commas, enforced through Prettier. ESLint uses Expo's flat configuration. Name components and screen files in PascalCase, such as `BodyScreen.tsx`; preserve Expo Router filenames. Use `@/` imports for `src/`. Style with NativeWind and shared theme tokens.

## Testing Guidelines

Use Jest with `jest-expo`. Name tests `*.test.ts` or `*.test.tsx` under `__tests__/`. Cover changed behavior, including database migration failures and retry paths. Coverage is informational with no enforced minimum. Verify navigation and SQLite persistence on a physical Android device when affected.

## Commit & Pull Request Guidelines

History uses short, imperative subjects, such as `Add CI checks and informational test coverage`. Follow that style. PRs should explain behavior changes, link relevant issues, report validation, and include screenshots for UI changes.

## Agent Instructions

Follow the root `AGENTS.md`. Before UI changes, read `.agents/skills/tracker-design/SKILL.md` and its design reference. Before Expo or React Native API changes, verify the installed Expo version and matching official docs. Add packages with `npx expo install <package>`.
