const { light } = require('./src/theme/tokens.json');

// Keep semantic classes identical in both modes; the root supplies their values.
function variableColors(palette, path = []) {
  return Object.fromEntries(
    Object.entries(palette).map(([key, value]) => {
      const name = key === 'DEFAULT' ? path : [...path, key];
      return [
        key,
        typeof value === 'string'
          ? `rgb(var(--color-${name.join('-')}) / <alpha-value>)`
          : variableColors(value, name),
      ];
    }),
  );
}

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: variableColors(light),
      spacing: {
        'sp-1': '4px',
        'sp-2': '8px',
        compact: '12px',
        'sp-3': '16px',
        'sp-4': '24px',
        'sp-5': '32px',
        'sp-6': '48px',
      },
      borderRadius: { control: '12px', card: '16px', pill: '9999px' },
      fontFamily: {
        'heading-bold': ['Inter_600SemiBold'],
        'heading-semibold': ['Inter_600SemiBold'],
        body: ['Inter_400Regular'],
        'body-medium': ['Inter_500Medium'],
        'body-semibold': ['Inter_600SemiBold'],
        mono: ['JetBrainsMono_400Regular'],
        'mono-bold': ['JetBrainsMono_700Bold'],
      },
      fontSize: {
        h1: ['24px', { lineHeight: '30px' }],
        h3: ['20px', { lineHeight: '26px' }],
        h4: ['16px', { lineHeight: '24px' }],
        measurement: ['28px', { lineHeight: '36px' }],
        body: ['16px', { lineHeight: '24px' }],
        small: ['14px', { lineHeight: '21px' }],
        tiny: ['12px', { lineHeight: '16px' }],
        mono: ['14px', { lineHeight: '20px' }],
      },
    },
  },
  plugins: [],
};
