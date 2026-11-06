# Home dashboard validation

Verified on November 5, 2026. Device checks are deferred to the user at their request.

## Steps extension

The dashboard now includes a third Steps card using the same chart, selection controls, periods, and independent current-week average. The read-only query includes steps-only records, and shared history limits include their dates. Logged zero-step days remain actual entries and count toward the average; missing days are excluded. Step totals are unchanged by unit preferences, and chart axes use whole-number ticks.

After this extension, all 131 tests in 12 suites passed. Additional tests cover zero-step values, independent step averages and selections, history navigation, refreshed units and records, and empty/loading states across all three cards. Lint, typecheck, formatting, and diff checks passed. Phone and emulator checks remain deferred to the user.

Security review: the query remains read-only with a bound date parameter. This extension adds no dependencies, permissions, network calls, credentials, data writes, or logging. The dependency advisory findings below still apply.

## Automated checks

- `npm test -- --runInBand`: 12 suites, 128 tests passed.
- `npm run lint` and `npm run typecheck`: passed.
- Prettier checks for changed source, tests, README, and package manifest: passed.
- `git diff --check`: passed.
- `npx expo export --platform android --output-dir .expo/home-export`: passed. This exports JavaScript and bundled assets; it is not an APK build or device test.

Home tests cover Monday/Sunday boundaries, month/year/leap transitions, independently missing metrics, precision and unit conversion, proportional calendar spacing, chronological ordering, navigation limits, period changes, empty/single/constant series, latest-point resets, independent selections, unchanged weekly averages while browsing history, explanations, loading/error/retry, focus/foreground/day refresh, and stale-request rejection. Actual Gifted Charts SVG tests check point positions, Y offsets, fill boundaries, and single-point rendering at font scales 1, 2, and 3. Gesture tests verify nearest-point selection and that vertical movement declines the horizontal responder.

Straight segments are intentional: the library's cubic smoothing can overshoot actual extrema across irregular gaps. No synthetic daily values are inserted.

## Security review

The Home repository adds one read-only SQLite query with a bound date parameter. Existing records and preferences are reused; there are no migrations, network calls, new permissions, credentials, analytics, or measurement logging. Database failures produce a concise retry state without exposing internal error details. Request generations prevent stale reads from overwriting newer records or unit preferences, including after blur or unmount.

`npm audit --json` reported 60 affected package entries: 1 low, 57 moderate, 2 high, and 0 critical. A lockfile-only audit of the unchanged baseline reported 58: 1 low, 55 moderate, 2 high. The additional affected entries are `expo-linear-gradient` and `react-native-gifted-charts`, through the existing Expo dependency chain. The underlying advisory set is unchanged:

- [deepmerge prototype poisoning](https://github.com/advisories/GHSA-gcqx-w48m-w2h4)
- [glob cancellation bypass](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4)
- [minimatch denial of service](https://github.com/advisories/GHSA-g3hv-75wg-m249)
- [Zod collection memory exhaustion](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5)

These findings remain unresolved in the dependency tree; this feature does not claim a clean dependency audit. Broad SDK/toolchain upgrades were not applied as part of the dashboard change. No new direct advisory was reported against the chart packages themselves.

## Phone checks still needed

- Narrow screen and large system text: both themes, wrapping labels, readable values and axes, compact normal-size cards, and 44-unit controls.
- Tap near chart edges and drag across dense All history; selection should persist, and vertical swipes should scroll the page.
- Add/edit measurements and change units in Body, then return Home; verify selections reset and weekly averages refresh.
- Background/foreground across a local date change; verify the current week updates, including Sunday to Monday.
- Check the average explanation dialog with a screen reader and confirm offline startup and saved data after reopening.
- iOS visual and gesture checks where a supported runtime is available. This repository currently targets Android; no iOS runtime was used.
