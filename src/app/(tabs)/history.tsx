import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState, type ReactElement, type Ref } from 'react';
import { Text, View, type HostInstance } from 'react-native';
import { schemeValue } from '@/hooks/useScheme';
import Animated, {
  FadeOut,
  interpolateColor,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { FlashList, type FlashListProps, type FlashListRef } from '@shopify/flash-list';
import { Button } from '@/components/Button';
import { ChoiceGroup } from '@/components/ChoiceGroup';
import { DataError } from '@/components/DataError';
import { IconButton } from '@/components/IconButton';
import { TopAppBar } from '@/components/TopAppBar';
import type { Measurement, MetricType } from '@/db/measurements';
import { HistoryRow } from '@/features/history/HistoryRow';
import { RowCell, RowMotion } from '@/features/history/RowCell';
import { useHistoryDeletes, type DeleteVia } from '@/features/history/useHistoryDeletes';
import { usePending } from '@/features/history/usePending';
import { LogSheet } from '@/features/log/LogSheet';
import { useUnits } from '@/hooks/usePreferences';
import { useToday } from '@/hooks/useToday';
import { useTrackerData } from '@/hooks/useTrackerData';
import { historyDaySpoken } from '@/lib/dates';
import { buildHistory, filterAnnouncement, type HistoryFilter, type HistoryItem } from '@/lib/history';
import type { RowMotionCause } from '@/lib/rowMotion';
import type { SaveOutcome } from '@/lib/saveOutcome';
import { spokenValue } from '@/lib/units';
import { delays } from '@/motion/choreography';
import { fadeIn, fadeOut } from '@/motion/transitions';
import { spring } from '@/motion/springs';
import { colors, motion } from '@/theme/tokens';
import { announce, focusElement } from '@/ui/a11y';
import { Overlay, useSnackbar } from '@/ui/overlay';
import { mark } from '@/debug/perf';

const FILTERS: { value: HistoryFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'weight', label: 'Weight' },
  { value: 'waist', label: 'Waist' },
  { value: 'steps', label: 'Steps' },
];
const LABEL: Record<MetricType, string> = { weight: 'Weight', waist: 'Waist', steps: 'Steps' };
const EMPTY: Record<HistoryFilter, { title: string; body: string; action: string }> = {
  all: { title: 'No entries yet', body: 'Everything you log shows up here, newest first.', action: 'Log entry' },
  weight: { title: 'No weight entries yet', body: 'Log weight to see it here.', action: 'Log weight' },
  waist: { title: 'No waist entries yet', body: 'Measure once a week to see your waist trend.', action: 'Log waist' },
  steps: { title: 'No steps logged yet', body: 'Log steps to see them here.', action: 'Log steps' },
};
// Worst-case first line (history.md §9): when it no longer fits, every row puts its date under the type.
const WIDEST = { value: '100,000', unit: 'steps', date: 'Wed 30 Sept 2025' };
// The Reanimated scroll handler needs the animated wrapper; its typing loses the item type, so restore it.
// history.md §8 row 10: the empty state fades in about 300 ms after a delete empties the list.
const EMPTY_DELAY = 300;

const AnimatedFlashList = Animated.createAnimatedComponent(FlashList) as unknown as <T>(
  props: Omit<FlashListProps<T>, 'onScroll'> & { onScroll: ReturnType<typeof useAnimatedScrollHandler>; ref?: Ref<FlashListRef<T>> },
) => ReactElement;

type LogState = { open: boolean; mode: 'new' | 'edit'; type: MetricType; date?: string; from: number | null; n: number };

export default function History() {
  const db = useSQLiteContext();
  const today = useToday();
  const units = useUnits();
  const { status, entries, targetSteps, reload } = useTrackerData();
  const { showSnack, hideSnack } = useSnackbar();
  const listRef = useRef<FlashListRef<HistoryItem>>(null);
  // A delete or an Undo changes the list while `rowMotion` is set: the cells slide and fade (RowCell, DESIGN.md §5.22).
  // Switching a filter never sets it, so those changes stay instant.
  const [rowMotion, setRowMotion] = useState<RowMotionCause | null>(null);
  // Resolves two frames after the cells have rendered with the motion props. FlashList keeps a removed row's
  // cell (and so its exit animation) only while recycling is off, and switches recycling back on after every
  // commit (scrolls included), so it is armed here, right before the list changes.
  const armMotion = (cause: RowMotionCause) =>
    new Promise<void>((resolve) => {
      setRowMotion(cause);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          listRef.current?.prepareForLayoutAnimationRender();
          resolve();
        }),
      );
    });
  useEffect(() => {
    if (!rowMotion) return;
    // An Undo reaches the list a database round trip later, after commits that reset the flag: arm it again
    // after each commit until the motion has played. Filter switches clear `rowMotion` first (chooseFilter).
    listRef.current?.prepareForLayoutAnimationRender();
    const t = setTimeout(() => setRowMotion(null), 1000);
    return () => clearTimeout(t);
  });
  // The list never shows rows being deleted: they leave at once, the cells below slide up.
  const deletes = useHistoryDeletes({ db, entries, reload, units, today, showSnack, onMotion: armMotion });
  const { leaving } = deletes;

  // In memory only: the tab screen stays mounted across tab switches; a cold start shows All (history.md §4).
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const pending = usePending(filter);

  const scrolled = useSharedValue(false);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrolled.set(e.contentOffset.y > 0);
  });
  // The chip row is part of the header block and changes fill with the app bar (§5.3).
  const fill = useDerivedValue(() => withSpring(scrolled.get() ? 1 : 0, spring('effectsDefault')));
  const chipsStyle = useAnimatedStyle(() => {
    const c = colors[schemeValue.get()];
    return { backgroundColor: interpolateColor(fill.get(), [0, 1], [c.bg, c.surface]) };
  });

  const [fadeEmpty, setFadeEmpty] = useState(false);

  // First open: the skeleton shows for one frame, then the list mounts (the mount blocks JS for a few hundred ms).
  const [listReady, setListReady] = useState(false);
  useEffect(() => {
    if (listReady) {
      mark('history:list');
      return;
    }
    mark('history:skeleton');
    const f = requestAnimationFrame(() => setListReady(true));
    return () => cancelAnimationFrame(f);
  }, [listReady]);

  // FlashList mounts empty and draws its first rows a few hundred ms later: the skeleton stays on top until then
  // and fades out (§5.16). Later filter switches never show it.
  const [drawn, setDrawn] = useState(false);

  // The list is capped at 640 dp; the one-line fit is measured once from an off-screen sample (history.md §3).
  const [listWidth, setListWidth] = useState(0);
  const [lineNeed, setLineNeed] = useState(0);
  // Built after the last hook above it and before the next one: the compiler cannot memoize a value whose
  // use spans a hook call, and these loops read `items`.
  const { items, stickyIndices, rowCount } = buildHistory(deletes.remaining, filter, targetSteps);
  // Row text spans the list width minus 8 dp inset and 8 dp padding on each side.
  const stacked = listWidth > 0 && lineNeed > listWidth - 32;

  // Focus targets: rows by id, the `+`, the empty-state title.
  const rowRefs = useRef(new Map<number, HostInstance>());
  const addRef = useRef<HostInstance>(null);
  const focusAdd = useRef(false);
  // Set by a "Delete entry" action that empties the list; the empty title takes focus when it mounts (§10).
  const focusEmpty = useRef(false);
  const emptyTitleRef = (r: HostInstance | null) => {
    if (!r || !focusEmpty.current) return;
    focusEmpty.current = false;
    focusElement({ current: r });
  };

  // A list that is not shown is not scrolled: the header block returns to bg (§5.3).
  const listShown = status === 'ready' && rowCount > 0;
  useEffect(() => {
    if (!listShown) scrolled.set(false);
  }, [listShown, scrolled]);

  const [log, setLog] = useState<LogState>({ open: false, mode: 'new', type: 'weight', from: null, n: 0 });
  // Opening any sheet ends the Undo window (DESIGN.md §5.13).
  const openNew = (type: MetricType) => {
    hideSnack();
    setLog((l) => ({ open: true, mode: 'new', type, from: null, n: l.n + 1 }));
  };
  const openEdit = (entry: Measurement) => {
    if (leaving.has(entry.id)) return; // a row on its way out cannot be edited
    hideSnack();
    setLog((l) => ({ open: true, mode: 'edit', type: entry.type, date: entry.date, from: entry.id, n: l.n + 1 }));
  };
  const closeLog = () => setLog((l) => ({ ...l, open: false }));
  // Back to the row that opened the sheet if it is still in place; otherwise the `+` (§10).
  const returnFocus = () => {
    const row = log.from !== null && !focusAdd.current ? rowRefs.current.get(log.from) : undefined;
    focusAdd.current = false;
    focusElement({ current: row ?? addRef.current });
  };

  const chooseFilter = (f: HistoryFilter) => {
    if (f === filter) {
      pending.cancel(); // a press on another chip may have started the pending treatment
      return;
    }
    if (rowMotion) {
      // Right after a delete or an Undo FlashList still has recycling off, which would remount every cell for
      // this switch. End the motion and let one commit turn recycling back on first.
      setRowMotion(null);
      requestAnimationFrame(() => applyFilter(f));
      return;
    }
    applyFilter(f);
  };
  const applyFilter = (f: HistoryFilter) => {
    setFilter(f);
    setFadeEmpty(false); // only a delete fades the empty state in (§8 row 10)
    // Same frame, no animation: a scanning control (§8).
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
    scrolled.set(false);
    announce(filterAnnouncement(f, buildHistory(deletes.remaining, f, targetSteps).rowCount));
  };

  // The row that will fill the deleted row's slot: next row, else previous (§10).
  const neighbour = (id: number): number | null => {
    const at = items.findIndex((i) => i.kind === 'row' && i.entry.id === id);
    const ok = (i: HistoryItem | undefined) => i?.kind === 'row' && i.entry.id !== id && !leaving.has(i.entry.id);
    const next = items.slice(at + 1).find(ok) ?? items.slice(0, at).reverse().find(ok);
    return next?.kind === 'row' ? next.entry.id : null;
  };

  const remove = async (row: Measurement, via: DeleteVia) => {
    const next = via === 'action' ? neighbour(row.id) : null;
    focusEmpty.current = via === 'action' && next === null;
    setFadeEmpty(true);
    const ok = await deletes.remove(row, via);
    // An emptied list has mounted (and focused) its title by now; on failure or Undo the flag must not linger.
    focusEmpty.current = false;
    // The neighbour row is already on screen.
    if (ok && next !== null) focusElement({ current: rowRefs.current.get(next) ?? null });
  };

  const onSaved = (outcome: SaveOutcome, { type, date, value }: { type: MetricType; date: string; value: number }) => {
    closeLog();
    reload();
    // A value-only edit changes the row in place: no snackbar, announced only (§8).
    if (log.mode === 'edit' && outcome.op === 'upsert') {
      if (date === today) announce(outcome.announcement ?? '');
      else {
        const day = historyDaySpoken(date, today);
        announce(`${LABEL[type]} updated: ${spokenValue(type, value, units)} for ${day === 'Yesterday' ? 'yesterday' : day}.`);
      }
      return;
    }
    focusAdd.current = true;
    if (outcome.snackbar) showSnack(outcome.snackbar, undefined, delays('sheet', false).snackbar);
    if (outcome.announcement) announce(outcome.announcement);
  };

  const onDeleted = (row: Measurement) => {
    closeLog();
    focusAdd.current = true;
    remove(row, 'sheet');
  };

  const empty = EMPTY[filter];

  return (
    <View className="flex-1 bg-bg">
      <View className="flex-1" importantForAccessibility={log.open ? 'no-hide-descendants' : 'auto'}>
        <TopAppBar
          scrolled={scrolled}
          leading={
            <Text role="heading" className="font-sans text-title-lg font-semibold text-text">
              History
            </Text>
          }
          trailing={
            <IconButton
              ref={addRef}
              icon="plus"
              label="Log entry"
              onPress={() => openNew(filter === 'all' ? 'weight' : filter)}
            />
          }
        />
        <Animated.View style={chipsStyle}>
          <View className="w-full max-w-[640px] self-center px-4 pb-2">
            <ChoiceGroup
              variant="hug"
              label="Filter entries"
              items={FILTERS}
              value={filter}
              onPick={(f) => {
                if (f !== filter) pending.start();
              }}
              onChange={chooseFilter}
            />
          </View>
          {/* Working line at the foot of the chip row: always mounted, shown by the UI thread only. */}
          <Animated.View
            pointerEvents="none"
            importantForAccessibility="no-hide-descendants"
            onLayout={(e) => pending.trackWidth.set(e.nativeEvent.layout.width)}
            className="absolute bottom-0 left-4 right-4 h-0.5 overflow-hidden rounded-full bg-line"
            style={pending.lineStyle}
          >
            <Animated.View className="h-full rounded-full bg-accent-on-container" style={pending.segmentStyle} />
          </Animated.View>
        </Animated.View>
        {!listReady ? (
          <Skeleton />
        ) : status === 'error' ? (
          <DataError title="Couldn't load your entries" onRetry={reload} />
        ) : (
          <Animated.View className="flex-1" style={pending.contentStyle}>
            {status === 'loading' ? (
              <Skeleton />
            ) : rowCount === 0 ? (
            <Animated.View
              key={filter}
              entering={fadeEmpty ? fadeIn(EMPTY_DELAY) : undefined}
              className="flex-1 items-center justify-center gap-y-3 px-8"
            >
              <View importantForAccessibility="no-hide-descendants" className="mb-2 w-[120px] flex-row items-center">
                <View className="h-0.5 flex-1 rounded-full bg-line" />
                <View className="h-[10px] w-[10px] rounded-full bg-now-dot" />
              </View>
              <Text ref={emptyTitleRef} role="heading" className="text-center font-sans text-title font-semibold text-text">
                {empty.title}
              </Text>
              <Text className="text-center font-sans text-body-sm font-normal text-text-secondary">{empty.body}</Text>
              <Button
                variant={filter === 'all' ? 'filled' : 'tonal'}
                label={empty.action}
                onPress={() => openNew(filter === 'all' ? 'weight' : filter)}
              />
            </Animated.View>
            ) : (
            <Animated.View
              // The last row of a filter fades out before the empty state fades in (history.md §8 rows 5 and 10).
              exiting={rowMotion === 'delete' ? fadeOut(motion.delayFollow) : undefined}
              className="flex-1"
            >
              <View className="w-full max-w-[640px] flex-1 self-center">
                <RowMotion value={rowMotion}>
                <AnimatedFlashList
                  ref={listRef}
                  data={items}
                  keyExtractor={(item: HistoryItem) => item.key}
                  getItemType={(item: HistoryItem) => item.kind}
                  extraData={{ stacked, units, today }}
                  stickyHeaderIndices={stickyIndices}
                  CellRendererComponent={RowCell}
                  onScroll={onScroll}
                  onLoad={() => setDrawn(true)}
                  // The navigation bar below absorbs the bottom inset.
                  contentContainerStyle={{ paddingHorizontal: 8, paddingBottom: 48 }}
                  renderItem={({ item }) =>
                  item.kind === 'month' ? (
                    <MonthHeader label={item.label} />
                  ) : (
                    <HistoryRow
                      ref={(r: HostInstance | null) => {
                        if (r) rowRefs.current.set(item.entry.id, r);
                        else rowRefs.current.delete(item.entry.id);
                      }}
                      entry={item.entry}
                      goalHit={item.goalHit}
                      units={units}
                      today={today}
                      stacked={stacked}
                      onPress={openEdit}
                      onDelete={remove}
                    />
                  )
                }
                />
                </RowMotion>
              </View>
            </Animated.View>
            )}
            {status === 'ready' && rowCount > 0 && !drawn && (
              <Animated.View exiting={FadeOut.duration(motion.durQuick)} pointerEvents="none" className="absolute inset-0 bg-bg">
                <Skeleton />
              </Animated.View>
            )}
          </Animated.View>
        )}
      </View>
      {/* Off-screen measures, mounted with the skeleton so `stacked` is right on the first list commit: the list
          width (capped at 640 dp) and the one-line fit sample. */}
      <View
        pointerEvents="none"
        importantForAccessibility="no-hide-descendants"
        className="absolute left-0 top-0 h-0 w-full max-w-[640px]"
        onLayout={(e) => setListWidth(e.nativeEvent.layout.width)}
      />
      <View
        pointerEvents="none"
        importantForAccessibility="no-hide-descendants"
        className="absolute left-0 top-0 opacity-0"
      >
        <View className="absolute left-0 top-0 flex-row" style={{ width: 10000 }}>
          <View className="flex-row items-center gap-x-4" onLayout={(e) => setLineNeed(e.nativeEvent.layout.width)}>
            <View className="flex-row items-center">
              <Text className="font-sans text-title font-semibold" style={{ fontVariant: ['tabular-nums'] }}>
                {WIDEST.value}
              </Text>
              <Text className="ml-0.5 font-sans text-body-sm font-semibold">{WIDEST.unit}</Text>
              <View className="ml-1 h-4 w-4" />
            </View>
            <Text className="font-sans text-body-sm font-normal" style={{ fontVariant: ['tabular-nums'] }}>
              {WIDEST.date}
            </Text>
          </View>
        </View>
      </View>
      <Overlay modal={log.open}>
        <LogSheet
          key={log.n}
          open={log.open}
          mode={log.mode}
          type={log.type}
          editDate={log.mode === 'edit' ? log.date : undefined}
          today={today}
          entries={entries}
          db={db}
          units={units}
          onDismiss={closeLog}
          onClosed={returnFocus}
          onSaved={onSaved}
          onDeleted={onDeleted}
        />
      </Overlay>
    </View>
  );
}

// Sticky month header (history.md §3): opaque bg so rows scroll under it.
function MonthHeader({ label }: { label: string }) {
  return (
    <View className="min-h-10 justify-center bg-bg px-2">
      <Text role="heading" className="font-sans text-caption font-normal text-text-secondary">
        {label}
      </Text>
    </View>
  );
}

// First open (until the list has drawn its first rows) and while the data has not loaded (DESIGN.md §5.16: static blocks, no shimmer).
function Skeleton() {
  return (
    <View importantForAccessibility="no-hide-descendants" className="w-full max-w-[640px] self-center px-4">
      <View className="h-10 justify-center">
        <View className="h-3 w-[120px] rounded-full bg-surface-sunken" />
      </View>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <View key={i} className="h-[72px] flex-row items-center justify-between">
          <View className="gap-y-2">
            <View className="h-5 w-[96px] rounded-full bg-surface-sunken" />
            <View className="h-[14px] w-[56px] rounded-full bg-surface-sunken" />
          </View>
          <View className="h-[14px] w-[72px] rounded-full bg-surface-sunken" />
        </View>
      ))}
    </View>
  );
}
