import { useFocusEffect } from 'expo-router';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type PropsWithChildren,
} from 'react';
import { AccessibilityInfo, Text } from 'react-native';
import { MotionView } from './Motion';

const NoticeContext = createContext({
  message: '',
  show: (_message: string) => {},
});

export function SaveNoticeProvider({ children }: PropsWithChildren) {
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (!message) return;
    const timeout = setTimeout(() => setMessage(''), 3500);
    return () => clearTimeout(timeout);
  }, [message]);
  return (
    <NoticeContext.Provider value={{ message, show: setMessage }}>
      {children}
    </NoticeContext.Provider>
  );
}

export function useSaveNotice() {
  return useContext(NoticeContext);
}

export function SaveNotice() {
  const { message } = useSaveNotice();
  useFocusEffect(
    useCallback(() => {
      if (message) AccessibilityInfo.announceForAccessibility(message);
    }, [message]),
  );
  return message ? (
    <MotionView transitionKey={message}>
      <Text
        accessibilityLiveRegion="polite"
        className="motion-colors rounded-xl bg-accent-soft p-3 font-body-medium text-sm text-accent-ink"
      >
        {message}
      </Text>
    </MotionView>
  ) : null;
}
