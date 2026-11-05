import {
  router,
  useFocusEffect,
  useNavigation,
  usePreventRemove,
} from 'expo-router';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { BackHandler } from 'react-native';

import { useNavigationGuard } from '@/components/ui/NavigationGuard';
import type { useBodyEditor } from './useBodyEditor';

export function useEditorNavigation(editor: ReturnType<typeof useBodyEditor>) {
  const navigation = useNavigation();
  const guard = useNavigationGuard();
  const latest = useRef(editor);
  const [focused, setFocused] = useState(false);
  useLayoutEffect(() => {
    latest.current = editor;
  });
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      const unregister = guard.register((proceed) =>
        latest.current.requestChange(proceed),
      );
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          if (navigation.canGoBack()) return false; // The stack action runs usePreventRemove.
          router.replace('/'); // Replacement is guarded by the same stack hook.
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
  usePreventRemove(focused && (editor.dirty || editor.saving), ({ repeat }) => {
    latest.current.requestChange(repeat);
  });
  return useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
    else router.replace('/');
  }, [navigation]);
}
