import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ActionButton } from '@/components/ui/ActionButton';
import { useAppTheme } from '@/theme/AppThemeProvider';

export function NameDialog({
  title,
  label,
  initialName = '',
  onSave,
  onClose,
}: {
  title: string;
  label: string;
  initialName?: string;
  onSave: (name: string) => Promise<void>;
  onClose: () => void;
}) {
  const { colors } = useAppTheme();
  const [name, setName] = useState(initialName);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const writing = useRef(false);

  async function save() {
    if (writing.current || !name.trim()) return;
    writing.current = true;
    setBusy(true);
    setError('');
    try {
      await onSave(name.trim());
      onClose();
    } catch {
      setError('Couldn’t save this name. Try again.');
    } finally {
      writing.current = false;
      setBusy(false);
    }
  }

  return (
    <Modal
      transparent
      visible
      animationType="none"
      onRequestClose={() => {
        if (!writing.current) onClose();
      }}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1 justify-center bg-scrim/50 p-sp-3"
      >
        <View
          accessibilityViewIsModal
          className="max-h-[90%] w-full max-w-[480px] self-center rounded-card bg-surface-raised p-sp-3"
        >
          <ScrollView keyboardShouldPersistTaps="handled">
            <View className="gap-compact">
              <Text
                accessibilityRole="header"
                className="font-heading-semibold text-h3 text-foreground"
              >
                {title}
              </Text>
              <Text className="font-body-medium text-small text-foreground">
                {label}
              </Text>
              <TextInput
                accessibilityLabel={label}
                autoFocus
                editable={!busy}
                value={name}
                onChangeText={setName}
                onSubmitEditing={() => void save()}
                returnKeyType="done"
                placeholderTextColor={colors.muted}
                className="min-h-[48px] rounded-control border border-border-control bg-surface-sunken px-compact py-sp-2 font-body text-body text-foreground"
              />
              {!!error && (
                <Text
                  accessibilityRole="alert"
                  className="font-body text-small text-error"
                >
                  {error}
                </Text>
              )}
              <View className="flex-row flex-wrap justify-end gap-sp-2">
                <ActionButton
                  title="Cancel"
                  secondary
                  disabled={busy}
                  onPress={onClose}
                />
                <ActionButton
                  title={busy ? 'Saving…' : 'Save'}
                  disabled={busy || !name.trim()}
                  onPress={() => void save()}
                />
              </View>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
