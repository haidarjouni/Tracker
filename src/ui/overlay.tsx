import { createContext, use, useId, useLayoutEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Snackbar, type SnackbarMessage } from '@/components/Snackbar';

// One overlay layer above the tab screens and the navigation bar (DESIGN.md §5.11). Z-order: snackbar, then
// sheets (their dialogs render right after them, so above). The theme reveal sits above all of it, in ThemeRoot.
type Layer = { node: ReactNode; modal: boolean };
type Snack = SnackbarMessage & { delay: number };

function createStore() {
  const layers = new Map<string, Layer>();
  let snack: Snack | null = null;
  let snackId = 0;
  let barHeight = 0;
  let version = 0;
  const subs = new Set<() => void>();
  const emit = () => {
    version += 1;
    subs.forEach((s) => s());
  };
  return {
    subscribe(cb: () => void) {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    version: () => version,
    layers: () => [...layers.entries()],
    modal: () => [...layers.values()].some((l) => l.modal),
    snack: () => snack,
    barHeight: () => barHeight,
    setLayer(id: string, layer: Layer | null) {
      if (layer) layers.set(id, layer);
      else layers.delete(id);
      emit();
    },
    showSnack(text: string, action?: SnackbarMessage['action'], delay = 0) {
      snackId += 1;
      snack = { id: snackId, text, action, delay };
      emit();
    },
    // Without an id: dismiss whatever shows (opening a sheet ends the Undo window, §5.13).
    hideSnack(id?: number) {
      if (snack && (id === undefined || snack.id === id)) {
        snack = null;
        emit();
      }
    },
    setBarHeight(h: number) {
      if (h === barHeight) return;
      barHeight = h;
      emit();
    },
  };
}

type Store = ReturnType<typeof createStore>;
const Ctx = createContext<Store | null>(null);

function useStore(): Store {
  const store = use(Ctx);
  if (!store) throw new Error('Overlay used outside OverlayHost');
  return store;
}

function useSelect<T>(read: (s: Store) => T): T {
  const store = useStore();
  useSyncExternalStore(store.subscribe, store.version);
  return read(store);
}

export function OverlayHost({ children }: { children: ReactNode }) {
  const [store] = useState(createStore);
  return (
    <Ctx value={store}>
      {children}
      <OverlayLayer />
    </Ctx>
  );
}

// Its own subscriber, so overlay changes re-render only this layer, never the screens that feed it.
function OverlayLayer() {
  const store = useStore();
  const layers = useSelect((s) => s.layers());
  const snack = useSelect((s) => s.snack());
  const bar = useSelect((s) => s.barHeight());
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Snackbar message={snack} onHidden={store.hideSnack} delay={snack?.delay ?? 0} bottom={bar + 16} />
      {layers.map(([id, l]) => (
        <View key={id} style={StyleSheet.absoluteFill} pointerEvents="box-none">
          {l.node}
        </View>
      ))}
    </View>
  );
}

// Renders its children in the overlay layer. `modal`: a sheet or dialog is open, so the navigation bar is
// hidden from TalkBack like the screen content.
export function Overlay({ modal, children }: { modal: boolean; children: ReactNode }) {
  const store = useStore();
  const id = useId();
  useLayoutEffect(() => {
    store.setLayer(id, { node: children, modal });
  });
  useLayoutEffect(() => () => store.setLayer(id, null), [store, id]);
  return null;
}

export function useSnackbar() {
  const store = useStore();
  return { showSnack: store.showSnack, hideSnack: store.hideSnack };
}

export const useOverlayModal = () => useSelect((s) => s.modal());
export const useSetBarHeight = () => useStore().setBarHeight;
