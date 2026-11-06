import {
  router,
  useFocusEffect,
  useNavigation,
  usePreventRemove,
} from 'expo-router';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { BackHandler } from 'react-native';

import { useNavigationGuard } from '@/components/ui/NavigationGuard';

type EditorGuard = {
  dirty: boolean;
  saving: boolean;
  requestChange: (proceed: () => void) => void;
};

export function useExerciseEditorNavigation(editor: EditorGuard) {
  const navigation = useNavigation();
  const guard = useNavigationGuard();
  const latest = useRef(editor);
  const [focused, setFocused] = useState(false);
  useLayoutEffect(() => {
    latest.current = editor;
  });
  const back = useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
    else router.replace('/exercises');
  }, [navigation]);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      const unregister = guard.register((proceed) =>
        latest.current.requestChange(proceed),
      );
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          if (navigation.canGoBack()) return false;
          router.replace('/exercises');
          return true;
        },
      );
      return () => {
        setFocused(false);
        unregister();
        subscription.remove();
      };
    }, [guard, navigation]),
  );
  usePreventRemove(focused && (editor.dirty || editor.saving), ({ repeat }) =>
    latest.current.requestChange(repeat),
  );
  return back;
}
