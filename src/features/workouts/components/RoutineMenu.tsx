import { MotionModal, MotionView } from '@/components/ui/Motion';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/ui/Icon';
import { useAppTheme } from '@/theme/AppThemeProvider';

export function RoutineMenu({
  name,
  actions,
  onClose,
}: {
  name: string;
  actions: {
    title: string;
    icon: IconName;
    destructive?: boolean;
    onPress: () => Promise<void> | void;
  }[];
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const writing = useRef(false);
  async function perform(action: () => Promise<void> | void) {
    if (writing.current) return;
    writing.current = true;
    setBusy(true);
    setError('');
    try {
      await action();
      onClose();
    } catch {
      setError('Couldn’t save this change. Try again.');
    } finally {
      writing.current = false;
      setBusy(false);
    }
  }
  function close() {
    if (!writing.current) onClose();
  }
  return (
    <MotionModal transparent visible onRequestClose={close}>
      <View className="motion-colors flex-1 justify-end bg-scrim/50">
        <Pressable
          accessibilityLabel="Dismiss options"
          accessibilityRole="button"
          onPress={close}
          disabled={busy}
          className="absolute inset-0"
        />
        <View
          accessibilityViewIsModal
          accessibilityLabel={`${name} options menu`}
          style={{ paddingBottom: Math.max(20, insets.bottom + 12) }}
          className="motion-colors max-h-[85%] w-full max-w-screen-sm self-center overflow-hidden rounded-t-3xl bg-surface-raised"
        >
          <View
            accessible={false}
            className="motion-colors mt-2 h-1 w-12 self-center rounded-full bg-muted/50"
          />
          <ScrollView>
            <MotionView transitionKey={error}>
              <View className="motion-colors border-b border-border-default px-5 py-5">
                <Text
                  accessibilityRole="header"
                  className="motion-colors text-center font-body-medium text-base text-foreground"
                >
                  {name}
                </Text>
              </View>
              <View className="motion-colors mx-5 mt-5 overflow-hidden rounded-2xl bg-background">
                {actions.map((action, index) => (
                  <Pressable
                    key={action.title}
                    accessibilityRole="button"
                    accessibilityLabel={action.title}
                    accessibilityState={{ disabled: busy }}
                    disabled={busy}
                    onPress={() => void perform(action.onPress)}
                    className={`min-h-16 flex-row items-center gap-4 border border-transparent px-5 py-4 transition-colors duration-150 ease-out focus:border-accent active:bg-surface-overlay motion-reduce:transition-none ${index < actions.length - 1 ? 'border-b-border-default' : ''}`}
                  >
                    <Icon
                      name={action.icon}
                      color={
                        busy
                          ? colors.muted
                          : action.destructive
                            ? colors.error
                            : colors.foreground
                      }
                    />
                    <Text
                      className={`motion-colors min-w-0 flex-1 font-body text-base ${busy ? 'text-muted' : action.destructive ? 'text-error' : 'text-foreground'}`}
                    >
                      {action.title}
                    </Text>
                  </Pressable>
                ))}
              </View>
              {!!error && (
                <Text
                  accessibilityRole="alert"
                  className="motion-colors px-5 pt-4 font-body text-sm text-error"
                >
                  {error}
                </Text>
              )}
            </MotionView>
          </ScrollView>
        </View>
      </View>
    </MotionModal>
  );
}
