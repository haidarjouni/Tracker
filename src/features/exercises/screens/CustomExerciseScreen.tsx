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
import { screenContent } from '@/components/ui/ScreenHeader';
import { useAppTheme } from '@/theme/AppThemeProvider';

import { CenteredHeader } from '../components/CenteredHeader';
import { CustomExerciseFields } from '../components/CustomExerciseFields';
import { useCustomExerciseEditor } from '../useCustomExerciseEditor';
import { useExerciseEditorNavigation } from '../useExerciseEditorNavigation';

export default function CustomExerciseScreen({
  id,
  initialName,
}: {
  id?: string;
  initialName?: string;
}) {
  const editor = useCustomExerciseEditor(id, initialName);
  const back = useExerciseEditorNavigation(editor);
  const { colors } = useAppTheme();
  const { show } = useSaveNotice();
  const [returnAfterSave, setReturnAfterSave] = useState(false);
  useEffect(() => {
    if (editor.saved && !editor.saving && returnAfterSave) {
      show('Exercise saved.');
      back();
    }
  }, [editor.saved, editor.saving, returnAfterSave, show, back]);

  return (
    <SafeAreaView className="motion-colors flex-1 bg-background">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={screenContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets
        >
          <CenteredHeader
            title={id ? 'Edit exercise' : 'Create exercise'}
            onBack={back}
          />
          <MotionView
            transitionKey={`${editor.loading}:${editor.loadError}:${editor.error}`}
            className="gap-6"
          >
            {editor.loading ? (
              <ActivityIndicator
                color={colors.accent}
                accessibilityLabel="Loading custom exercise"
              />
            ) : editor.loadError ? (
              <View className="gap-2">
                <Text
                  accessibilityRole="alert"
                  className="motion-colors font-body text-sm text-error"
                >
                  {editor.loadError}
                </Text>
                <ActionButton
                  title="Retry exercise"
                  secondary
                  onPress={() => void editor.load()}
                />
              </View>
            ) : (
              <>
                <CustomExerciseFields editor={editor} />
                {editor.error ? (
                  <Text
                    accessibilityRole="alert"
                    accessibilityLiveRegion="polite"
                    className="motion-colors rounded-xl bg-alert-surface p-3 font-body text-sm text-error"
                  >
                    {editor.error}
                  </Text>
                ) : null}
                <ActionButton
                  title={editor.saving ? 'Saving…' : 'Save exercise'}
                  fullWidth
                  disabled={editor.saving || editor.picking}
                  onPress={() => {
                    Keyboard.dismiss();
                    void editor.save().then((success) => {
                      if (success) setReturnAfterSave(true);
                    });
                  }}
                />
              </>
            )}
          </MotionView>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
