import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useFocusEffect, useNavigation, usePreventRemove } from 'expo-router';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentRef,
} from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionButton } from '@/components/ui/ActionButton';
import { useNavigationGuard } from '@/components/ui/NavigationGuard';
import { ThemeModeIcon } from '@/components/ui/ThemeModeIcon';
import { useAppTheme } from '@/theme/AppThemeProvider';

import { BodyHistoryPanel } from '../components/BodyHistoryPanel';
import { MeasurementField } from '../components/MeasurementField';
import {
  dateObject,
  formatSteps,
  localDate,
  parseSteps,
  shiftDate,
} from '../model';
import { measurementUnits, type BodyDraft, type UnitSystem } from '../types';
import { useBodyEditor } from '../useBodyEditor';
import { useLocalToday } from '../useLocalToday';

export default function BodyScreen() {
  const editor = useBodyEditor();
  const theme = useAppTheme();
  const { colors, mode } = theme;
  const today = useLocalToday();
  const navigation = useNavigation();
  const guard = useNavigationGuard();
  const formScroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const latest = useRef(editor);
  useLayoutEffect(() => {
    latest.current = editor;
  });
  const [picker, setPicker] = useState(false);
  const [focused, setFocused] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () =>
      setKeyboardVisible(true),
    );
    const hide = Keyboard.addListener('keyboardDidHide', () =>
      setKeyboardVisible(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  const formY = useRef(0);
  const fieldY = useRef<Partial<Record<keyof BodyDraft, number>>>({});
  const busy = editor.loading || editor.saving || editor.loadError;
  const units = measurementUnits[editor.unit];
  const stepTotal = parseSteps(editor.draft.steps);

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      const unregister = guard.register((proceed) =>
        latest.current.requestChange(proceed),
      );
      const back = BackHandler.addEventListener('hardwareBackPress', () => {
        latest.current.requestChange(() => {
          if (navigation.canGoBack()) navigation.goBack();
          else BackHandler.exitApp();
        });
        return true;
      });
      return () => {
        setFocused(false);
        unregister();
        back.remove();
      };
    }, [guard, navigation]),
  );

  usePreventRemove(focused && (editor.dirty || editor.saving), ({ repeat }) => {
    latest.current.requestChange(repeat);
  });

  function selectDate(date: string) {
    if (date === editor.date || date > today) return;
    editor.requestChange(() => {
      Keyboard.dismiss();
      void latest.current.load(date);
      formScroll.current?.scrollTo({ y: 0, animated: false });
    });
  }

  function selectUnit(unit: UnitSystem) {
    if (unit === editor.unit) return;
    editor.requestChange(() => {
      Keyboard.dismiss();
      void latest.current.switchUnit(unit);
    });
  }

  function focusField(key: keyof BodyDraft) {
    const offset = Math.max(0, formY.current + (fieldY.current[key] ?? 0) - 16);
    formScroll.current?.scrollTo({ y: offset, animated: false });
  }

  return (
    <SafeAreaView
      className="flex-1 bg-background"
      edges={['top', 'left', 'right']}
    >
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          ref={formScroll}
          style={{ flexGrow: 0, flexShrink: 1 }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={{
            padding: 16,
            paddingBottom: 8,
            maxWidth: 640,
            width: '100%',
            alignSelf: 'center',
          }}
        >
          <View>
            <View className="mb-compact flex-row flex-wrap items-center justify-between gap-sp-2">
              <Text
                accessibilityRole="header"
                className="font-heading-semibold text-h1 text-foreground"
              >
                Body tracking
              </Text>
              <Pressable
                accessibilityRole="switch"
                accessibilityLabel="Dark mode"
                accessibilityHint={
                  mode === 'dark'
                    ? 'Switch to light mode'
                    : 'Switch to dark mode'
                }
                accessibilityState={{
                  checked: mode === 'dark',
                  disabled: !theme.ready || theme.saving,
                }}
                disabled={!theme.ready || theme.saving}
                onPress={() => {
                  void theme.setMode(mode === 'dark' ? 'light' : 'dark');
                }}
                className="min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] border border-border-control bg-surface-raised p-sp-2 focus:border-accent active:bg-surface-overlay"
              >
                {({ pressed }) => (
                  <ThemeModeIcon
                    mode={mode === 'dark' ? 'light' : 'dark'}
                    color={colors.foreground}
                    backgroundColor={
                      pressed ? colors.surface.overlay : colors.surface.raised
                    }
                  />
                )}
              </Pressable>
            </View>
            {theme.error ? (
              <Text
                accessibilityRole="alert"
                className="mb-sp-2 font-body text-small text-error"
              >
                {theme.error}
              </Text>
            ) : null}

            <View className="mb-compact flex-row flex-wrap items-center gap-sp-2">
              <View className="max-w-full flex-row items-center rounded-[8px] border border-border-control bg-surface-raised">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Previous day"
                  accessibilityState={{
                    disabled: editor.loading || editor.saving,
                  }}
                  disabled={editor.loading || editor.saving}
                  onPress={() => selectDate(shiftDate(editor.date, -1))}
                  className="min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] focus:bg-accent-soft active:bg-surface-overlay"
                >
                  <Text
                    className={`font-body text-h3 ${editor.loading || editor.saving ? 'text-muted' : 'text-foreground'}`}
                  >
                    {'\u2039'}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Choose date, ${editor.date}`}
                  accessibilityState={{
                    disabled: editor.loading || editor.saving,
                  }}
                  disabled={editor.loading || editor.saving}
                  onPress={() => {
                    Keyboard.dismiss();
                    setPicker(true);
                  }}
                  className="min-h-[44px] min-w-0 shrink items-center justify-center px-sp-1 py-sp-2 focus:bg-accent-soft active:bg-surface-overlay"
                >
                  <Text className="text-center font-body-medium text-small text-foreground">
                    {editor.date === today
                      ? 'Today'
                      : dateObject(editor.date).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          ...(editor.date.slice(0, 4) !== today.slice(0, 4)
                            ? { year: 'numeric' }
                            : {}),
                        })}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Next day"
                  accessibilityState={{
                    disabled:
                      editor.date >= today || editor.loading || editor.saving,
                  }}
                  disabled={
                    editor.date >= today || editor.loading || editor.saving
                  }
                  onPress={() => selectDate(shiftDate(editor.date, 1))}
                  className="min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] focus:bg-accent-soft active:bg-surface-overlay"
                >
                  <Text
                    className={`font-body text-h3 ${editor.date >= today || editor.loading || editor.saving ? 'text-muted' : 'text-foreground'}`}
                  >
                    {'\u203a'}
                  </Text>
                </Pressable>
              </View>
              <View
                accessibilityRole="radiogroup"
                accessibilityLabel="Measurement units"
                className="flex-row flex-wrap self-start overflow-hidden rounded-[8px] border border-border-control bg-surface-raised"
              >
                {(['metric', 'imperial'] as const).map((unit) => (
                  <Pressable
                    key={unit}
                    accessibilityRole="radio"
                    accessibilityLabel={
                      unit === 'metric'
                        ? 'Metric, kg and cm'
                        : 'Imperial, lb and in'
                    }
                    accessibilityState={{
                      checked: editor.unit === unit,
                      disabled: busy,
                    }}
                    disabled={busy}
                    onPress={() => selectUnit(unit)}
                    className={`min-h-[44px] min-w-[44px] items-center justify-center border border-transparent px-sp-2 py-sp-2 focus:border-foreground ${editor.unit === unit ? 'bg-accent' : 'active:bg-surface-overlay'}`}
                  >
                    <Text
                      className={`font-body-medium text-small ${editor.unit === unit ? 'text-on-accent' : 'text-content-secondary'}`}
                    >
                      {unit === 'metric' ? 'kg' : 'lb'}
                    </Text>
                  </Pressable>
                ))}
              </View>
              {editor.date !== today && (
                <ActionButton
                  title="Today"
                  accessibilityLabel="Back to today"
                  secondary
                  disabled={editor.loading || editor.saving}
                  onPress={() => selectDate(today)}
                />
              )}
            </View>

            {picker && (
              <DateTimePicker
                value={dateObject(editor.date)}
                maximumDate={dateObject(today)}
                mode="date"
                presentation="dialog"
                themeVariant={mode}
                accentColor={colors.accent}
                onDismiss={() => setPicker(false)}
                onValueChange={(_, date) => {
                  setPicker(false);
                  selectDate(localDate(date));
                }}
              />
            )}
            {picker && Platform.OS === 'ios' && (
              <ActionButton
                title="Close date picker"
                secondary
                onPress={() => setPicker(false)}
              />
            )}

            {editor.loading ? (
              <View className="mb-sp-3 items-center gap-sp-2 rounded-card border border-border-default bg-surface-raised p-compact">
                <ActivityIndicator
                  color={colors.accent}
                  accessibilityLabel="Loading measurements"
                />
                <Text className="font-body text-small text-muted">
                  Loading measurements...
                </Text>
              </View>
            ) : editor.loadError ? (
              <View className="mb-sp-3 gap-sp-2 rounded-card border-l-[4px] border-error bg-alert-surface p-compact">
                <Text
                  accessibilityRole="alert"
                  className="font-body text-small text-foreground"
                >
                  Couldn&apos;t load this day.
                </Text>
                <ActionButton
                  title="Retry measurements"
                  secondary
                  onPress={() => {
                    void editor.load(editor.date);
                  }}
                />
              </View>
            ) : (
              <View
                onLayout={(event) => {
                  formY.current = event.nativeEvent.layout.y;
                }}
                className="mb-sp-3 gap-sp-2 rounded-card border border-border-default bg-surface-raised p-compact"
              >
                <View className="flex-row flex-wrap items-center justify-between gap-sp-2">
                  <Text
                    accessibilityRole="header"
                    className="font-heading-semibold text-h3 text-foreground"
                  >
                    Daily check-in
                  </Text>
                  <Text
                    className={`font-body-medium text-tiny ${editor.dirty ? 'text-accent' : 'text-muted'}`}
                  >
                    {editor.dirty
                      ? 'Unsaved'
                      : editor.record
                        ? 'Saved'
                        : 'Optional fields'}
                  </Text>
                </View>
                {(['weight', 'waist', 'steps'] as const).map((key) => (
                  <MeasurementField
                    key={key}
                    label={
                      key === 'weight'
                        ? 'Weight'
                        : key === 'waist'
                          ? 'Waist'
                          : 'Daily steps'
                    }
                    unit={key === 'steps' ? 'steps' : units[key]}
                    value={editor.draft[key]}
                    onChange={(text) => editor.edit(key, text)}
                    error={editor.errors[key]}
                    disabled={editor.saving}
                    placeholder={key === 'steps' ? 'e.g. 8' : undefined}
                    hint={
                      key === 'steps'
                        ? 'Optional. Below 100 means thousands: 2 means 2,000. 800 means 800. Decimals are allowed.'
                        : undefined
                    }
                    onFocus={() => focusField(key)}
                    onLayout={(event) => {
                      fieldY.current[key] = event.nativeEvent.layout.y;
                    }}
                  />
                ))}
                <Text
                  accessibilityLiveRegion="polite"
                  className="font-body text-small text-muted"
                >
                  {typeof stepTotal === 'number'
                    ? `${formatSteps(stepTotal)} steps (${stepTotal.toLocaleString('en-US')} total)`
                    : '2 = 2k; 20 = 20k; 800 = 0.8k'}
                </Text>
                {editor.error ? (
                  <View className="rounded-[8px] border-l-[4px] border-error bg-alert-surface p-sp-2">
                    <Text
                      accessibilityRole="alert"
                      className="font-body text-small text-foreground"
                    >
                      {editor.error}
                    </Text>
                  </View>
                ) : null}
                {editor.notice ? (
                  <Text
                    accessibilityLiveRegion="polite"
                    className="font-body-medium text-small text-success"
                  >
                    {editor.notice}
                  </Text>
                ) : null}
                <ActionButton
                  title={editor.saving ? 'Saving...' : 'Save measurements'}
                  disabled={!editor.dirty || editor.saving}
                  onPress={() => {
                    Keyboard.dismiss();
                    void editor.save();
                  }}
                />
                {editor.record && (
                  <Text className="font-body text-small text-muted">
                    Clear a value and save to remove it.
                  </Text>
                )}
              </View>
            )}
          </View>
        </ScrollView>
        <BodyHistoryPanel
          today={today}
          revision={editor.revision}
          unit={editor.unit}
          selectedDate={editor.date}
          disabled={editor.loading || editor.saving}
          visible={!keyboardVisible}
          onSelectDate={selectDate}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
