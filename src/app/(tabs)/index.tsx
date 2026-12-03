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
import { saveGoal } from '@/db/settings';
import { LogCard } from '@/features/dashboard/LogCard';
import { Rise } from '@/features/dashboard/Rise';
import { StepsCard } from '@/features/dashboard/StepsCard';
import { StepsTodayCard } from '@/features/dashboard/StepsTodayCard';
import { WeightCard } from '@/features/dashboard/WeightCard';
import { GoalSheet } from '@/features/goal/GoalSheet';
import { goalWords } from '@/features/goal/goalWords';
import { LogSheet } from '@/features/log/LogSheet';
import { TargetStepsSheet } from '@/features/steps/TargetStepsSheet';
import { useUnits } from '@/hooks/usePreferences';
import { useToday } from '@/hooks/useToday';
import { useTrackerData } from '@/hooks/useTrackerData';
import type { Goal } from '@/lib/goal';
import type { SaveOutcome } from '@/lib/saveOutcome';
import { eventMotion } from '@/lib/dashboardMotion';
import { stepsStats, weightStats } from '@/lib/stats';
import { formatValue, type Units } from '@/lib/units';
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
// cardChanged: the log card or the Steps today card switches between A and B (dashboard.md SP7).
// steps: a steps row or the steps target caused it; only then may the Steps today card animate its layout.
type Motion = { cause: Cause; cardChanged: boolean; steps: boolean; today: string; units: Units };
type FocusTarget = 'add' | 'log' | 'edit' | 'goalMeta' | 'setGoal' | 'stepsLog' | 'stepsEdit' | 'targetMeta';

export default function Dashboard() {
  const scheme = useColorScheme() ?? 'dark';
  const db = useSQLiteContext();
  const today = useToday();
  const units = useUnits();
  const { status, entries: all, goal, targetSteps, reload } = useTrackerData();
  const entries = all.weight;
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
  const d =
    motion && motion.today === today && motion.units === units ? delays(motion.cause, motion.cardChanged) : null;
  const move = (cause: Cause, cardChanged: boolean, steps = false) => setMotion({ cause, cardChanged, steps, today, units });
  // Returning to this tab plays nothing: changes made meanwhile are simply there (dashboard.md Q1).
  // useCallback for correctness, not speed: an unstable callback would clear the motion on every render.
  useFocusEffect(useCallback(() => () => setMotion(null), []));
  const hasToday = entries.some((e) => e.date === today);
  const steps = all.steps;
  const stepsHasToday = steps.some((e) => e.date === today);

  // Steps chart landing (SP7.6): bumped only when a save or Undo makes or changes the latest steps entry.
  const [land, setLand] = useState({ key: 0, delay: 0 });
  const landAt = (delay: number) => setLand((l) => ({ key: l.key + 1, delay }));

  // Focus return after a sheet closes (log-sheet §10, goal-sheet §10).
  const addRef = useRef<HostInstance>(null);
  const logRef = useRef<HostInstance>(null);
  const editRef = useRef<HostInstance>(null);
  const goalMetaRef = useRef<HostInstance>(null);
  const setGoalRef = useRef<HostInstance>(null);
  const stepsLogRef = useRef<HostInstance>(null);
  const stepsEditRef = useRef<HostInstance>(null);
  const targetMetaRef = useRef<HostInstance>(null);
  const focusNext = useRef<FocusTarget>('add');
  // Undo restored today's row: focus moves from Undo to that card's edit icon once it renders (P7.3, SP9).
  // TalkBack can only activate Undo while focused on it, and without TalkBack the focus event does nothing,
  // so this always runs after a restore of today's row.
  const undoFocus = useRef<'edit' | 'stepsEdit' | null>(null);
  useEffect(() => {
    const ref = undoFocus.current === 'edit' ? editRef : undoFocus.current === 'stepsEdit' ? stepsEditRef : null;
    if (!ref?.current) return;
    undoFocus.current = null;
    focusElement(ref);
  }, [hasToday, stepsHasToday]);
  const returnFocus = () => {
    const targets = {
      add: addRef,
      log: logRef,
      edit: editRef,
      goalMeta: goalMetaRef,
      setGoal: setGoalRef,
      stepsLog: stepsLogRef,
      stepsEdit: stepsEditRef,
      targetMeta: targetMetaRef,
    };
    focusElement(targets[focusNext.current]);
  };

  // `n` keys the sheet: each visit mounts a fresh form.
  const [log, setLog] = useState<{ open: boolean; mode: 'new' | 'edit'; type: MetricType; n: number }>({
    open: false,
    mode: 'new',
    type: 'weight',
    n: 0,
  });

  // Opening any sheet ends the Undo window (DESIGN.md §5.13).
  const openLog = (mode: 'new' | 'edit', from: FocusTarget, type: MetricType = 'weight') => {
    focusNext.current = from;
    hideSnack();
    setLog((l) => ({ open: true, mode, type, n: l.n + 1 }));
  };
  const closeLog = () => setLog((l) => ({ ...l, open: false }));

  const [goalSheet, setGoalSheet] = useState({ open: false, n: 0 });
  const openGoal = (from: FocusTarget) => {
    focusNext.current = from;
    hideSnack();
    setGoalSheet((g) => ({ open: true, n: g.n + 1 }));
  };
  const closeGoal = () => setGoalSheet((g) => ({ ...g, open: false }));

  const [targetSheet, setTargetSheet] = useState({ open: false, n: 0 });
  const openTarget = () => {
    focusNext.current = 'targetMeta';
    hideSnack();
    setTargetSheet((t) => ({ open: true, n: t.n + 1 }));
  };
  const closeTarget = () => setTargetSheet((t) => ({ ...t, open: false }));

  // SP7.5: the target shows on two cards first, the stats it moves follow.
  const onTargetSaved = (saved: number, changed: boolean) => {
    closeTarget();
    if (!changed) return;
    move('sheet', true, true);
    reload();
    announce(`Daily steps target saved: ${formatValue('steps', saved)} steps.`);
  };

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

  const stats = weightStats(entries, today, goal, units);
  const sStats = stepsStats(steps, today, targetSteps);

  const onSaved = (outcome: SaveOutcome, { type, date, value }: { type: MetricType; date: string; value: number }) => {
    closeLog();
    const { cardChanged, lands } = eventMotion(all[type], today, { kind: 'save', type, date, value, op: outcome.op });
    if (cardChanged) {
      const willHaveToday = type === 'weight' ? !hasToday : !stepsHasToday;
      focusNext.current = type === 'weight' ? (willHaveToday ? 'edit' : 'log') : willHaveToday ? 'stepsEdit' : 'stepsLog';
    }
    move('sheet', cardChanged, type === 'steps');
    if (lands) landAt(delays('sheet', cardChanged).stats);
    reload();
    if (outcome.snackbar) showSnack(outcome.snackbar, undefined, delays('sheet', cardChanged).snackbar);
    if (outcome.announcement) announce(outcome.announcement);
  };

  const onDeleted = (row: Measurement) => {
    closeLog();
    // The list as shown before the delete; the undo reads it too.
    const before = all[row.type];
    const { cardChanged } = eventMotion(before, today, { kind: 'delete', type: row.type, date: row.date });
    if (cardChanged) focusNext.current = row.type === 'weight' ? 'log' : 'stepsLog';
    const isSteps = row.type === 'steps';
    move('sheet', cardChanged, isSteps);
    reload();
    showSnack(
      'Entry deleted',
      {
        label: 'Undo',
        a11yLabel: 'Undo delete',
        onPress: () =>
          upsertMeasurement(db, row.type, row.date, row.value).then(
            () => {
              const undo = eventMotion(before, today, { kind: 'undo', type: row.type, date: row.date });
              move('undo', undo.cardChanged, isSteps);
              if (undo.lands) landAt(delays('undo', undo.cardChanged).stats);
              if (undo.cardChanged) undoFocus.current = row.type === 'weight' ? 'edit' : 'stepsEdit';
              reload();
              announce('Entry restored.');
            },
            () => showSnack("Couldn't undo. The entry is still deleted."),
          ),
      },
      delays('sheet', cardChanged).snackbar,
    );
  };

  const anySheet = log.open || goalSheet.open || targetSheet.open;
  // Cold-start entrance: each existing card one stagger after the one above it (SP7.1).
  const stepsTodaySlot = (entries.length > 0 ? 2 : 1) * tokens.staggerEntrance;

  return (
    <View className="flex-1 bg-bg">
      <View
        className="flex-1"
        importantForAccessibility={anySheet ? 'no-hide-descendants' : 'auto'}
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
                {entries.length > 0 && (
                  // Enters on cold start (after the log card) or when it first appears after a save or undo.
                  <Rise play={cold || d !== null} delay={d ? d.stats : tokens.staggerEntrance} exitDelay={d?.card ?? null}>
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
                <Rise play={cold} delay={stepsTodaySlot} exitDelay={null}>
                  <StepsTodayCard
                    today={today}
                    entries={steps}
                    target={targetSteps}
                    onLog={() => openLog('new', 'stepsLog', 'steps')}
                    onEdit={() => openLog('edit', 'stepsEdit', 'steps')}
                    logButtonRef={stepsLogRef}
                    editButtonRef={stepsEditRef}
                    // Only steps events move it: a weight change above must not spring its position.
                    animate={d !== null && motion?.steps === true}
                    delay={d?.card ?? 0}
                  />
                </Rise>
                {steps.length > 0 && (
                  // Enters on cold start or with the first steps entry; leaves with the last one (SP7.2 b, SP7.4 D5).
                  <Rise
                    play={cold || d !== null}
                    delay={d ? d.stats : stepsTodaySlot + tokens.staggerEntrance}
                    exitDelay={d?.card ?? null}
                  >
                    <StepsCard
                      today={today}
                      entries={steps}
                      target={targetSteps}
                      stats={sStats}
                      onEditTarget={openTarget}
                      targetMetaRef={targetMetaRef}
                      animate={d !== null}
                      delay={d?.stats ?? 0}
                      metaDelay={d?.card ?? 0}
                      land={land}
                    />
                  </Rise>
                )}
              </>
            )}
          </Animated.ScrollView>
        )}
      </View>
      <Overlay modal={anySheet}>
        <LogSheet
          key={log.n}
          open={log.open}
          mode={log.mode}
          type={log.type}
          editDate={log.mode === 'edit' ? today : undefined}
          today={today}
          entries={all}
          db={db}
          units={units}
          onDismiss={closeLog}
          onClosed={returnFocus}
          onSaved={onSaved}
          onDeleted={onDeleted}
        />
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
        <TargetStepsSheet
          key={`target-${targetSheet.n}`}
          open={targetSheet.open}
          target={targetSteps}
          avg7={sStats.avg7}
          db={db}
          onDismiss={closeTarget}
          onClosed={returnFocus}
          onSaved={onTargetSaved}
        />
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
      <View className="rounded-card bg-surface p-5">
        <View className="h-4 w-[120px] rounded-full bg-surface-sunken" />
        <View className="mt-4 h-12 w-40 rounded-sm bg-surface-sunken" />
        <View className="mt-3 h-2 rounded-full bg-surface-sunken" />
      </View>
    </View>
  );
}
