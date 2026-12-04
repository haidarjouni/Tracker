import * as SplashScreen from 'expo-splash-screen';

// Three moments (design/pages/launch.md §4.3). Without the launch intro they are one: app ready hides the native
// splash and fires the listeners. With it: the intro's F0 (canvas drawn) hides the native splash, app ready only
// marks ready, and the intro's exit fires the listeners.
let ready = false;
let fired = false;
let intro = false;
let capTimer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const readyListeners = new Set<() => void>();

function run(set: Set<() => void>) {
  // One failing listener must not stop the others (or the entrance) from running.
  set.forEach((cb) => {
    try {
      cb();
    } catch (e) {
      console.error(e);
    }
  });
  set.clear();
}

function fire() {
  if (fired) return;
  fired = true;
  SplashScreen.hide();
  run(listeners);
}

// App ready: the first dashboard read settled, or the cap after migrations.
export function hideSplashOnce() {
  if (ready) return;
  ready = true;
  clearTimeout(capTimer);
  if (intro) run(readyListeners);
  else fire();
}

// Fires when the Dashboard entrance may start: app ready, or the intro's exit.
export function onSplashHidden(cb: () => void) {
  if (fired) cb();
  else listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function startSplashCap(ms = 500) {
  if (ready || capTimer) return;
  capTimer = setTimeout(hideSplashOnce, ms);
}

// The launch intro takes over the hide. Called before app ready can happen (migrations are still running).
export function beginIntro() {
  if (!fired) intro = true;
}

// The intro canvas has drawn (F0): the native splash can go.
export function introHandoff() {
  SplashScreen.hide();
}

export function onAppReady(cb: () => void) {
  if (ready) cb();
  else readyListeners.add(cb);
  return () => {
    readyListeners.delete(cb);
  };
}

// The exit hole starts opening: the Dashboard entrance starts under it. A second call does nothing.
export function introExit() {
  if (intro) fire();
}

// The intro could not play: back to today's path.
export function introFailed() {
  intro = false;
  readyListeners.clear();
  if (ready) fire();
}
