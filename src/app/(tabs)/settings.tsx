import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';
import { Dimensions, Text, View, type HostInstance } from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { ChoiceGroup } from '@/components/ChoiceGroup';
import { DataError } from '@/components/DataError';
import { SectionHeader } from '@/components/SectionHeader';
import { SettingsRow } from '@/components/SettingsRow';
import { TopAppBar } from '@/components/TopAppBar';
import { Dialog } from '@/components/Dialog';
import {
  BackupError,
  applyBackup,
  backupFileName,
  buildBackup,
  countByType,
  parseBackup,
  previewImport,
  type Backup,
  type BackupCounts,
} from '@/db/backup';
import { getBackupFolder, saveGoal, saveWaistGoal, setBackupFolder, type ThemePreference } from '@/db/settings';
import { BackupCelebration, type CelebrationKind } from '@/features/backup/BackupCelebration';
import { importDialogBody, importErrorBody } from '@/features/backup/backupText';
import { FolderLostError, folderName, pickBackupText, pickFolder, writeBackup } from '@/features/backup/files';
import { GoalSheet } from '@/features/goal/GoalSheet';
import { TargetStepsSheet } from '@/features/steps/TargetStepsSheet';
import { goalWords } from '@/features/goal/goalWords';
import { usePreferences } from '@/hooks/usePreferences';
import { useToday } from '@/hooks/useToday';
import { useTrackerData } from '@/hooks/useTrackerData';
import type { Goal, WaistGoal } from '@/lib/goal';
import { stepsStats, weightStats } from '@/lib/stats';
import { formatValue, type Units } from '@/lib/units';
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
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
// Time for the folder-lost snackbar to be seen before the system picker covers the app (settings.md §14.7).
const REPICK_DELAY = 800;

// One backup operation at a time (settings.md §14.6). 'wait': between the folder-lost snackbar and the
// picker; every row is blocked, none spins.
type Op = 'export' | 'import' | 'apply' | 'wait' | null;

// Sections in fixed order: Appearance, Units, Goal, Backup. Later features insert theirs between Goal and
// Backup (a SectionHeader followed by SettingsRows or a ChoiceGroup); Backup stays last.
// Its own component: the reveal starting re-renders only the picker, not the whole screen under the cover.
function ThemePicker({ value, onChange, jump }: { value: ThemePreference; onChange: (t: ThemePreference, origin: () => Promise<{ x: number; y: number }>) => void; jump: boolean }) {
  const revealing = useRevealing();
  // instant={false}: the reveal snapshot must show the old chip.
  return <ChoiceGroup variant="fill" label="Theme" items={THEMES} value={value} onChange={onChange} instant={false} jump={revealing || jump} />;
}

export default function Settings() {
  const db = useSQLiteContext();
  const today = useToday();
  const { theme, units, setTheme, setUnits, reload: reloadPrefs } = usePreferences();
  const { status, entries: { weight: entries, waist, steps }, goal, waistGoal, targetSteps, reload } = useTrackerData();
  const { showSnack, hideSnack } = useSnackbar();
  const scrolled = useSharedValue(false);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrolled.set(e.contentOffset.y > 0);
  });

  const rowRef = useRef<HostInstance>(null);
  const waistRowRef = useRef<HostInstance>(null);
  const [sheet, setSheet] = useState<{ open: boolean; metric: 'weight' | 'waist'; n: number }>({ open: false, metric: 'weight', n: 0 });
  // Crossfade delay for the row value after a goal save, clear or undo (settings.md M7, M8); null = no motion.
  const [valueDelay, setValueDelay] = useState<number | null>(null);

  const openGoal = (metric: 'weight' | 'waist') => {
    hideSnack(); // opening a sheet ends the Undo window (DESIGN.md §5.13)
    setSheet((s) => ({ open: true, metric, n: s.n + 1 }));
  };
  const closeGoal = () => setSheet((s) => ({ ...s, open: false }));

  // Daily steps target (settings.md §16).
  const stepsRowRef = useRef<HostInstance>(null);
  const [targetSheet, setTargetSheet] = useState({ open: false, n: 0 });
  const openTarget = () => {
    hideSnack();
    setTargetSheet((t) => ({ open: true, n: t.n + 1 }));
  };
  const closeTarget = () => setTargetSheet((t) => ({ ...t, open: false }));
  const onTargetSaved = (saved: number, changed: boolean) => {
    closeTarget();
    if (!changed) return;
    setValueDelay(motion.delayFollow);
    reload();
    announce(`Daily steps target saved: ${formatValue('steps', saved)} steps.`);
  };

  // Backup (settings.md §14). Only the folder URI is stored; the shown name is derived from it.
  const exportRef = useRef<HostInstance>(null);
  const importRef = useRef<HostInstance>(null);
  const [op, setOp] = useState<Op>(null);
  // undefined while loading: the row value stays blank.
  const [folder, setFolder] = useState<{ uri: string; name: string; picked?: boolean } | null>();
  const [confirm, setConfirm] = useState<{ open: boolean; backup: Backup; body: string } | null>(null);
  const [importError, setImportError] = useState<{ open: boolean; body: string } | null>(null);
  const [celebration, setCelebration] = useState<{ open: boolean; kind: CelebrationKind; counts: BackupCounts; n: number } | null>(null);
  // After an import the Theme and Units indicators jump (the palette may flip on that frame, §14.8).
  const [importJump, setImportJump] = useState(false);
  // Outcome of the import, shown once the confirm dialog has exited.
  const imported = useRef<{ counts: BackupCounts } | 'failed' | null>(null);

  useEffect(() => {
    getBackupFolder(db).then(
      (uri) => setFolder(uri ? { uri, name: folderName(uri) } : null),
      // An unreadable setting reads as "Not set"; the next export asks for a folder again.
      () => setFolder(null),
    );
  }, [db]);

  // Picker, then store. null = cancelled (every picker failure counts as cancel). Rows are blocked while the
  // picker is open, so a second tap cannot open another one.
  const chooseFolder = async () => {
    setOp('wait');
    try {
      const picked = await pickFolder();
      if (!picked) return null;
      // shortcut: a failed store still uses the folder this time; the next export asks again (no copy in the spec).
      await setBackupFolder(db, picked.uri).catch(() => {});
      setFolder({ ...picked, picked: true });
      return picked;
    } finally {
      setOp(null);
    }
  };

  const onFolderRow = async () => {
    if (op) return;
    const picked = await chooseFolder();
    if (picked) announce(`Backup folder: ${picked.name}.`);
  };

  const writeTo = async (uri: string, repick: boolean): Promise<void> => {
    setOp('export');
    try {
      const backup = await buildBackup(db);
      await writeBackup(uri, backupFileName(today), JSON.stringify(backup));
      hideSnack(); // the celebration covers everything, like a sheet (§14.7)
      setCelebration((c) => ({ open: true, kind: 'export', counts: countByType(backup), n: (c?.n ?? 0) + 1 }));
      setOp(null);
    } catch (e) {
      if (repick && e instanceof FolderLostError) {
        showSnack("Can't find your backup folder. Pick it again.");
        setOp('wait');
        await wait(REPICK_DELAY);
        setOp(null);
        const next = await chooseFolder();
        // A picked folder continues the export the user asked for.
        if (next) await writeTo(next.uri, false);
        return;
      }
      setOp(null);
      showSnack("Couldn't save the backup. Try again, or pick another folder.");
    }
  };

  const onExport = async () => {
    if (op || folder === undefined) return;
    const uri = folder?.uri ?? (await chooseFolder())?.uri;
    if (uri) await writeTo(uri, true);
  };

  const onImport = async () => {
    if (op) return;
    const fail = (e: unknown, other: 'read' | 'invalid') =>
      setImportError({
        open: true,
        body: importErrorBody(e instanceof BackupError ? e.reason : other, backupFileName(today)),
      });
    // 'wait' while the picker is open: a cancel must not flash the spinner.
    setOp('wait');
    try {
      let text: string | null;
      try {
        text = await pickBackupText();
      } catch (e) {
        return fail(e, 'read'); // too big, or the file could not be opened
      }
      if (text === null) return;
      setOp('import');
      let backup: Backup;
      try {
        backup = parseBackup(text);
      } catch (e) {
        return fail(e, 'invalid');
      }
      try {
        const preview = await previewImport(db, backup);
        setConfirm({ open: true, backup, body: importDialogBody(preview, today) });
      } catch {
        showSnack("Couldn't import the backup. Nothing was changed.");
      }
    } finally {
      setOp(null);
    }
  };

  const onConfirmImport = async () => {
    if (!confirm || op) return;
    setOp('apply');
    try {
      await applyBackup(db, confirm.backup);
      imported.current = { counts: countByType(confirm.backup) };
    } catch {
      imported.current = 'failed';
    }
    setConfirm((c) => c && { ...c, open: false });
  };

  // After the confirm dialog's exit (§14.8): theme and units apply at once, data reloads, then the celebration.
  const onConfirmClosed = async () => {
    const result = imported.current;
    imported.current = null;
    setConfirm(null);
    // On success op stays 'apply' until the celebration is open, so nothing can start while the prefs reload.
    if (!result || result === 'failed') setOp(null);
    if (result === 'failed') {
      focusElement(importRef);
      showSnack("Couldn't import the backup. Nothing was changed.");
    } else if (result) {
      setValueDelay(0);
      setImportJump(true);
      // Theme and units apply before the celebration opens, so it plays in the restored theme. The import is
      // committed; if this read fails the stored theme and units apply on the next launch.
      await reloadPrefs().catch(() => {});
      reload();
      hideSnack();
      setCelebration((c) => ({ open: true, kind: 'import', counts: result.counts, n: (c?.n ?? 0) + 1 }));
      setOp(null);
    } else focusElement(importRef);
  };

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

  // Waist row (settings.md §15.4): the weight row's behaviour with the waist copy.
  const onWaistSaved = (saved: WaistGoal, changed: boolean) => {
    closeGoal();
    if (!changed) return;
    setValueDelay(motion.delayFollow);
    reload();
    announce(`Waist goal saved: ${goalWords(saved, units, true)}.`);
  };

  const onWaistCleared = (previous: WaistGoal) => {
    closeGoal();
    setValueDelay(motion.delayFollow);
    reload();
    showSnack(
      'Waist goal cleared',
      {
        label: 'Undo',
        a11yLabel: 'Undo clear waist goal',
        onPress: () =>
          saveWaistGoal(db, previous).then(
            () => {
              setValueDelay(0);
              reload();
              announce('Waist goal restored.');
            },
            () => showSnack("Couldn't undo. Your waist goal is still cleared."),
          ),
      },
      delays('sheet', false).snackbar,
    );
  };

  const chooseTheme = (t: ThemePreference, origin: () => Promise<{ x: number; y: number }>) => {
    if (op) return; // the provider ignores the selected item, unless its last save failed (then it retries)
    setImportJump(false);
    const { width, height } = Dimensions.get('window');
    origin()
      .catch(() => ({ x: width / 2, y: height / 2 })) // no measure: reveal from the centre
      .then((o) => setTheme(t, o))
      .catch(() => showSnack("Couldn't save theme"));
  };

  const chooseUnits = (u: Units) => {
    if (op || u === units) return;
    setImportJump(false);
    setValueDelay(null); // no motion on unit change (settings.md §8.2)
    setUnits(u).catch(() => showSnack("Couldn't save the units. Try again."));
  };

  const backupModal = !!(confirm?.open || importError?.open || celebration?.open);
  const folderValue = folder === undefined ? '' : (folder?.name ?? 'Not set');

  const value = goal ? capital(goalWords(goal, units)) : 'Not set';
  const valueLabel = goal ? goalWords(goal, units, true) : 'not set';
  const stepsValue = formatValue('steps', targetSteps);
  const waistValue = waistGoal ? capital(goalWords(waistGoal, units)) : 'Not set';
  const waistValueLabel = waistGoal ? goalWords(waistGoal, units, true) : 'not set';

  return (
    <View className="flex-1 bg-bg">
      <View className="flex-1" importantForAccessibility={sheet.open || targetSheet.open || backupModal ? 'no-hide-descendants' : 'auto'}>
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
              <ThemePicker value={theme} onChange={chooseTheme} jump={importJump} />
            </View>
            <SectionHeader label="Units" />
            <View className="mt-2">
              <ChoiceGroup variant="fill" label="Units" items={UNITS} value={units} onChange={chooseUnits} jump={importJump} />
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
              onPress={() => openGoal('weight')}
            />
            <SettingsRow
              ref={waistRowRef}
              label="Waist"
              valueText={status === 'ready' ? waistValue : ''}
              value={
                status === 'ready' && (
                  <Animated.Text
                    key={waistValue}
                    entering={valueDelay !== null ? fadeIn(valueDelay) : undefined}
                    exiting={valueDelay !== null ? fadeOut(valueDelay) : undefined}
                    className="font-sans text-body font-normal text-text-secondary"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {waistValue}
                  </Animated.Text>
                )
              }
              accessibilityLabel={`Waist goal, ${waistValueLabel}`}
              accessibilityHint={waistGoal ? 'Edit waist goal' : 'Set a waist goal'}
              onPress={() => openGoal('waist')}
            />
            <SettingsRow
              ref={stepsRowRef}
              label="Daily steps"
              valueText={status === 'ready' ? stepsValue : ''}
              value={
                status === 'ready' && (
                  <Animated.Text
                    key={stepsValue}
                    entering={valueDelay !== null ? fadeIn(valueDelay) : undefined}
                    exiting={valueDelay !== null ? fadeOut(valueDelay) : undefined}
                    className="font-sans text-body font-normal text-text-secondary"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {stepsValue}
                  </Animated.Text>
                )
              }
              accessibilityLabel={`Daily steps target, ${stepsValue} steps`}
              accessibilityHint="Edit target"
              onPress={openTarget}
            />
            <SectionHeader label="Backup" />
            <SettingsRow
              ref={exportRef}
              label="Export data"
              description="Saves a copy to your folder"
              chevron={false}
              busy={op === 'export'}
              disabled={!!op && op !== 'export'}
              accessibilityLabel="Export data, saves a copy to your folder"
              accessibilityHint={folder === null ? 'Opens the folder picker first' : undefined}
              onPress={onExport}
            />
            <SettingsRow
              ref={importRef}
              label="Import data"
              description="Restore from a backup file"
              busy={op === 'import'}
              disabled={!!op && op !== 'import'}
              accessibilityLabel="Import data, restore from a backup file"
              onPress={onImport}
            />
            <SettingsRow
              label="Backup folder"
              valueText={folderValue}
              value={
                <Animated.Text
                  key={folderValue}
                  entering={folder?.picked ? fadeIn() : undefined}
                  exiting={folder?.picked ? fadeOut() : undefined}
                  className="font-sans text-body font-normal text-text-secondary"
                >
                  {folderValue}
                </Animated.Text>
              }
              disabled={!!op}
              accessibilityLabel={`Backup folder, ${folder ? folder.name : 'not set'}`}
              accessibilityHint={folder ? 'Change folder' : 'Choose a folder'}
              onPress={onFolderRow}
            />
          </Animated.ScrollView>
        )}
      </View>
      <Overlay modal={sheet.open || targetSheet.open}>
        {sheet.metric === 'waist' ? (
          <GoalSheet
            key={sheet.n}
            metric="waist"
            open={sheet.open}
            goal={waistGoal}
            latestCm={waist.at(-1)?.value ?? null}
            db={db}
            units={units}
            onDismiss={closeGoal}
            onClosed={() => focusElement(waistRowRef)}
            onSaved={onWaistSaved}
            onCleared={onWaistCleared}
          />
        ) : (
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
        )}
        <TargetStepsSheet
          key={`target-${targetSheet.n}`}
          open={targetSheet.open}
          target={targetSteps}
          avg7={stepsStats(steps, today, targetSteps).avg7}
          db={db}
          onDismiss={closeTarget}
          onClosed={() => focusElement(stepsRowRef)}
          onSaved={onTargetSaved}
        />
      </Overlay>
      <Overlay modal={backupModal}>
        {confirm && (
          <Dialog
            open={confirm.open}
            title="Import backup?"
            body={confirm.body}
            confirmLabel="Import"
            cancelLabel="Cancel"
            busy={op === 'apply'}
            onConfirm={onConfirmImport}
            onCancel={() => setConfirm((c) => c && { ...c, open: false })}
            onClosed={onConfirmClosed}
          />
        )}
        {importError && (
          <Dialog
            open={importError.open}
            title="Can't import this file"
            body={importError.body}
            confirmLabel="OK"
            onConfirm={() => setImportError((e) => e && { ...e, open: false })}
            onClosed={() => {
              setImportError(null);
              focusElement(importRef);
            }}
          />
        )}
        {celebration && (
          <BackupCelebration
            key={celebration.n}
            open={celebration.open}
            kind={celebration.kind}
            counts={celebration.counts}
            onClose={() => setCelebration((c) => c && { ...c, open: false })}
            onClosed={() => {
              setCelebration((c) => (c?.open ? c : null));
              focusElement(celebration.kind === 'import' ? importRef : exportRef);
            }}
          />
        )}
      </Overlay>
    </View>
  );
}
