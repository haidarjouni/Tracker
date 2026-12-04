# Performance pass 2 Implementation Plan

> **Execution (user's choice, overrides the default sub-skill):** one `frontend-implementer` runs the four stages below
> in order. After each stage it stops and reports; the user measures on the phone; the orchestrator resumes the same
> agent with "next stage". One code review and one security audit run at the end, not per stage.

**Goal:** Taps react on the next frame; History opens and filters without long commits.

**Architecture:** Shared choice controls show the selection locally and call `onChange` one frame later; hidden tabs
render inside React `Activity` through expo-router's `activityEnabled`; History renders through FlashList with
recycled rows.

**Tech Stack:** Expo SDK 58, RN 0.88 (New Arch), React 19.3, React Compiler, Reanimated 4.7, RNGH 3.3,
NativeWind 4, `@shopify/flash-list` ~2.3.2, Jest + RNTL 14.

**Spec:** `docs/superpowers/specs/2026-12-04-performance-2-design.md`

## Global Constraints

- Never run the phone, emulator, `adb` or a native build. The user checks screens by hand with hot reload.
- No whole-app or screen tests: never render the tab layout, a route screen or use `renderRouter`.
- During a stage run only the test files you touched plus `npx tsc --noEmit`. Full suite and lint run at the end.
- No `useDeferredValue` / `startTransition` anywhere (FlashList #2527).
- React Compiler is on: no manual `useMemo`/`useCallback` for render performance, no eslint suppressions.
- Every `Text` keeps `font-sans`; colours via `useScheme()`, never `useColorScheme()`.
- Do not install dependencies; the orchestrator installs FlashList before Stage 3.
- One commit per stage, on `feat/perf-2`. End each report with a "Check by hand" list.

## Review Focus

- Rapid taps on two chips within one frame: the last tap wins for both indicator and `onChange` (only the last value
  is delivered, or both in order ending with the last; never a stale value after the newest).
- Parent rejects or overrides the change (Settings ignores taps during `op`, theme reveal ignores a second tap):
  `picked` must snap back to `value` when the parent does not adopt it.
- A recycled History row that was swiped or collapsing must render at rest for its new entry.
- Switching tabs away and back (Activity hide/show) must not replay the Dashboard entrance, lose History's filter or
  leave a `restored` row flag stuck.
- Rapid tab tapping while History mounts its first list must not throw (FlashList recycler).

---

### Stage 0: Temporary instrumentation (removed before the PR)

**Files:**
- Create: `src/debug/perf.tsx`
- Modify: `src/app/(tabs)/_layout.tsx`, `src/components/ChoiceGroup.tsx`, `src/components/RangeTabs.tsx`,
  `src/components/NavigationBar.tsx`

**Interfaces:**
- Produces: `mark(label: string): void` (`console.log` with `performance.now()` rounded to 0.1 ms);
  `Prof({ id, children }: { id: string; children: ReactNode })` wrapping React `Profiler`, logging
  `[prof] ${id} ${phase} ${actualDuration.toFixed(1)}ms` for commits over 4 ms.

- [ ] Write `src/debug/perf.tsx`.
- [ ] Wrap `<Tabs>` in `<Prof id="tabs">`; pass `screenLayout={({ children, route }) => <Prof id={`screen:${route.name}`}>{children}</Prof>}` to `<Tabs>`.
- [ ] `mark(`choice:${label}`)` first thing in ChoiceGroup item press, `mark(`tabs:${label}`)` in RangeTabs press,
  `mark(`nav:${d.name}`)` in NavigationBar `press`.
- [ ] `npx tsc --noEmit` passes. Commit: `temp: perf instrumentation (revert before merge)`.

### Stage 1: Instant feedback in ChoiceGroup and RangeTabs

**Files:**
- Modify: `src/components/ChoiceGroup.tsx`, `src/components/RangeTabs.tsx`
- Test: `src/components/__tests__/ChoiceGroup.test.tsx`, `src/components/__tests__/RangeTabs.test.tsx`, and any form
  test that presses a chip/tab and expects the result synchronously (`src/features/log/__tests__/LogForm*.test.tsx`,
  `src/features/goal/__tests__/GoalForm*.test.tsx`; find them with grep): switch those to `waitFor` / `findBy*`.

**Interfaces:**
- Props unchanged. Behaviour: on press, `picked` = item value at once (indicator, label colours, `checked`/`selected`
  read `picked`); `onChange(value, origin)` (ChoiceGroup) / `onChange(value)` (RangeTabs) called inside
  `requestAnimationFrame`. When the `value` prop changes, `picked` follows it (state adjusted during render, as in
  `useHistoryDeletes`). If the parent does not adopt the value (Settings ignores taps during `op` or a running theme
  reveal; the theme applies asynchronously after its snapshot), `picked` returns to `value` 1000 ms after `onChange`
  unless `value` changed meanwhile. Mark it `// shortcut: fixed 1 s wait for async parents, upgrade if a parent needs longer`.
  Pressing the item that is already `picked` does nothing new.

- [ ] **Write failing tests** (both components):
  - `marks the pressed item selected before onChange runs`: press "Yesterday"; immediately
    `getByRole('radio', { name: 'Yesterday', checked: true })` (RangeTabs: `tab`, `selected: true`) and
    `expect(onChange).not.toHaveBeenCalled()`; then `await waitFor(() => expect(onChange).toHaveBeenCalledWith('yesterday', expect.any(Function)))`.
  - `follows an outside value change`: rerender with `value="other"` → "Other date" checked.
  - `snaps back when the parent keeps its value`: fake timers, `onChange` is a no-op, press "Yesterday"; after the
    frame "Yesterday" is still checked; after 1000 ms "Today" is checked again.
  - `keeps the pick when the parent adopts it late`: parent rerenders with `value="yesterday"` 500 ms after
    `onChange`; at 1000 ms "Yesterday" stays checked.
  - `last of two quick taps wins`: press "Yesterday" then "Other date" in the same tick; after the frame the last
    `onChange` call is `'other'` and "Other date" is checked.
  - Update `selects on press` to `waitFor`.
- [ ] Run: `npx jest src/components/__tests__/ChoiceGroup.test.tsx src/components/__tests__/RangeTabs.test.tsx` → FAIL.
- [ ] Implement in both components. Cancel a pending frame on a newer press (`cancelAnimationFrame`) and on unmount.
- [ ] Run the two files plus the form tests you changed → PASS. `npx tsc --noEmit` → no errors.
- [ ] Commit: `perf: choice controls show the tap at once and report it a frame later`.

Check by hand: History chips, Settings Theme (reveal still sweeps, chip already selected) and Units, Log sheet type
tabs and date chips, Goal direction, Steps/Waist range tabs.

### Stage 2: Hidden tabs render inside Activity

**Files:**
- Modify: `src/app/(tabs)/_layout.tsx` (`<Tabs activityEnabled ...>`)
- Modify only if an effect breaks on hide/show: `src/app/(tabs)/index.tsx` (effects at lines ~84, ~117, ~141),
  `src/app/(tabs)/settings.tsx` (~117), `src/app/(tabs)/history.tsx`, `src/features/history/useHistoryDeletes.ts`,
  dashboard cards under `src/features/dashboard/`.

**Interfaces:**
- Background (verified in `node_modules/expo-router/build`): `activityEnabled` is a navigator prop
  (`react-navigation/core/types.d.ts:24`); JS `Tabs` uses `activityDefaultThreshold: 1` (`layouts/TabsClient.js:80`);
  the unfocused screen renders in `<Activity mode="hidden">` (`views/NavigationAwareActivity.js`). Hidden = state
  kept, effects cleaned up on hide and run again on show, updates rendered at idle priority.

- [ ] Read every `useEffect` / `useLayoutEffect` in the three tab screens and the components they mount
  (dashboard cards, `useHistoryDeletes`, chart, backup). List each one that assumes it runs once per mount. Known
  candidates: Dashboard cold-start entrance; `useHistoryDeletes` timer cleanup (cleared timers must not leave a
  `restored` key in the set forever); History `slow` timer and `scrolled` reset.
- [ ] Fix each listed effect so hide/show behaves like before (e.g. a ref that remembers the entrance already played;
  clear `restored` in the cleanup). Add a unit test only where a hook is already tested (`useHistoryDeletes.test.ts`:
  `unmount cleanup leaves no restored flag` or equivalent).
- [ ] Add `activityEnabled` to `<Tabs>`.
- [ ] Run the touched test files → PASS. `npx tsc --noEmit` → no errors.
- [ ] Commit: `perf: hidden tabs render inside React Activity`.

Check by hand: switch Dashboard → History → Settings → back (no replayed entrance, History keeps filter and scroll,
charts correct); Theme and Units change, then open History and Dashboard; delete + Undo in History, switch tab
during the Undo window and come back.

### Stage 3: FlashList for History

Precondition: the orchestrator has run `npx expo install @shopify/flash-list` and the user confirmed the app opens.

**Files:**
- Modify: `src/app/(tabs)/history.tsx`, `src/components/SwipeRow.tsx` (`SwipeRow`, `Collapsible`),
  `src/features/history/HistoryRow.tsx` (pass a reset key if needed)
- Test: `src/components/__tests__/SwipeRow.test.tsx`, `src/features/history/__tests__/HistoryRow.test.tsx`

**Interfaces:**
- `Collapsible` and `SwipeRow` gain `resetKey?: string | number`; when it changes they return to rest at once
  (`x` 0, `armed` false, `slot` 0, `open` 1, `fade` 1, `focused` false; `Collapsible` keeps its measured `height`).
  `HistoryRow` passes `entry.id`; History passes the month key to the month header's `Collapsible`.
- FlashList usage in `history.tsx`: `data={items}`, `keyExtractor={(i) => i.key}`, `getItemType={(i) => i.kind}`,
  `stickyHeaderIndices={stickyIndices}`, Reanimated scroll handler as today (wrap with
  `Animated.createAnimatedComponent(FlashList)` if `onScroll` needs it), `listRef.current?.scrollToOffset({ offset: 0, animated: false })`
  on filter change kept. Check FlashList 2.3.2 types in `node_modules/@shopify/flash-list` for exact prop names.

- [ ] **Write failing tests:** `SwipeRow` — `returns to rest when resetKey changes` (render with `resetKey={1}`,
  set `leaving`, rerender `leaving={false} resetKey={2}`: no `focus-ring`, row pressable, `onDelete` not called);
  `Collapsible` — `opens at once for a new resetKey after leaving`. Assert through what the tests already read
  (testIDs, props of mocked animated styles if the file already does that).
- [ ] Run: `npx jest src/components/__tests__/SwipeRow.test.tsx` → FAIL.
- [ ] Implement `resetKey` in `Collapsible` / `SwipeRow`; pass it from `HistoryRow` and the month header.
- [ ] Replace `Animated.FlatList` with FlashList. Delete `getItemLayout`, `offsets`, `measured`, `rowHeight`,
  `headerHeight` and their off-screen samples; keep `listWidth` and the `lineNeed` sample (`stacked`). Drop
  `windowSize` / `initialNumToRender` / `maxToRenderPerBatch`.
- [ ] First open: render `<Skeleton />` on the first render after data is ready, mount the list on the next frame
  (a `listReady` state set in a `requestAnimationFrame` effect, once per mount). Keep the existing 200 ms loading
  skeleton for slow loads. Filter switches never show the skeleton.
- [ ] Run SwipeRow + HistoryRow tests → PASS. `npx tsc --noEmit` → no errors.
- [ ] Commit: `perf: History list on FlashList with recycled rows`.

Check by hand: first open (skeleton one frame, then list), each chip, scroll a long way and back, sticky month headers,
swipe-delete + Undo (also on rows reached by scrolling), edit from a row and focus return, TalkBack "Delete entry",
large font (`stacked`), rapid chip taps, rapid tab taps while History opens.

### End (orchestrator)

- [ ] `code-reviewer` on `main..feat/perf-2` with the spec and this plan; findings to the same implementer; re-check.
- [ ] `security-auditer` on the same range.
- [ ] Revert the Stage 0 commit; `npm test`, `npx tsc --noEmit`, `npx expo lint` all pass.
- [ ] Update `CLAUDE.md` (FlashList in History, `activityEnabled` tabs, one-frame `onChange` in choice controls,
  Activity-safe effects); `graphify update .` (and `--update` for docs). Commit.
