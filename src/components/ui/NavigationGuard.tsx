import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';

type Guard = (proceed: () => void) => void;
const GuardContext = createContext<{
  register: (guard: Guard) => () => void;
  leave: Guard;
} | null>(null);

export function NavigationGuardProvider({ children }: { children: ReactNode }) {
  const current = useRef<Guard | null>(null);
  const register = useCallback((guard: Guard) => {
    current.current = guard;
    return () => {
      if (current.current === guard) current.current = null;
    };
  }, []);
  const leave = useCallback((proceed: () => void) => {
    if (current.current) current.current(proceed);
    else proceed();
  }, []);
  const value = useMemo(() => ({ register, leave }), [register, leave]);
  return (
    <GuardContext.Provider value={value}>{children}</GuardContext.Provider>
  );
}

export function useNavigationGuard() {
  const context = useContext(GuardContext);
  if (!context) throw new Error('NavigationGuardProvider is missing.');
  return context;
}
