const { spacing, radius, fontSize } = require('./src/theme/tokens.ts');

const c = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        bg: c('bg'),
        surface: { DEFAULT: c('surface'), raised: c('surface-raised'), sunken: c('surface-sunken') },
        line: c('line'),
        outline: c('outline'),
        text: { DEFAULT: c('text'), secondary: c('text-secondary'), disabled: c('text-disabled') },
        accent: {
          DEFAULT: c('accent'),
          on: c('on-accent'),
          container: c('accent-container'),
          'on-container': c('on-accent-container'),
        },
        'now-dot': c('now-dot'),
        data: { DEFAULT: c('data'), raw: c('data-raw'), quiet: c('data-quiet') },
        positive: { DEFAULT: c('positive'), container: c('positive-container') },
        danger: { DEFAULT: c('danger'), on: c('on-danger') },
        'chart-goal': c('chart-goal'),
        'chart-scrub': c('chart-scrub'),
        focus: c('focus'),
        inverse: { surface: c('inverse-surface'), text: c('inverse-text') },
      },
      // One family; the expo-font plugin maps weights to faces on Android.
      fontFamily: { sans: ['Manrope'] },
      fontSize,
      spacing,
      borderRadius: radius,
      borderWidth: { hairline: '1px', DEFAULT: '1px', 2: '2px' },
    },
  },
};
