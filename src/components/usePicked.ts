import { useEffect, useRef, useState } from 'react';

// Shows a tap at once and reports it to the parent one frame later, so the parent's heavy commit never delays the indicator.
export function usePicked<T>(value: T) {
  const [seen, setSeen] = useState(value);
  const [picked, setPicked] = useState(value);
  if (seen !== value) {
    setSeen(value);
    setPicked(value);
  }
  const frame = useRef<number | null>(null);
  const snap = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancel = () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    if (snap.current !== null) clearTimeout(snap.current);
    frame.current = null;
    snap.current = null;
  };
  // The parent adopted (or changed) the value: nothing to snap back.
  useEffect(() => {
    if (snap.current !== null) clearTimeout(snap.current);
    snap.current = null;
  }, [value]);
  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      if (snap.current !== null) clearTimeout(snap.current);
    },
    [],
  );

  const pick = (next: T, deliver: () => void) => {
    cancel();
    // Re-tapping the selected item still reports it (date picker reopens, theme save retries).
    if (next !== picked) setPicked(next);
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      deliver();
      // The pick differs from what the parent holds (also after a second tap on a rejected item): snap back unless adopted.
      if (next === value) return;
      // shortcut: fixed 1 s wait for async parents, upgrade if a parent needs longer
      snap.current = setTimeout(() => {
        snap.current = null;
        setPicked(value);
      }, 1000);
    });
  };

  return { picked, pick };
}
