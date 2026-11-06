# Tracker

Personal, offline fitness tracker for Android. Home charts and Body tracking are implemented; the remaining planned features are described in [goal.md](goal.md).

## Offline exercise library

Workout's Explore action opens 700 bundled exercises with static illustrations,
primary/secondary muscles, written instructions, and local search and filters.
Custom exercises, photos, recently viewed entries, and per-exercise kg/lb choices
stay on the phone. Workout logging and recorded-performance history come later.

Exercise data by [RepDB (repdb.co)](https://repdb.co). The pinned source,
normalization, explicit tracking-mode assignments, and reproduction tool are
documented in [the catalog notes](src/features/exercises/catalog/README.md).
Data and illustrations are bundled for in-app use under the
[RepDB Free Tier License](assets/exercises/LICENSE.md).

Interface icons use [Font Awesome Free](https://fontawesome.com/) by Fonticons,
Inc., licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Only the selected SVG definitions are bundled locally.

## Home dashboard

Home shows stacked Weight, Waist, and Steps cards with shared 7D, 30D, 90D, and All history controls. It opens on the last 30 calendar days, including today. Period arrows move by the selected number of days. Points use elapsed calendar time, so skipped days remain gaps rather than zero measurements.

Tap or drag horizontally to inspect an actual entry, or use each card's previous/next measurement buttons. Selection persists until the window or saved data changes. Straight chart segments avoid overshooting recorded values. Each card shows its period change and an independent Monday-through-today average; browsing older periods does not change the current-week average. The information button explains the calculation using logged values.

Add measurement opens the existing Body editor. Home reloads saved records and unit preferences on return, foregrounding, and local date changes. Everything stays offline in SQLite.

Steps uses manually logged daily totals from Body. Logged zero-step days count toward the weekly average; missing days do not. Steps stay unchanged when switching between metric and imperial units, and steps-only records are included in history navigation.

## Body tracking

The Body tab opens on today with optional weight, waist, and manually entered daily steps. Save any combination, then return later to complete or correct that date. Use the date picker or previous/next controls to backfill past days; future dates are unavailable. Step entries below 100 mean thousands: `2` saves 2,000 and `20` saves 20,000. Entries of 100 or more are exact steps (`800` displays as 0.8k; `1000` as 1k); decimals and an explicit `k` suffix are also supported. A preview shows the exact total before saving.

Choose Metric (kg/cm) or Imperial (lb/in). The preference is remembered locally, and switching units converts the display without rewriting saved measurements. Weight and waist support two decimal places, including a comma decimal separator. Steps accept whole numbers, including zero; a blank field means no measurement.

Daily history includes empty days between your earliest saved record and today, loading older dates in batches. Tap a day to edit it. Clear a saved field and press Save to remove that value; removing the entire day requires confirmation. Unsaved edits prompt Save, Discard, or Keep editing before changing dates, units, tabs, or navigating back. Drafts remain in memory when backgrounded but do not survive a forced app closure.

All records and preferences live in the phone's SQLite database. Automatic step counting, cloud sync, and workout features are not included yet.

## Run on your phone

### With Docker

Install Docker with Compose (Docker Desktop on Windows/macOS), start it, then run from the cloned project:

```sh
docker compose up --build
```

Docker provides Node 22.22.0, npm 10.9.2, and all JavaScript dependencies. You do not need Node, npm, React, or Android Studio installed on the computer for this development path. The first startup downloads dependencies; later startups reinstall from the lockfile using a cached download directory. Wait for Expo to report that Metro is ready.

Install a compatible Expo Go on your Android phone. Connect the phone and computer to the same network, then enter `exp://<computer-LAN-IP>:8081` in Expo Go. Find the computer's Wi-Fi IPv4 address in its network settings; allow TCP 8081 through its local firewall. A container's internal IP or `localhost` is not the computer address your phone needs.

To make Expo advertise the correct address in its QR code, optionally create a local `.env` file containing `TRACKER_HOST=192.168.1.10` (replace with your computer's current LAN address), then restart Compose. Port 8081 must be available on the computer. Native database persistence and phone connectivity must still be checked on a physical phone; they have not been verified by the container smoke check.

Edit the source normally; the checkout is mounted into the container. If Docker Desktop misses edits, prefer keeping the checkout in the WSL Linux filesystem on Windows. `TRACKER_POLLING=1` in `.env` enables polling for the Tailwind/NativeWind watcher; it does not enable Metro-wide polling. Reload Expo Go or restart Metro if its watcher misses changes. Changes to dependencies require restarting the service; `npm ci` then synchronizes the current lockfile. Host `node_modules` and `.expo` directories are hidden by separate container volumes.

Stop with Ctrl+C and remove containers with `docker compose down`. Download caches and development dependency volumes are preserved. Linux users should note that files written into the checkout by these containers, such as coverage reports, can be owned by root.

### Container commands

Use these directly; `just` is an optional shortcut:

| Task                               | Docker command                                            | Shortcut         |
| ---------------------------------- | --------------------------------------------------------- | ---------------- |
| Build images                       | `docker compose build`                                    | `just build`     |
| Start Expo                         | `docker compose up --build app`                           | `just up`        |
| Stop/remove containers             | `docker compose down`                                     | `just down`      |
| Follow logs                        | `docker compose logs --follow app`                        | `just logs`      |
| Tooling shell                      | `docker compose run --rm tools sh`                        | `just shell`     |
| Lint                               | `docker compose run --rm tools npm run lint`              | `just lint`      |
| Typecheck                          | `docker compose run --rm tools npm run typecheck`         | `just typecheck` |
| Tests                              | `docker compose run --rm tools npm test -- --runInBand`   | `just test`      |
| Coverage                           | `docker compose run --rm tools npm run test:coverage`     | `just coverage`  |
| Metro health (app running)         | `docker compose exec -T app node /opt/tracker/health.cjs` | `just health`    |
| Android export smoke (app running) | `docker compose exec -T app node /opt/tracker/smoke.cjs`  | `just smoke`     |

For SDK-compatible package additions, use `docker compose run --rm tools npx expo install <package>` and restart the app afterward. Tooling runs have isolated dependency directories so installs cannot remove the running server's dependencies. Do not run multiple package-editing commands simultaneously. Smoke exports JavaScript into the container's temporary directory; it does not build an APK.

### Without Docker

Use Node.js 22.22 or newer in the Node 22 LTS line and npm. Install Expo Go on your Android phone.

```sh
npm ci
npm start
```

Scan the terminal's QR code using Expo Go. Your phone and computer should be on the same network. Run `npm run android` to open a running Android emulator instead.

The current app targets Expo SDK 58. Expo Go must support the same SDK; see [Expo Go downloads](https://expo.dev/go) if your installed version differs. After an SDK or dependency update, stop and rerun `just up` (or `docker compose up --build app`) so the container installs the updated lockfile.

## Stack

- Expo SDK 58, React Native, and strict TypeScript.
- Expo Router: a root stack and four bottom tabs (Home, Body, Workouts, Exercises).
- NativeWind 4 and Tailwind CSS 3 for `className` styling.
- `expo-sqlite` for a local `tracker.db`, initialized before the tabs render. No backend or account is required.

## Structure

| Folder               | Responsibility                                                                         |
| -------------------- | -------------------------------------------------------------------------------------- |
| `src/app/`           | Thin route files and navigation layouts                                                |
| `src/features/`      | Feature screens; add components, hooks, types, and repository functions here as needed |
| `src/components/ui/` | Shared UI primitives and placeholder/startup screens                                   |
| `src/db/`            | SQLite startup and ordered migrations                                                  |
| `src/services/`      | Future device integrations, including rest notifications                               |
| `src/theme/`         | Shared light/dark theme tokens, appearance preference, and navigation colors           |
| `src/lib/`           | Future shared utilities                                                                |
| `assets/`            | Local app assets; the starter icons are temporary                                      |

`@/` resolves to `src/`. Route files export their feature screens; screens will access SQLite through feature repository functions rather than embedding SQL in UI components.

Append migrations to `src/db/migrations/index.ts` when introducing tables. Migrations run transactionally and track their version through SQLite's `user_version`. The first migration creates body records and unit preferences; no sample records are inserted. Feature code accesses the connection using `useSQLiteContext()` from `expo-sqlite`.

## Checks

```sh
npm run typecheck
npm run lint
npm run format:check
npm run test:coverage
npx expo-doctor
```

Use `npm run format` to format project files. Formatting excludes the original `goal.md`.

## Continuous integration

GitHub Actions runs independent Quality and Tests jobs on every branch push, pull requests targeting `main`, and manual runs. Quality checks lint, TypeScript, and formatting. Tests run Jest with the Expo preset and report line, statement, function, and branch coverage in the Actions summary. Coverage is informational; failing tests still fail CI.

An independent Container smoke job builds the Docker image, verifies lint/types/tests using the isolated tooling service, waits for Metro readiness, and exports Android JavaScript. It prints diagnostics on failure and cleans up its job-specific containers and volumes.

Download the coverage artifact from an Actions run, extract it, and open `index.html` for file-level results. Reports are retained for 14 days. Coverage includes untested application files, excluding route/layout files, declarations, and tests. Native SQLite persistence and navigation still require device testing.

Use `npm test` for one test run, `npm run test:watch` while developing, or `npm run test:coverage` for the same coverage run used in CI. Tests live in `__tests__/`, outside Expo Router's route directory. No external coverage account or secrets are required.

## Later work

The bottom tabs are Today, Workout, and History. Workout's Explore action opens the offline exercise library: 700 bundled movements with static illustrations, primary/secondary muscles, instructions, search and filters, and Recently Viewed. Custom exercises support creation, editing, duplication, archival, unit preferences, and private resized photos. Exercise Summary, History, and How to screens are available; history and the heaviest-weight graph remain empty until completed-workout logging is implemented.

Settings preserves the Light/Dark and Metric/Imperial choices. Both themes use compact controls, semantic blue accents, and bundled offline Inter and JetBrains Mono fonts. Routines, workout logging/timers, backup/restore, goals, and predictions remain future work; the Workout page labels its future controls as coming later.

Start with Expo Go. When validating custom notification sounds and Android native configuration, add `expo-dev-client` with `npx expo install expo-dev-client` and create a development build. A local Android build requires Android Studio and an SDK-compatible JDK; run `npx expo run:android --device` once configured. Native folders are generated by Expo, not maintained by hand.

Before completing the app, verify it on a physical Android phone: all tabs, safe areas, offline startup, database persistence after reopening, and the database failure/retry path. Workout recovery and lock-screen rest alerts belong to later feature verification.
