import type { RefObject } from 'react';
import { AccessibilityInfo, type HostInstance } from 'react-native';

// Moves TalkBack focus to the element (sheet title on open, trigger on close).
export function focusElement(ref: RefObject<HostInstance | null>): void {
  if (ref.current) AccessibilityInfo.sendAccessibilityEvent(ref.current, 'focus');
}

export function announce(text: string): void {
  AccessibilityInfo.announceForAccessibility(text);
}
