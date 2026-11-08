import { MotionView } from '@/components/ui/Motion';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionButton } from '@/components/ui/ActionButton';
import { useSaveNotice } from '@/components/ui/SaveNotice';
import { ScreenHeader, screenContent } from '@/components/ui/ScreenHeader';
import { useAppTheme } from '@/theme/AppThemeProvider';

import { EditorDateControl } from '../components/EditorDateControl';
import { MeasurementForm } from '../components/MeasurementForm';
import { useBodyEditor } from '../useBodyEditor';
import { useEditorNavigation } from '../useEditorNavigation';
import { useLocalToday } from '../useLocalToday';

export default function BodyScreen({ initialDate }: { initialDate?: string }) {
  const editor = useBodyEditor(initialDate);
  const today = useLocalToday();
  const back = useEditorNavigation(editor);
  const { show } = useSaveNotice();
  const { colors } = useAppTheme();
  const [returnAfterSave, setReturnAfterSave] = useState(false);
  // Navigate only once React has committed the saved, clean draft.
  useEffect(() => {
    if (!editor.notice || editor.saving) return;
    show(editor.notice);
    if (returnAfterSave) back();
  }, [editor.notice, editor.saving, returnAfterSave, show, back]);

  function selectDate(date: string) {
    if (date === editor.date || date > today) return;
    editor.requestChange(() => {
      Keyboard.dismiss();
      void editor.load(date);
    });
  }
  return (
    <SafeAreaView className="motion-colors flex-1 bg-background">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={screenContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets
        >
          <ScreenHeader title="Measurements" back onBack={back} />
          <EditorDateControl
            date={editor.date}
            today={today}
            disabled={editor.loading || editor.saving}
            onChange={selectDate}
          />
          <MotionView
            transitionKey={`${editor.date}:${editor.loading}:${editor.loadError}`}
            className="gap-6"
          >
            {editor.loading ? (
              <ActivityIndicator
                color={colors.accent}
                accessibilityLabel="Loading measurements"
              />
            ) : editor.loadError ? (
              <View className="motion-colors gap-2 rounded-3xl bg-alert-surface p-3">
                <Text
                  accessibilityRole="alert"
                  className="motion-colors font-body text-sm text-foreground"
                >
                  Couldn&apos;t load this day.
                </Text>
                <ActionButton
                  title="Retry measurements"
                  secondary
                  onPress={() => void editor.load(editor.date)}
                />
              </View>
            ) : (
              <MeasurementForm
                editor={editor}
                onSave={() => {
                  Keyboard.dismiss();
                  void editor.save().then((saved) => {
                    if (saved) setReturnAfterSave(true);
                  });
                }}
              />
            )}
          </MotionView>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
