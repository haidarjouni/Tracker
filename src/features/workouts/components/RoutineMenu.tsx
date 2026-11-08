import { useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActionButton } from '@/components/ui/ActionButton';

export function RoutineMenu({
  name,
  actions,
  onClose,
}: {
  name: string;
  actions: { title: string; onPress: () => Promise<void> | void }[];
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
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
    <Modal transparent visible animationType="none" onRequestClose={close}>
      <View className="flex-1 justify-end bg-scrim/50">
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
          style={{ paddingBottom: Math.max(16, insets.bottom) }}
          className="max-h-[85%] w-full max-w-[640px] self-center rounded-t-card bg-surface-raised p-sp-3"
        >
          <ScrollView contentContainerStyle={{ gap: 12 }}>
            <Text
              accessibilityRole="header"
              className="font-heading-semibold text-h3 text-foreground"
            >
              {name}
            </Text>
            {actions.map((action) => (
              <ActionButton
                key={action.title}
                title={action.title}
                fullWidth
                secondary
                disabled={busy}
                onPress={() => void perform(action.onPress)}
              />
            ))}
            {!!error && (
              <Text
                accessibilityRole="alert"
                className="font-body text-small text-error"
              >
                {error}
              </Text>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
