import { Feather } from '@expo/vector-icons';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';
import { Text, View, useColorScheme, type HostInstance } from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { Snackbar, type SnackbarMessage } from '@/components/Snackbar';
import { upsertMeasurement, type Measurement } from '@/db/measurements';
import { saveGoal } from '@/db/settings';
import { LogCard } from '@/features/dashboard/LogCard';
import { Rise } from '@/features/dashboard/Rise';
import { TopAppBar } from '@/features/dashboard/TopAppBar';
import { WeightCard } from '@/features/dashboard/WeightCard';
import { GoalSheet } from '@/features/goal/GoalSheet';
import { LogSheet } from '@/features/log/LogSheet';
import { useToday } from '@/hooks/useToday';
import { useWeightData } from '@/hooks/useWeightData';
import type { Goal } from '@/lib/goal';
import type { SaveOutcome } from '@/lib/saveOutcome';
import { weightStats } from '@/lib/stats';
import { formatKg, WEIGHT_UNIT_SPOKEN } from '@/lib/units';
import { delays, type Cause } from '@/motion/choreography';
import { colors, motion as tokens } from '@/theme/tokens';
import { announce, focusElement } from '@/ui/a11y';

// The cold-start entrance plays once per process, not on a remount.
let entrancePlayed = false;

type Motion = { cause: Cause; logCardChanged: boolean; today: string };
type FocusTarget = 'add' | 'log' | 'edit' | 'goalMeta' | 'setGoal';

export default function Dashboard() {
  const c = colors[useColorScheme() ?? 'dark'];
  const db = useSQLiteContext();
  const today = useToday();
  const { status, entries, goal, reload } = useWeightData();
  const insets = useSafeAreaInsets();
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
  const d = motion && motion.today === today ? delays(motion.cause, motion.logCardChanged) : null;
  const hasToday = entries.some((e) => e.date === today);

  // Focus return after a sheet closes (log-sheet §10, goal-sheet §10).
  const addRef = useRef<HostInstance>(null);
  const logRef = useRef<HostInstance>(null);
  const editRef = useRef<HostInstance>(null);
  const goalMetaRef = useRef<HostInstance>(null);
  const setGoalRef = useRef<HostInstance>(null);
  const focusNext = useRef<FocusTarget>('add');
  const returnFocus = () => {
    const targets = { add: addRef, log: logRef, edit: editRef, goalMeta: goalMetaRef, setGoal: setGoalRef };
    focusElement(targets[focusNext.current]);
  };

  // `n` keys the sheet: each visit mounts a fresh form.
  const [log, setLog] = useState<{ open: boolean; mode: 'new' | 'edit'; n: number }>({ open: false, mode: 'new', n: 0 });
  const [snack, setSnack] = useState<SnackbarMessage | null>(null);
  const snackId = useRef(0);
  const showSnack = (text: string, action?: SnackbarMessage['action']) => {
    snackId.current += 1;
    setSnack({ id: snackId.current, text, action });
  };

  // Opening any sheet ends the Undo window (DESIGN.md §5.13).
  const openLog = (mode: 'new' | 'edit', from: FocusTarget) => {
    focusNext.current = from;
    setSnack(null);
    setLog((l) => ({ open: true, mode, n: l.n + 1 }));
  };
  const closeLog = () => setLog((l) => ({ ...l, open: false }));

  const [goalSheet, setGoalSheet] = useState({ open: false, n: 0 });
  const openGoal = (from: FocusTarget) => {
    focusNext.current = from;
    setSnack(null);
    setGoalSheet((g) => ({ open: true, n: g.n + 1 }));
  };
  const closeGoal = () => setGoalSheet((g) => ({ ...g, open: false }));

  const onGoalSaved = (saved: Goal, changed: boolean) => {
    closeGoal();
    if (!changed) return;
    focusNext.current = 'goalMeta';
    setMotion({ cause: 'sheet', logCardChanged: false, today });
    reload();
    const what = saved.direction === 'maintain' ? 'maintain' : `${saved.direction} to`;
    announce(`Goal saved: ${what} ${formatKg(saved.targetKg)} ${WEIGHT_UNIT_SPOKEN}.`);
  };

  const onGoalCleared = (previous: Goal) => {
    closeGoal();
    focusNext.current = 'setGoal';
    setMotion({ cause: 'sheet', logCardChanged: false, today });
    reload();
    showSnack('Goal cleared', {
      label: 'Undo',
      a11yLabel: 'Undo clear goal',
      onPress: () =>
        saveGoal(db, previous).then(
          () => {
            setMotion({ cause: 'undo', logCardChanged: false, today });
            reload();
            announce('Goal restored.');
          },
          () => showSnack("Couldn't undo. Your goal is still cleared."),
        ),
    });
  };

  const stats = weightStats(entries, today, goal);

  const onSaved = (outcome: SaveOutcome, _kg: number, date: string) => {
    closeLog();
    const willHaveToday = date === today || (outcome.op !== 'move' && hasToday);
    if (willHaveToday !== hasToday) focusNext.current = willHaveToday ? 'edit' : 'log';
    setMotion({ cause: 'sheet', logCardChanged: willHaveToday !== hasToday, today });
    reload();
    if (outcome.snackbar) showSnack(outcome.snackbar);
    if (outcome.announcement) announce(outcome.announcement);
  };

  const onDeleted = (row: Measurement) => {
    closeLog();
    focusNext.current = 'log';
    setMotion({ cause: 'sheet', logCardChanged: row.date === today, today });
    reload();
    showSnack('Entry deleted', {
      label: 'Undo',
      a11yLabel: 'Undo delete',
      onPress: () =>
        upsertMeasurement(db, row.type, row.date, row.value).then(
          () => {
            setMotion({ cause: 'undo', logCardChanged: row.date === today, today });
            reload();
            announce('Entry restored.');
          },
          () => showSnack("Couldn't undo. The entry is still deleted."),
        ),
    });
  };

  return (
    <View className="flex-1 bg-bg">
      <View
        className="flex-1"
        importantForAccessibility={log.open || goalSheet.open ? 'no-hide-descendants' : 'auto'}
      >
        <TopAppBar onAdd={() => openLog('new', 'add')} scrolled={scrolled} addRef={addRef} />
        {status === 'error' ? (
          <View className="flex-1 items-center justify-center gap-y-3 px-8" style={{ paddingBottom: insets.bottom }}>
            <Feather name="alert-circle" size={24} color={c.danger} />
            <Text role="heading" className="text-center font-sans text-title font-semibold text-text">
              Couldn&apos;t open your data
            </Text>
            <Text className="text-center font-sans text-body-sm font-normal text-text-secondary">
              Tracker couldn&apos;t read its database on this device. Try again, or close and reopen the app.
            </Text>
            <Button variant="tonal" label="Try again" onPress={reload} />
          </View>
        ) : (
          <Animated.ScrollView
            onScroll={onScroll}
            contentContainerStyle={{ paddingBottom: 48 + insets.bottom }}
            contentContainerClassName="w-full max-w-[640px] self-center gap-y-3 px-4"
          >
            {status === 'loading' ? (
              <Skeleton />
            ) : (
              <>
                <Rise play={cold} delay={0} exitDelay={null}>
                  <LogCard
                    today={today}
                    entries={entries}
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
              </>
            )}
          </Animated.ScrollView>
        )}
      </View>
      <Snackbar message={snack} onHidden={(id) => setSnack((s) => (s?.id === id ? null : s))} delay={d?.snackbar ?? 0} />
      <LogSheet
        key={log.n}
        open={log.open}
        mode={log.mode}
        today={today}
        entries={entries}
        db={db}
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
        db={db}
        onDismiss={closeGoal}
        onClosed={returnFocus}
        onSaved={onGoalSaved}
        onCleared={onGoalCleared}
      />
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
