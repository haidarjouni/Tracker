# Performance pass 2: instant taps, cheap History

Date: 2026-12-04. Branch `feat/perf-2`. Follows `2026-12-04-performance-design.md`.

## Why

Taps feel dead, then animate. Measured on the user's phone (dev build, React Profiler, JS time per tap):

- History first open: `screen:history` mount 340 ms, then FlatList batches of 230 and 270 ms.
- History filter chips Weight / Waist / Steps: one commit each of 400 / 620 / 730 ms. Rows are rebuilt from scratch;
  each row (`SwipeRow` + `Collapsible`) has a pan gesture and about 10 shared values.
- Theme Dark: 250 + 560 + 250 ms, the hidden History alone 375 ms. Units: 270 ms, hidden History 180 ms.
- `ChoiceGroup` and `RangeTabs` start their indicator in a `useEffect`, so it waits for the whole commit.

## Goals

- Every tap reacts on the next frame. Heavy work may follow a moment later.
- Done when it feels instant on the phone; numbers guide, no hard target. The user checks a release build afterwards.

## Non-goals

- Data architecture (the in-memory cache in `TrackerDataProvider` stays).
- Native changes. Pure-JS dependencies only.

## Anti-goals

- A skeleton flash on every filter switch.
- Changed behaviour: swipe-delete, Undo, sticky month headers, TalkBack actions, focus return and the filter
  announcement all keep working.

## Decisions (user)

- Branch in the main checkout, no worktree.
- Filter switch keeps the old list on screen until the new one is ready. A skeleton on History's first open is fine.
- The instant-tap fix lives in the shared controls, so every chip and tab in the app benefits.
- Hide off-screen tabs: all three tabs.
- FlashList ships in this pass regardless of what the other fixes measure.
- Measure one fix at a time with Metro in the app's Terminal panel (temporary instrumentation, removed before merge).
- Work by a frontend implementer in stages, then one code review and one security audit.

## Design

### A. Instant feedback in `ChoiceGroup` and `RangeTabs`

```
tap ─► control sets `picked` ─► tiny commit ─► indicator spring starts (UI thread)    next frame
    └► requestAnimationFrame ─► onChange ─► screen render ─► commit    (old content stays meanwhile)
```

- Local `picked` state set on press; the indicator, label colours and `accessibilityState` read it. It follows the
  `value` prop when that changes from outside (state adjusted during render).
- `onChange` runs one frame later as a plain update, not `startTransition` / `useDeferredValue`: FlashList issue
  #2527 (open) desyncs its recycler on discarded concurrent renders, and screens' handlers do imperative work too
  (scroll to top, announce, theme snapshot).
- Theme: the snapshot is taken after the chip moved; the circle then sweeps in the new theme.

### B. Hide off-screen tabs

- expo-router 58 hardcodes `freezeOnBlur: false` (expo/expo PRs #49163 and #48069: replaced by React `Activity`;
  frozen subtrees starve navigation transitions).
- `<Tabs activityEnabled>` in `src/app/(tabs)/_layout.tsx`: JS `Tabs` uses threshold 1, so an unfocused tab renders
  in `<Activity mode="hidden">`. State is kept; its updates render at idle priority after the visible commit;
  its effects are destroyed on hide and re-run on show.
- Every tab's effects must survive hide/show: no replayed Dashboard entrance or choreography, no stuck History
  timers (`slow`, `scrolled`, the `restored` flags in `useHistoryDeletes`), Settings backup/celebration intact.
- Rejected: `react-freeze` in `screenLayout` (the path Expo dropped).

### C. FlashList for History

- `@shopify/flash-list` ~2.3.2 (SDK 58 pin, pure JS) replaces `Animated.FlatList` in `history.tsx`.
  `getItemType` = `item.kind`; sticky month headers, `keyExtractor` and the Reanimated scroll handler stay.
- FlashList measures rows itself: `getItemLayout`, `offsets` and the off-screen row and header height samples go.
  The `lineNeed` sample stays (it decides `stacked`).
- Recycled rows keep their shared values: `SwipeRow` and `Collapsible` return to rest when the entry changes.
- First open: the existing `Skeleton` on the first frame, the list on the next.
- Risk: #2527. No concurrent updates are added; tab navigation is a transition, but list data does not change
  across a tab switch. Check rapid tab and chip tapping.

## Approaches considered

- Instant taps: (a) local state + one-frame `onChange` in the shared controls (chosen); (b) `startTransition` /
  `useDeferredValue` in each screen (FlashList #2527, more call sites); (c) only History and Units (user chose all).
- Hidden tabs: (a) `activityEnabled` (chosen, supported by expo-router 58); (b) `react-freeze` (dropped by Expo);
  (c) skip (hidden History still redraws its rows on every theme change).
- List: (a) FlashList (chosen); (b) keep FlatList and lighten rows only.

## Left to the builder

- Exact reset mechanism for recycled rows.
- How the first-open skeleton defers the list (one frame).
- Any effect in the three tabs that needs a guard for Activity hide/show.

## Revisit later

- Pre-mount History at idle instead of the first-open skeleton.
- FlashList with concurrent rendering once #2527 ships.
- Per-screen queries for the lifting tracker.
