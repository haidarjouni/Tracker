import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { useScheme } from '@/hooks/useScheme';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';
import { planOdometer, type OdometerPlan } from '@/lib/odometer';
import { spring } from '@/motion/springs';
import { colors, type ColorToken } from '@/theme/tokens';

type Token = 'display' | 'headline' | 'stat';
type Tone = 'text' | 'positive' | 'secondary';

type Props = {
  text: string;
  value: number | null;
  token: Token;
  tone: Tone;
  animate: boolean;
  delay: number;
  accessibilityLabel: string;
};

// Line box per token at font scale 1 (DESIGN.md §5.19); display and headline cap the scale at 1.3.
const LINE: Record<Token, number> = { display: 48, headline: 36, stat: 28 };
const CAP: Record<Token, number | undefined> = { display: 1.3, headline: 1.3, stat: undefined };
const CLASS: Record<Token, string> = {
  display: 'font-sans text-display font-semibold',
  headline: 'font-sans text-headline font-semibold',
  stat: 'font-sans text-stat font-semibold',
};
const TONE: Record<Tone, ColorToken> = { text: 'text', positive: 'positive', secondary: 'text-secondary' };
const tnum = { fontVariant: ['tabular-nums' as const] };

type Shown = { text: string; value: number | null; prev: string; plan: OdometerPlan; n: number };

export function Odometer({ text, value, token, tone, animate, delay, accessibilityLabel }: Props) {
  const c = colors[useScheme()];
  const reduced = useReducedMotion();
  const { fontScale } = useWindowDimensions();
  const line = LINE[token] * Math.min(fontScale, CAP[token] ?? fontScale);

  const [shown, setShown] = useState<Shown>({ text, value, prev: text, plan: { kind: 'none' }, n: 0 });
  if (text !== shown.text) {
    // A new value mid-roll: the new plan starts from the previous end state (shown.text).
    const plan = animate && !reduced ? planOdometer(shown.text, text, shown.value, value) : { kind: 'none' as const };
    setShown({ text, value, prev: shown.text, plan, n: shown.n + 1 });
  }

  // Tone: from the last target colour to the new one.
  const [tones, setTones] = useState({ from: tone, to: tone });
  if (tone !== tones.to) setTones({ from: tones.to, to: tone });
  const t = useSharedValue(1);
  const toned = useRef(tones);
  useEffect(() => {
    // Only a new tone plays; a hidden tab showing again re-runs this effect with the same one.
    if (tones.from === tones.to || toned.current === tones) return;
    toned.current = tones;
    t.set(0);
    t.set(animate ? withDelay(delay, withSpring(1, spring('effectsDefault'))) : 1);
  }, [tones, animate, delay, t]);
  const from = c[TONE[tones.from]];
  const to = c[TONE[tones.to]];
  const colorStyle = useAnimatedStyle(() => ({ color: interpolateColor(t.get(), [0, 1], [from, to]) }));

  const textProps = { className: CLASS[token], maxFontSizeMultiplier: CAP[token], style: [tnum, colorStyle] };
  const { plan } = shown;

  return (
    <View accessible accessibilityLabel={accessibilityLabel}>
      <View importantForAccessibility="no-hide-descendants" className="flex-row">
        {plan.kind === 'roll' ? (
          shown.text.split('').map((ch, i) =>
            plan.changed[i] ? (
              <RollCell
                key={`${shown.n}:${i}`}
                from={shown.prev[i]}
                to={ch}
                direction={plan.direction}
                line={line}
                delay={delay}
                textProps={textProps}
              />
            ) : (
              <Animated.Text key={i} {...textProps}>
                {ch}
              </Animated.Text>
            ),
          )
        ) : plan.kind === 'crossfade' ? (
          <Crossfade key={shown.n} from={shown.prev} to={shown.text} delay={delay} textProps={textProps} />
        ) : (
          <Animated.Text {...textProps}>{shown.text}</Animated.Text>
        )}
      </View>
    </View>
  );
}

type TextProps = { className: string; maxFontSizeMultiplier: number | undefined; style: object[] };

function RollCell({
  from,
  to,
  direction,
  line,
  delay,
  textProps,
}: {
  from: string;
  to: string;
  direction: 1 | -1;
  line: number;
  delay: number;
  textProps: TextProps;
}) {
  const p = useSharedValue(0);
  const outO = useSharedValue(1);
  const inO = useSharedValue(0);
  useEffect(() => {
    p.set(withDelay(delay, withSpring(1, spring('spatialDefault'))));
    outO.set(withDelay(delay, withSpring(0, spring('effectsFast'))));
    inO.set(withDelay(delay, withSpring(1, spring('effectsDefault'))));
  }, [delay, p, outO, inO]);
  // Up: the new glyph enters from below and the old one leaves upward; down is the mirror.
  const oldStyle = useAnimatedStyle(() => ({
    opacity: outO.get(),
    transform: [{ translateY: -direction * line * p.get() }],
  }));
  const newStyle = useAnimatedStyle(() => ({
    opacity: inO.get(),
    transform: [{ translateY: direction * line * (1 - p.get()) }],
  }));
  return (
    <View style={{ height: line, overflow: 'hidden' }}>
      <Animated.Text {...textProps} style={[...textProps.style, newStyle]}>
        {to}
      </Animated.Text>
      <Animated.Text {...textProps} style={[...textProps.style, StyleSheet.absoluteFill, oldStyle]}>
        {from}
      </Animated.Text>
    </View>
  );
}

function Crossfade({ from, to, delay, textProps }: { from: string; to: string; delay: number; textProps: TextProps }) {
  const k = useSharedValue(0);
  const outO = useSharedValue(1);
  useEffect(() => {
    k.set(withDelay(delay, withSpring(1, spring('effectsDefault'))));
    outO.set(withDelay(delay, withSpring(0, spring('effectsFast'))));
  }, [delay, k, outO]);
  const inStyle = useAnimatedStyle(() => ({ opacity: k.get() }));
  const outStyle = useAnimatedStyle(() => ({ opacity: outO.get() }));
  // Width snaps to the new value; the old one fades out on top, left-aligned.
  return (
    <View>
      <Animated.Text {...textProps} style={[...textProps.style, inStyle]}>
        {to}
      </Animated.Text>
      <Animated.Text {...textProps} style={[...textProps.style, { position: 'absolute', left: 0, top: 0 }, outStyle]}>
        {from}
      </Animated.Text>
    </View>
  );
}
