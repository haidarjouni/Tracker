// Single source of truth for design tokens (design/DESIGN.md). Raw hex lives only here.
const dark = {
  bg: '#0D1113',
  surface: '#151A1D',
  'surface-raised': '#1B2125',
  'surface-sunken': '#242B30',
  line: '#2A3237',
  outline: '#6F7A78',
  text: '#F2F5F4',
  'text-secondary': '#A3ADAB',
  'text-disabled': '#6F7A78',
  accent: '#FFB547',
  'on-accent': '#0D1113',
  'accent-container': '#342B1B',
  'on-accent-container': '#FFB547',
  'now-dot': '#FFB547',
  data: '#5EEAD4',
  'data-raw': '#36786F',
  'data-quiet': '#34716A',
  positive: '#34D399',
  'positive-container': '#19342E',
  danger: '#FF8A80',
  'on-danger': '#0D1113',
  'chart-goal': '#A3ADAB',
  'chart-scrub': '#F2F5F4',
  focus: '#FFB547',
  'inverse-surface': '#F2F5F4',
  'inverse-text': '#0D1113',
  scrim: 'rgba(0, 0, 0, 0.6)',
};

export type ColorToken = keyof typeof dark;

const light: Record<ColorToken, string> = {
  bg: '#F2F5F4',
  surface: '#FFFFFF',
  'surface-raised': '#FFFFFF',
  'surface-sunken': '#E6EBEA',
  line: '#DCE2E0',
  outline: '#8A9492',
  text: '#0D1113',
  'text-secondary': '#55605E',
  'text-disabled': '#8A9492',
  accent: '#FFB547',
  'on-accent': '#0D1113',
  'accent-container': '#FFE9C8',
  'on-accent-container': '#0D1113',
  'now-dot': '#D97706',
  data: '#0E8C7E',
  'data-raw': '#62B4AB',
  'data-quiet': '#8DB5B0',
  positive: '#047857',
  'positive-container': '#E1EFEB',
  danger: '#C0392B',
  'on-danger': '#FFFFFF',
  'chart-goal': '#55605E',
  'chart-scrub': '#0D1113',
  focus: '#0D1113',
  'inverse-surface': '#0D1113',
  'inverse-text': '#F2F5F4',
  scrim: 'rgba(13, 17, 19, 0.4)',
};

export const colors: { dark: Record<ColorToken, string>; light: Record<ColorToken, string> } = {
  dark,
  light,
};

// px strings so 1 unit = 1 dp in the Tailwind theme
export const spacing = {
  0.5: '2px',
  1: '4px',
  2: '8px',
  3: '12px',
  4: '16px',
  5: '20px',
  6: '24px',
  8: '32px',
  10: '40px',
  12: '48px',
  16: '64px',
};

export const radius = { xs: '8px', sm: '12px', card: '20px', sheet: '28px', full: '9999px' };

// Same radii as numbers, for animated styles (Reanimated cannot read Tailwind classes)
export const radiusDp = { xs: 8, sm: 12, card: 20, sheet: 28, full: 9999 };

export const fontSize = {
  'display-lg': ['56px', { lineHeight: '64px', letterSpacing: '-1.12px' }],
  display: ['40px', { lineHeight: '48px', letterSpacing: '-0.8px' }],
  headline: ['28px', { lineHeight: '36px', letterSpacing: '-0.28px' }],
  'title-lg': ['22px', { lineHeight: '28px' }],
  stat: ['20px', { lineHeight: '28px' }],
  title: ['16px', { lineHeight: '24px' }],
  body: ['16px', { lineHeight: '24px' }],
  'body-sm': ['14px', { lineHeight: '20px' }],
  label: ['14px', { lineHeight: '20px', letterSpacing: '0.14px' }],
  caption: ['12px', { lineHeight: '16px', letterSpacing: '0.24px' }],
} as const;

export const stroke = {
  hairline: 1,
  goal: 1.5,
  goalDash: [6, 6],
  icon: 2,
  underline: 2,
  trend: 3,
  casing: 2,
  progress: 8,
};

export const motion = {
  durQuick: 120,
  easeStandard: [0.2, 0, 0, 1],
  easeSweep: [0.4, 0, 0.2, 1], // History filter working line, DESIGN.md §4.2
  springSpatialFast: { mass: 1, stiffness: 1400, damping: 67.3 },
  springSpatialDefault: { mass: 1, stiffness: 700, damping: 47.6 },
  springSpatialSlow: { mass: 1, stiffness: 300, damping: 31.2 },
  springReveal: { mass: 1, stiffness: 75, damping: 15.6 }, // theme reveal radius only, DESIGN.md §4.12
  springEffectsFast: { mass: 1, stiffness: 3800, damping: 123.3 },
  springEffectsDefault: { mass: 1, stiffness: 1600, damping: 80 },
  springEffectsSlow: { mass: 1, stiffness: 800, damping: 56.6 },
  pressScale: 0.97,
  pressScaleWide: 0.985,
  entranceRise: 8,
  staggerEntrance: 40,
  delayFollow: 100,
  delayCascade: 60,
  snackbarHold: 4000,
  snackbarHoldAction: 10000,
  revealOverscan: 24, // Phase 2, DESIGN.md §4.12
  // Launch intro v2, DESIGN.md §4.14 (ms from the intro's first frame F0 unless noted)
  launchHold: 50, // motion (mark move, guide, dot wait) starts here
  launchBarAt: 110, // crossbar ink starts (spring-spatial-default)
  launchStrokeAt: 200, // main stroke ink starts
  launchStroke: 320, // main stroke duration, easeLaunch; the dot lands at launchStrokeAt + launchStroke = 520
  easeLaunch: [0.4, 0.2, 0.8, 0.65],
  launchRipple: 380, // ripple duration, easeStandard
  launchRippleGrow: 18, // dp beyond the dot radius
  launchRippleWidth: [4, 1], // dp, start -> end
  launchRippleAlpha: 0.55, // start alpha of now-dot, -> 0
  launchWordAt: 560, // wordmark colour + rise start
  launchExitNotBefore: 900,
  launchMarkScale: 0.8, // final mark size / native splash mark size (stacked lockup)
  launchGhost: 0.2, // guide colour = mix(bg, text, launchGhost)
  launchGhostDot: 0.6, // dot scale while it waits to land
  launchSideMargin: 32, // dp, narrow-window clamp
  // Swipe-to-delete row, DESIGN.md §5.22 (History)
  swipeActivate: 16,
  swipeFailY: 10,
  swipeArm: 0.4, // fraction of row width
  swipeDisarm: 0.32, // fraction of row width
  swipeFling: 1.0, // dp/ms leftward
  swipeFlingMin: 0.2, // fraction of row width the fling must pass
  // History filter pending state, DESIGN.md §4.3
  pendingShowAfter: 150, // ms from the chip press before anything shows
  pendingMinVisible: 250, // ms a shown treatment stays
  pendingDim: 0.4, // content opacity while pending
  pendingSweep: 800, // ms per sweep of the working line
  // Backup celebration, DESIGN.md §4.13 (ms from mount unless noted)
  celebrateDisc: 60,
  celebrateBurst: 140,
  celebrateCheck: 180,
  celebrateText: 240, // headline; sub-line, counts, button follow at staggerEntrance (40) steps
  celebrateCount: 900, // count-up duration, easeStandard
  confetti: {
    count: 80,
    strokes: 50,
    dots: 30,
    strokeLength: 12,
    strokeWidth: 4,
    dotSize: 7,
    sizeJitter: [0.75, 1.25],
    spawnRadius: 24, // dp around the disc centre
    speed: [600, 1300], // dp/s, direction uniform 0-360°
    lift: 300, // dp/s subtracted from vy
    gravity: 1200, // dp/s²
    drag: 3, // 1/s, linear
    spin: [240, 720], // °/s, random sign
    flutter: [8, 14], // rad/s, strokes only (scaleY = cos)
    life: [2000, 2800], // ms
    fadeOut: 500, // ms, last part of life
  },
};

// Confetti colour weights per theme (DESIGN.md §4.11), token names read from `colors[scheme]`.
export const confettiColors: Record<'dark' | 'light', [ColorToken, number][]> = {
  dark: [
    ['accent', 0.35],
    ['data', 0.3],
    ['positive', 0.2],
    ['text', 0.15],
  ],
  light: [
    ['now-dot', 0.3],
    ['data', 0.3],
    ['positive', 0.25],
    ['accent', 0.15],
  ],
};

// '#0D1113' -> '13 17 19' (RGB channels for `rgb(var(--x) / <alpha-value>)`). rgba tokens (scrim) are skipped.
export function themeVars(scheme: 'light' | 'dark'): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const [token, value] of Object.entries(colors[scheme])) {
    if (!value.startsWith('#')) continue;
    const n = parseInt(value.slice(1), 16);
    vars[`--${token}`] = `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
  }
  return vars;
}
