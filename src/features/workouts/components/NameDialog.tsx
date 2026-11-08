import { MotionModal, MotionView } from '@/components/ui/Motion';
import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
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
    <MotionModal
      transparent
      visible
      onRequestClose={() => {
        if (!writing.current) onClose();
      }}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="motion-colors flex-1 justify-center bg-scrim/50 p-4"
      >
        <View
          accessibilityViewIsModal
          className="motion-colors max-h-[90%] w-full max-w-[480px] self-center rounded-3xl bg-surface-raised p-5"
        >
          <ScrollView keyboardShouldPersistTaps="handled">
            <MotionView transitionKey={error} className="gap-3">
              <Text
                accessibilityRole="header"
                className="motion-colors border-b border-border-default pb-4 text-center font-heading-semibold text-xl text-foreground"
              >
                {title}
              </Text>
              <Text className="motion-colors font-body-medium text-base text-foreground">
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
                className="motion-colors min-h-14 rounded-xl border border-border-control bg-surface-sunken px-4 py-3 font-body text-base text-foreground"
              />
              {!!error && (
                <Text
                  accessibilityRole="alert"
                  className="motion-colors font-body text-sm text-error"
                >
                  {error}
                </Text>
              )}
              <View className="flex-row flex-wrap justify-end gap-2">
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
            </MotionView>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </MotionModal>
  );
}
