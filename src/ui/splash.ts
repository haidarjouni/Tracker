import * as SplashScreen from 'expo-splash-screen';

let hidden = false;
let capTimer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

export function hideSplashOnce() {
  if (hidden) return;
  hidden = true;
  clearTimeout(capTimer);
  SplashScreen.hide();
  listeners.forEach((cb) => cb());
  listeners.clear();
}

export function onSplashHidden(cb: () => void) {
  if (hidden) cb();
  else listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function startSplashCap(ms = 500) {
  if (hidden || capTimer) return;
  capTimer = setTimeout(hideSplashOnce, ms);
}
