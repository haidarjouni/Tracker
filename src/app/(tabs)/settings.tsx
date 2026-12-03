import { useSQLiteContext } from 'expo-sqlite';
import { useRef, useState } from 'react';
import { Text, View, type HostInstance } from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { ChoiceGroup } from '@/components/ChoiceGroup';
import { DataError } from '@/components/DataError';
import { SectionHeader } from '@/components/SectionHeader';
import { SettingsRow } from '@/components/SettingsRow';
import { TopAppBar } from '@/components/TopAppBar';
import { saveGoal, type ThemePreference } from '@/db/settings';
import { GoalSheet } from '@/features/goal/GoalSheet';
import { goalWords } from '@/features/goal/goalWords';
import { usePreferences } from '@/hooks/usePreferences';
import { useToday } from '@/hooks/useToday';
import { useTrackerData } from '@/hooks/useTrackerData';
import type { Goal } from '@/lib/goal';
import { weightStats } from '@/lib/stats';
import type { Units } from '@/lib/units';
import { delays } from '@/motion/choreography';
import { motion } from '@/theme/tokens';
import { announce, focusElement } from '@/ui/a11y';
import { Overlay, useSnackbar } from '@/ui/overlay';
import { useRevealing } from '@/ui/themeReveal';
import { fadeIn, fadeOut } from '@/motion/transitions';

const THEMES: { value: ThemePreference; label: string; a11yLabel?: string }[] = [
  { value: 'system', label: 'System', a11yLabel: 'System, matches your phone' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];
const UNITS: { value: Units; label: string; a11yLabel: string }[] = [
  { value: 'metric', label: 'kg, cm', a11yLabel: 'kg, cm. Kilograms and centimetres' },
  { value: 'imperial', label: 'lb, in', a11yLabel: 'lb, in. Pounds and inches' },
];

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// Sections in fixed order: Appearance, Units, Goal. Later features append theirs below Goal
// (a SectionHeader followed by SettingsRows or a ChoiceGroup).
export default function Settings() {
  const db = useSQLiteContext();
  const today = useToday();
  const { theme, units, setTheme, setUnits } = usePreferences();
  const { status, entries: { weight: entries }, goal, reload } = useTrackerData();
  const { showSnack, hideSnack } = useSnackbar();
  const revealing = useRevealing();
  const scrolled = useSharedValue(false);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrolled.set(e.contentOffset.y > 0);
  });

  const rowRef = useRef<HostInstance>(null);
  const [sheet, setSheet] = useState({ open: false, n: 0 });
  // Crossfade delay for the row value after a goal save, clear or undo (settings.md M7, M8); null = no motion.
  const [valueDelay, setValueDelay] = useState<number | null>(null);

  const openGoal = () => {
    hideSnack(); // opening a sheet ends the Undo window (DESIGN.md §5.13)
    setSheet((s) => ({ open: true, n: s.n + 1 }));
  };
  const closeGoal = () => setSheet((s) => ({ ...s, open: false }));

  const onSaved = (saved: Goal, changed: boolean) => {
    closeGoal();
    if (!changed) return;
    setValueDelay(motion.delayFollow);
    reload();
    announce(`Goal saved: ${goalWords(saved, units, true)}.`);
  };

  const onCleared = (previous: Goal) => {
    closeGoal();
    setValueDelay(motion.delayFollow);
    reload();
    showSnack(
      'Goal cleared',
      {
        label: 'Undo',
        a11yLabel: 'Undo clear goal',
        onPress: () =>
          saveGoal(db, previous).then(
            () => {
              setValueDelay(0);
              reload();
              announce('Goal restored.');
            },
            () => showSnack("Couldn't undo. Your goal is still cleared."),
          ),
      },
      delays('sheet', false).snackbar,
    );
  };

  const chooseTheme = (t: ThemePreference, origin: () => Promise<{ x: number; y: number }>) => {
    if (t === theme) return; // tapping the selected item does nothing
    origin()
      .then((o) => setTheme(t, o))
      .catch(() => showSnack("Couldn't save the theme. Try again."));
  };

  const chooseUnits = (u: Units) => {
    if (u === units) return;
    setValueDelay(null); // no motion on unit change (settings.md §8.2)
    setUnits(u).catch(() => showSnack("Couldn't save the units. Try again."));
  };

  const value = goal ? capital(goalWords(goal, units)) : 'Not set';
  const valueLabel = goal ? goalWords(goal, units, true) : 'not set';

  return (
    <View className="flex-1 bg-bg">
      <View className="flex-1" importantForAccessibility={sheet.open ? 'no-hide-descendants' : 'auto'}>
        <TopAppBar
          scrolled={scrolled}
          leading={
            <Text role="heading" className="font-sans text-title-lg font-semibold text-text">
              Settings
            </Text>
          }
        />
        {status === 'error' ? (
          <DataError onRetry={reload} />
        ) : (
          <Animated.ScrollView
            onScroll={onScroll}
            contentContainerClassName="w-full max-w-[640px] self-center px-4 pb-12"
          >
            <SectionHeader label="Appearance" first />
            <View className="mt-2">
              <ChoiceGroup variant="fill" label="Theme" items={THEMES} value={theme} onChange={chooseTheme} jump={revealing} />
            </View>
            <SectionHeader label="Units" />
            <View className="mt-2">
              <ChoiceGroup variant="fill" label="Units" items={UNITS} value={units} onChange={chooseUnits} />
            </View>
            <SectionHeader label="Goal" />
            <SettingsRow
              ref={rowRef}
              label="Weight"
              valueText={status === 'ready' ? value : ''}
              value={
                status === 'ready' && (
                  <Animated.Text
                    key={value}
                    entering={valueDelay !== null ? fadeIn(valueDelay) : undefined}
                    exiting={valueDelay !== null ? fadeOut(valueDelay) : undefined}
                    className="font-sans text-body font-normal text-text-secondary"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {value}
                  </Animated.Text>
                )
              }
              accessibilityLabel={`Weight goal, ${valueLabel}`}
              accessibilityHint={goal ? 'Edit goal' : 'Set a goal'}
              onPress={openGoal}
            />
          </Animated.ScrollView>
        )}
      </View>
      <Overlay modal={sheet.open}>
        <GoalSheet
          key={sheet.n}
          open={sheet.open}
          goal={goal}
          avg7={weightStats(entries, today, goal, units).avg7}
          hasWeight={entries.length > 0}
          db={db}
          units={units}
          onDismiss={closeGoal}
          onClosed={() => focusElement(rowRef)}
          onSaved={onSaved}
          onCleared={onCleared}
        />
      </Overlay>
    </View>
  );
}
