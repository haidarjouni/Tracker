import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';
import { Text, View, type HostInstance } from 'react-native';
import { useScheme } from '@/hooks/useScheme';
import Animated, {
  FadeIn,
  interpolateColor,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { Button } from '@/components/Button';
import { ChoiceGroup } from '@/components/ChoiceGroup';
import { DataError } from '@/components/DataError';
import { IconButton } from '@/components/IconButton';
import { Collapsible } from '@/components/SwipeRow';
import { TopAppBar } from '@/components/TopAppBar';
import type { Measurement, MetricType } from '@/db/measurements';
import { HistoryRow } from '@/features/history/HistoryRow';
import { useHistoryDeletes, type DeleteVia } from '@/features/history/useHistoryDeletes';
import { usePending } from '@/features/history/usePending';
import { LogSheet } from '@/features/log/LogSheet';
import { useUnits } from '@/hooks/usePreferences';
import { useToday } from '@/hooks/useToday';
import { useTrackerData } from '@/hooks/useTrackerData';
import { historyDaySpoken } from '@/lib/dates';
import { buildHistory, filterAnnouncement, type HistoryFilter, type HistoryItem } from '@/lib/history';
import type { SaveOutcome } from '@/lib/saveOutcome';
import { spokenValue } from '@/lib/units';
import { delays } from '@/motion/choreography';
import { fadeIn } from '@/motion/transitions';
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
const SAMPLE: Measurement = { id: -1, type: 'weight', date: '2026-01-01', value: 82.4, created_at: '' };

type LogState = { open: boolean; mode: 'new' | 'edit'; type: MetricType; date?: string; from: number | null; n: number };

export default function History() {
  const c = colors[useScheme()];
  const db = useSQLiteContext();
  const today = useToday();
  const units = useUnits();
  const { status, entries, targetSteps, reload } = useTrackerData();
  const { showSnack, hideSnack } = useSnackbar();
  // Rows being deleted collapse first; `visible` keeps them until then, `remaining` never counts them.
  const deletes = useHistoryDeletes({ db, entries, reload, units, today, showSnack });
  const { leaving, restored } = deletes;

  // In memory only: the tab screen stays mounted across tab switches; a cold start shows All (history.md §4).
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const pending = usePending(filter);

  const listRef = useAnimatedRef<Animated.FlatList<HistoryItem>>();
  const scrolled = useSharedValue(false);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrolled.set(e.contentOffset.y > 0);
  });
  // The chip row is part of the header block and changes fill with the app bar (§5.3).
  const fill = useDerivedValue(() => withSpring(scrolled.get() ? 1 : 0, spring('effectsDefault')));
  const chipsStyle = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(fill.get(), [0, 1], [c.bg, c.surface]) }));

  const [fadeEmpty, setFadeEmpty] = useState(false);
  const restoredMonths = new Set([...restored].map((k) => `m:${k.split(':')[1].slice(0, 7)}`));

  // First open: the skeleton paints first, the list mounts a frame later. A hide before the frame fires cancels it
  // and the next show schedules it again; once ready, Activity keeps it ready.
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

  // The first list fades in after the skeleton (§5.16); later list mounts (filter switches) stay instant.
  const [fadeList, setFadeList] = useState(true);
  useEffect(() => {
    if (!listReady) return;
    const t = setTimeout(() => setFadeList(false), 600);
    return () => clearTimeout(t);
  }, [listReady]);

  // Fixed heights per font scale, measured once from off-screen samples (history.md §3).
  const [listWidth, setListWidth] = useState(0);
  const [lineNeed, setLineNeed] = useState(0);
  const [rowHeight, setRowHeight] = useState(0);
  const [headerHeight, setHeaderHeight] = useState(0);
  // Built after the last hook above it and before the next one: the compiler cannot memoize a value whose
  // use spans a hook call, and these loops read `items`.
  const { items, stickyIndices, rowCount } = buildHistory(deletes.visible, filter, targetSteps);
  // Row text spans the list width minus 8 dp inset and 8 dp padding on each side.
  const stacked = listWidth > 0 && lineNeed > listWidth - 32;
  const offsets: number[] = [];
  let y = 0;
  for (const item of items) {
    offsets.push(y);
    y += item.kind === 'month' ? headerHeight : rowHeight;
  }
  const measured = listWidth > 0 && rowHeight > 0 && headerHeight > 0;

  // A month header collapses with its last row (§8 row 6).
  const monthLeaving = new Map<string, boolean>();
  for (const item of items) {
    if (item.kind !== 'row') continue;
    const m = `m:${item.entry.date.slice(0, 7)}`;
    monthLeaving.set(m, (monthLeaving.get(m) ?? true) && leaving.has(item.entry.id));
  }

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
    if (f === filter) return;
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
              entering={fadeEmpty ? fadeIn(0) : undefined}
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
            <Animated.View entering={fadeList ? FadeIn.duration(motion.durQuick) : undefined} className="flex-1">
              <Animated.FlatList
                ref={listRef}
                data={items}
                keyExtractor={(item) => item.key}
                stickyHeaderIndices={stickyIndices}
                windowSize={5}
                initialNumToRender={12}
                maxToRenderPerBatch={8}
                onScroll={onScroll}
                onLayout={(e) => setListWidth(e.nativeEvent.layout.width)}
                getItemLayout={
                  measured
                    ? (_, index) => ({
                        length: items[index].kind === 'month' ? headerHeight : rowHeight,
                        offset: offsets[index],
                        index,
                      })
                    : undefined
                }
                className="w-full max-w-[640px] self-center"
                // The navigation bar below absorbs the bottom inset.
                contentContainerClassName="px-2 pb-12"
                renderItem={({ item }) =>
                  item.kind === 'month' ? (
                    <Collapsible
                      leaving={monthLeaving.get(item.key) ?? false}
                      entering={restoredMonths.has(item.key)}
                    >
                      <MonthHeader label={item.label} />
                    </Collapsible>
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
                      leaving={leaving.has(item.entry.id)}
                      entering={restored.has(`${item.entry.type}:${item.entry.date}`)}
                      onPress={openEdit}
                      onDelete={remove}
                    />
                  )
                }
              />
            </Animated.View>
            )}
          </Animated.View>
        )}
      </View>
      {/* Off-screen samples for the fixed row and header heights and the one-line fit. */}
      {listReady && (
        <View
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
          className="absolute left-0 top-0 opacity-0"
          style={{ width: Math.max(listWidth - 16, 1) }}
        >
          <View onLayout={(e) => setRowHeight(e.nativeEvent.layout.height)}>
            <HistoryRow
              entry={SAMPLE}
              goalHit={false}
              units={units}
              today={today}
              stacked={stacked}
              leaving={false}
              onPress={() => {}}
              onDelete={() => {}}
            />
          </View>
          <View onLayout={(e) => setHeaderHeight(e.nativeEvent.layout.height)}>
            <MonthHeader label="December 2026" />
          </View>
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
      )}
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

// Shown only if the first read takes over 200 ms (DESIGN.md §5.16: static blocks, no shimmer).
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
