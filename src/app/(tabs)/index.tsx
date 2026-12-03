import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';
import { View, useColorScheme, type HostInstance } from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { DataError } from '@/components/DataError';
import { IconButton } from '@/components/IconButton';
import { TopAppBar } from '@/components/TopAppBar';
import { upsertMeasurement, type Measurement, type MetricType } from '@/db/measurements';
import { saveGoal, saveWaistGoal } from '@/db/settings';
import { LogCard } from '@/features/dashboard/LogCard';
import { Rise } from '@/features/dashboard/Rise';
import { WaistCard } from '@/features/dashboard/WaistCard';
import { WaistPromptCard } from '@/features/dashboard/WaistPromptCard';
import { WeightCard } from '@/features/dashboard/WeightCard';
import { GoalSheet } from '@/features/goal/GoalSheet';
import { goalWords } from '@/features/goal/goalWords';
import { LogSheet } from '@/features/log/LogSheet';
import { useUnits } from '@/hooks/usePreferences';
import { useToday } from '@/hooks/useToday';
import { useTrackerData } from '@/hooks/useTrackerData';
import type { Goal, WaistGoal } from '@/lib/goal';
import type { SaveOutcome } from '@/lib/saveOutcome';
import { weightStats } from '@/lib/stats';
import type { Units } from '@/lib/units';
import { waistPrompt } from '@/lib/waist';
import { waistAfterSave, waistChangeEffect } from '@/lib/waistSave';
import { delays, type Cause } from '@/motion/choreography';
import { motion as tokens } from '@/theme/tokens';
import { announce, focusElement } from '@/ui/a11y';
import { Overlay, useSnackbar } from '@/ui/overlay';

const lockup = {
  dark: require('../../../assets/images/logo-horizontal-on-dark.png'),
  light: require('../../../assets/images/logo-horizontal-on-light.png'),
};
// PNG is 335 x 72 (3x); shown 24 dp tall.
const LOGO = { width: (335 / 72) * 24, height: 24 };

// The cold-start entrance plays once per process, not on a remount.
let entrancePlayed = false;

// A unit change re-renders values without motion (DESIGN.md §4.9), so motion belongs to the unit it was set in.
// `aboveChanged`: the log card or the waist prompt changed, so stats wait for it (delays()).
// `promptChanged`: the waist prompt appeared or left, so the cards below move with it.
type Motion = { cause: Cause; aboveChanged: boolean; promptChanged: boolean; today: string; units: Units };
type FocusTarget = 'add' | 'log' | 'edit' | 'goalMeta' | 'setGoal' | 'waistTitle' | 'waistLog' | 'waistMeta' | 'waistEdit';
type LogState = { open: boolean; mode: 'new' | 'edit'; type: MetricType; editDate?: string; n: number };

export default function Dashboard() {
  const scheme = useColorScheme() ?? 'dark';
  const db = useSQLiteContext();
  const today = useToday();
  const units = useUnits();
  const { status, entries: all, goal, waistGoal, reload } = useTrackerData();
  const entries = all.weight;
  const waist = all.waist;
  const { showSnack, hideSnack } = useSnackbar();
  const scrolled = useSharedValue(false);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrolled.set(e.contentOffset.y > 0);
  });

  const [cold] = useState(() => !entrancePlayed);
  useEffect(() => {
    entrancePlayed = true;
  }, []);

  // Set right before each reload caused by a save, delete, goal change or undo. First load, resume and
  // the midnight rollover have none, so nothing moves (dashboard P7).
  const [motion, setMotion] = useState<Motion | null>(null);
  const live = motion && motion.today === today && motion.units === units ? motion : null;
  const d = live ? delays(live.cause, live.aboveChanged) : null;
  const move = (cause: Cause, aboveChanged: boolean, promptChanged = false) =>
    setMotion({ cause, aboveChanged: aboveChanged || promptChanged, promptChanged, today, units });
  // Returning to this tab plays nothing: changes made meanwhile are simply there (dashboard.md Q1).
  // useCallback for correctness, not speed: an unstable callback would clear the motion on every render.
  useFocusEffect(useCallback(() => () => setMotion(null), []));
  const hasToday = entries.some((e) => e.date === today);

  const prompt = waistPrompt(waist, today);
  const lastWaist = waist.at(-1);

  // The chart's now-dot lands only when a waist save on this screen made a new latest point (W7 landing
  // rule). The save marks it pending; the count advances when the reloaded rows arrive, so the landing plays
  // on the new data. Any other change (load, delete, Undo, import, units) leaves the count alone.
  const [landing, setLanding] = useState({ n: 0, pending: false, rows: waist });
  if (landing.rows !== waist) setLanding({ n: landing.pending ? landing.n + 1 : landing.n, pending: false, rows: waist });
  // Undo of a waist delete returns focus to the edit button once the restored rows are on screen (W7 f).
  const refocusWaist = useRef(false);
  useEffect(() => {
    if (!refocusWaist.current) return;
    refocusWaist.current = false;
    focusElement(waistEditRef.current ? waistEditRef : waistTitleRef);
  }, [waist]);

  // Focus return after a sheet closes (log-sheet §10, goal-sheet §10).
  const addRef = useRef<HostInstance>(null);
  const logRef = useRef<HostInstance>(null);
  const editRef = useRef<HostInstance>(null);
  const goalMetaRef = useRef<HostInstance>(null);
  const setGoalRef = useRef<HostInstance>(null);
  const waistTitleRef = useRef<HostInstance>(null);
  const waistLogRef = useRef<HostInstance>(null);
  const waistMetaRef = useRef<HostInstance>(null);
  const waistEditRef = useRef<HostInstance>(null);
  const focusNext = useRef<FocusTarget>('add');
  const returnFocus = () => {
    const targets = {
      add: addRef,
      log: logRef,
      edit: editRef,
      goalMeta: goalMetaRef,
      setGoal: setGoalRef,
      waistTitle: waistTitleRef,
      waistLog: waistLogRef,
      waistMeta: waistMetaRef,
      waistEdit: waistEditRef,
    };
    focusElement(targets[focusNext.current]);
  };

  // `n` keys the sheet: each visit mounts a fresh form.
  const [log, setLog] = useState<LogState>({ open: false, mode: 'new', type: 'weight', n: 0 });

  // Opening any sheet ends the Undo window (DESIGN.md §5.13).
  const openLog = (mode: 'new' | 'edit', from: FocusTarget, type: MetricType = 'weight', editDate?: string) => {
    focusNext.current = from;
    hideSnack();
    setLog((l) => ({ open: true, mode, type, editDate: mode === 'edit' ? (editDate ?? today) : undefined, n: l.n + 1 }));
  };
  const closeLog = () => setLog((l) => ({ ...l, open: false }));

  const [goalSheet, setGoalSheet] = useState<{ open: boolean; metric: 'weight' | 'waist'; n: number }>({
    open: false,
    metric: 'weight',
    n: 0,
  });
  const openGoal = (from: FocusTarget, metric: 'weight' | 'waist' = 'weight') => {
    focusNext.current = from;
    hideSnack();
    setGoalSheet((g) => ({ open: true, metric, n: g.n + 1 }));
  };
  const closeGoal = () => setGoalSheet((g) => ({ ...g, open: false }));

  const onGoalSaved = (saved: Goal, changed: boolean) => {
    closeGoal();
    if (!changed) return;
    focusNext.current = 'goalMeta';
    move('sheet', false);
    reload();
    announce(`Goal saved: ${goalWords(saved, units, true)}.`);
  };

  const onGoalCleared = (previous: Goal) => {
    closeGoal();
    focusNext.current = 'setGoal';
    move('sheet', false);
    reload();
    showSnack(
      'Goal cleared',
      {
        label: 'Undo',
        a11yLabel: 'Undo clear goal',
        onPress: () =>
          saveGoal(db, previous).then(
            () => {
              move('undo', false);
              reload();
              announce('Goal restored.');
            },
            () => showSnack("Couldn't undo. Your goal is still cleared."),
          ),
      },
      delays('sheet', false).snackbar,
    );
  };

  // Waist goal (dashboard.md W7 d): the tag at 100, the stats at 160.
  const onWaistGoalSaved = (saved: WaistGoal, changed: boolean) => {
    closeGoal();
    if (!changed) return;
    focusNext.current = 'waistMeta';
    move('sheet', true);
    reload();
    announce(`Waist goal saved: ${goalWords(saved, units, true)}.`);
  };

  const onWaistGoalCleared = (previous: WaistGoal) => {
    closeGoal();
    focusNext.current = 'waistTitle';
    move('sheet', true);
    reload();
    showSnack(
      'Waist goal cleared',
      {
        label: 'Undo',
        a11yLabel: 'Undo clear waist goal',
        onPress: () =>
          saveWaistGoal(db, previous).then(
            () => {
              move('undo', true);
              reload();
              announce('Waist goal restored.');
            },
            () => showSnack("Couldn't undo. Your waist goal is still cleared."),
          ),
      },
      delays('sheet', true).snackbar,
    );
  };

  const stats = weightStats(entries, today, goal, units);

  const onSaved = (outcome: SaveOutcome, { type, date, value }: { type: MetricType; date: string; value: number }) => {
    closeLog();
    // Only weight rows change the log card; only waist rows change the prompt.
    const willHaveToday = type !== 'weight' ? hasToday : date === today || (outcome.op !== 'move' && hasToday);
    if (willHaveToday !== hasToday) focusNext.current = willHaveToday ? 'edit' : 'log';
    let promptChanged = false;
    if (type === 'waist') {
      const next = waistAfterSave(waist, { date, value }, outcome.op === 'move' ? log.editDate : undefined);
      const effect = waistChangeEffect(waist, next, today);
      promptChanged = effect.promptChanged;
      if (effect.land) setLanding((l) => ({ ...l, pending: true }));
      // The prompt's sheet: back to "Log waist" while the prompt stays, else to the card title (W9).
      if (focusNext.current === 'waistLog' && !waistPrompt(next, today)) focusNext.current = 'waistTitle';
    }
    move('sheet', willHaveToday !== hasToday, promptChanged);
    reload();
    if (outcome.snackbar)
      showSnack(outcome.snackbar, undefined, delays('sheet', willHaveToday !== hasToday || promptChanged).snackbar);
    if (outcome.announcement) announce(outcome.announcement);
  };

  const onDeleted = (row: Measurement) => {
    closeLog();
    const logCardChanged = row.type === 'weight' && row.date === today;
    if (logCardChanged) focusNext.current = 'log';
    const promptChanged =
      row.type === 'waist' && waistChangeEffect(waist, waist.filter((e) => e.date !== row.date), today).promptChanged;
    // Deleting the only waist entry removes the card; focus goes to the prompt that replaces it (W9).
    if (row.type === 'waist' && waist.length === 1) focusNext.current = 'waistLog';
    move('sheet', logCardChanged, promptChanged);
    reload();
    showSnack(
      'Entry deleted',
      {
        label: 'Undo',
        a11yLabel: 'Undo delete',
        onPress: () =>
          upsertMeasurement(db, row.type, row.date, row.value).then(
            () => {
              move('undo', logCardChanged, promptChanged);
              if (row.type === 'waist') refocusWaist.current = true;
              reload();
              announce('Entry restored.');
            },
            () => showSnack("Couldn't undo. The entry is still deleted."),
          ),
      },
      delays('sheet', logCardChanged || promptChanged).snackbar,
    );
  };

  // Cold-start entrance slots: one stagger step per card above (W7 e).
  const slot = (n: number) => n * tokens.staggerEntrance;
  const weightSlot = prompt ? 2 : 1;
  const waistSlot = weightSlot + (entries.length > 0 ? 1 : 0);
  // Cards below the prompt move with it when it enters or leaves (W7 a, f).
  const below = live?.promptChanged && d ? d.card : null;

  return (
    <View className="flex-1 bg-bg">
      <View
        className="flex-1"
        importantForAccessibility={log.open || goalSheet.open ? 'no-hide-descendants' : 'auto'}
      >
        <TopAppBar
          scrolled={scrolled}
          leading={
            <View accessible accessibilityRole="header" accessibilityLabel="Tracker, dashboard">
              <Image source={lockup[scheme]} style={LOGO} contentFit="contain" accessibilityElementsHidden />
            </View>
          }
          trailing={<IconButton ref={addRef} icon="plus" label="Log entry" onPress={() => openLog('new', 'add')} />}
        />
        {status === 'error' ? (
          <DataError onRetry={reload} />
        ) : (
          // The navigation bar below absorbs the bottom inset.
          <Animated.ScrollView
            onScroll={onScroll}
            contentContainerClassName="w-full max-w-[640px] self-center gap-y-3 px-4 pb-12"
          >
            {status === 'loading' ? (
              <Skeleton />
            ) : (
              <>
                <Rise play={cold} delay={0} exitDelay={null}>
                  <LogCard
                    today={today}
                    entries={entries}
                    units={units}
                    onLog={() => openLog('new', 'log')}
                    onEdit={() => openLog('edit', 'edit')}
                    logButtonRef={logRef}
                    editButtonRef={editRef}
                    animate={d !== null}
                    delay={d?.card ?? 0}
                  />
                </Rise>
                {prompt && (
                  <Rise play={cold || d !== null} delay={d ? d.card : slot(1)} exitDelay={d?.card ?? null}>
                    <WaistPromptCard
                      prompt={prompt}
                      units={units}
                      onLog={() => openLog('new', 'waistLog', 'waist')}
                      logButtonRef={waistLogRef}
                      animate={d !== null}
                      delay={d?.card ?? 0}
                    />
                  </Rise>
                )}
                {entries.length > 0 && (
                  // Enters on cold start (after the log card) or when it first appears after a save or undo.
                  <Rise
                    play={cold || d !== null}
                    delay={d ? d.stats : slot(weightSlot)}
                    exitDelay={d?.card ?? null}
                    layoutDelay={below}
                  >
                    <WeightCard
                      stats={stats}
                      goal={goal}
                      units={units}
                      onEditGoal={() => openGoal('goalMeta')}
                      onSetGoal={() => openGoal('setGoal')}
                      goalMetaRef={goalMetaRef}
                      setGoalRef={setGoalRef}
                      animate={d !== null}
                      delay={d?.stats ?? 0}
                      metaDelay={d?.card ?? 0}
                    />
                  </Rise>
                )}
                {waist.length > 0 && (
                  <Rise play={cold || d !== null} delay={d ? d.stats : slot(waistSlot)} exitDelay={d?.card ?? null} layoutDelay={below}>
                    <WaistCard
                      entries={waist}
                      goal={waistGoal}
                      units={units}
                      today={today}
                      onEdit={() => openLog('edit', 'waistEdit', 'waist', lastWaist?.date)}
                      onEditGoal={() => openGoal('waistMeta', 'waist')}
                      titleRef={waistTitleRef}
                      editRef={waistEditRef}
                      goalMetaRef={waistMetaRef}
                      animate={d !== null}
                      delay={d?.stats ?? 0}
                      metaDelay={d?.card ?? 0}
                      land={{ key: landing.n, delay: d?.stats ?? 0 }}
                    />
                  </Rise>
                )}
              </>
            )}
          </Animated.ScrollView>
        )}
      </View>
      <Overlay modal={log.open || goalSheet.open}>
        <LogSheet
          key={log.n}
          open={log.open}
          mode={log.mode}
          type={log.type}
          editDate={log.editDate}
          today={today}
          entries={all}
          db={db}
          units={units}
          onDismiss={closeLog}
          onClosed={returnFocus}
          onSaved={onSaved}
          onDeleted={onDeleted}
        />
        {goalSheet.metric === 'waist' ? (
          <GoalSheet
            key={`goal-${goalSheet.n}`}
            metric="waist"
            open={goalSheet.open}
            goal={waistGoal}
            latestCm={lastWaist?.value ?? null}
            db={db}
            units={units}
            onDismiss={closeGoal}
            onClosed={returnFocus}
            onSaved={onWaistGoalSaved}
            onCleared={onWaistGoalCleared}
          />
        ) : (
          <GoalSheet
            key={`goal-${goalSheet.n}`}
            open={goalSheet.open}
            goal={goal}
            avg7={stats.avg7}
            hasWeight={entries.length > 0}
            db={db}
            units={units}
            onDismiss={closeGoal}
            onClosed={returnFocus}
            onSaved={onGoalSaved}
            onCleared={onGoalCleared}
          />
        )}
      </Overlay>
    </View>
  );
}

// Shown only if the first read outlasts the 500 ms splash cap (DESIGN.md §5.16: static blocks, no shimmer).
function Skeleton() {
  return (
    <View importantForAccessibility="no-hide-descendants" className="gap-y-3">
      <View className="rounded-card bg-surface p-5">
        <View className="h-4 w-[120px] rounded-full bg-surface-sunken" />
        <View className="mt-4 h-12 rounded-sm bg-surface-sunken" />
      </View>
      <View className="rounded-card bg-surface p-5">
        <View className="h-4 w-[120px] rounded-full bg-surface-sunken" />
        <View className="mt-5 flex-row flex-wrap gap-3">
          {[0, 1, 2, 3].map((i) => (
            <View key={i} className="h-7 w-16 rounded-sm bg-surface-sunken" />
          ))}
        </View>
      </View>
    </View>
  );
}
