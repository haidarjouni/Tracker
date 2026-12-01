import { requireOptionalNativeModule, type EventSubscription } from 'expo';

type Events = {
  onBackProgress: (e: { progress: number }) => void;
  onBackCancelled: () => void;
  onBackCommitted: () => void;
};

type PredictiveBackNative = {
  setEnabled(enabled: boolean): void;
  addListener<K extends keyof Events>(name: K, listener: Events[K]): EventSubscription;
};

// Null in Jest and in builds made before the module was added: callers fall back to BackHandler.
const native = requireOptionalNativeModule<PredictiveBackNative>('PredictiveBack');

export const isAvailable = native !== null;

export function setEnabled(enabled: boolean): void {
  native?.setEnabled(enabled);
}

// Several overlays (a sheet and its dialog) can need Back at once: the callback stays on while any holds it.
let holds = 0;
export function hold(): () => void {
  holds += 1;
  if (holds === 1) setEnabled(true);
  let released = false;
  return () => {
    if (released) return;
    released = true;
    holds -= 1;
    if (holds === 0) setEnabled(false);
  };
}

export function addListener<K extends keyof Events>(name: K, listener: Events[K]): EventSubscription | null {
  return native ? native.addListener(name, listener) : null;
}
