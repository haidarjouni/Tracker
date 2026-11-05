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
    <Text
      accessibilityLiveRegion="polite"
      className="rounded-control bg-accent-soft p-compact font-body-medium text-small text-accent"
    >
      {message}
    </Text>
  ) : null;
}
