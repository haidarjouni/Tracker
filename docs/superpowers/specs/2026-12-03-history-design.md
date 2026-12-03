# History tab design

## Intent

The v1 spec promises a History screen: every entry, newest first, filter by type, tap to edit, delete. Until now past entries could only be overwritten by backdating. History is where the user fixes a typo, fills a missed day or removes a wrong entry. It is a scanning tool used occasionally, so it must be fast and plain.

Screen spec: `design/pages/history.md`. New component: `design/DESIGN.md` §5.22 (swipe-to-delete row), constants in §4.3 / §4.11.

## Decisions (user, 2026-12-03)

- Delete has two paths: row tap → log sheet edit → "Delete entry" → confirm dialog (existing), and swipe-to-delete on rows.
- Swipe: full swipe past the delete point deletes at once, row collapses, snackbar with Undo. No dialog.
- History delete snackbar names the entry ("Weight deleted: 82.4 kg for Mon 30 Nov"); the Dashboard keeps "Entry deleted".
- Filter: type chips only, All · Weight · Waist · Steps, default All, in memory only.
- No extras: no change-vs-previous, no jump-to-date, no month summary.
- Design spec approved as written by the ui-ux-designer.

## Orchestrator calls

- Route `src/app/(tabs)/history.tsx`, tab between Dashboard and Settings, Feather `list`.
- `+` opens the log sheet in new mode with type = active filter (Weight when All); row tap opens edit for that row.
- Data from `useTrackerData()`; rows built in JS by a pure, tested `src/lib/history.ts`. No new SQL.
- Dashboard code is not touched (steps and waist worktrees edit it in parallel).

## Approaches (list engine)

- **Chosen: React Native `FlatList`** (Reanimated `Animated.FlatList` where needed) with month headers as items and `stickyHeaderIndices`. No new dependency, no native rebuild.
- Rejected: FlashList v2 (JS-only, `~2.3.2` for SDK 58, but row-delete animation only through experimental Android `LayoutAnimation`).
- Rejected: `SectionList` (sticky headers need `stickySectionHeadersEnabled` on Android; no documented layout-animation path).
- Swipe uses react-native-gesture-handler v3 (installed).

## Non-goals

Date-range filter, persisted filter, multi-select delete, swipe right, confirm dialog on swipe, charts on History.

## Risks

- `useTrackerData` re-reads all rows on every write; may lag near ~11,000 rows.
- Sticky headers together with a row collapse animation are unverified on Android; spec allows instant removal as fallback.
