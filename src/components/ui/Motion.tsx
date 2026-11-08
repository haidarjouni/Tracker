import { cssInterop } from 'nativewind';
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type PropsWithChildren,
} from 'react';
import {
  AccessibilityInfo,
  Modal,
  type ModalProps,
  type ViewProps,
} from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

const ReducedMotionContext = createContext(true);
const AnimatedView = cssInterop(Animated.View, { className: 'style' });

export function MotionProvider({ children }: PropsWithChildren) {
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    let acceptInitial = true;
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (value) => {
        acceptInitial = false;
        setReduced(value);
      },
    );
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (acceptInitial) setReduced(value);
      })
      .catch(() => {});
    return () => {
      acceptInitial = false;
      subscription.remove();
    };
  }, []);
  return (
    <ReducedMotionContext.Provider value={reduced}>
      {children}
    </ReducedMotionContext.Provider>
  );
}

export function useReducedMotionPreference() {
  return useContext(ReducedMotionContext);
}

const enter = FadeIn.duration(180);
const exit = FadeOut.duration(140);
export const layoutTransition = LinearTransition.duration(220);

export function MotionView({
  transitionKey,
  style,
  ...props
}: ViewProps & { transitionKey?: string | number | boolean }) {
  const reduced = useReducedMotionPreference();
  const opacity = useSharedValue(1);
  useEffect(() => {
    if (transitionKey === undefined || reduced) {
      opacity.set(1);
      return;
    }
    opacity.set(0.65);
    opacity.set(withTiming(1, { duration: 180 }));
  }, [transitionKey, reduced, opacity]);
  return (
    <AnimatedView
      {...props}
      style={[style, { opacity }]}
      collapsable={false}
      entering={reduced ? undefined : enter}
      exiting={reduced ? undefined : exit}
      layout={reduced ? undefined : layoutTransition}
    />
  );
}

export function MotionModal(props: Omit<ModalProps, 'animationType'>) {
  const reduced = useReducedMotionPreference();
  return <Modal {...props} animationType={reduced ? 'none' : 'fade'} />;
}
