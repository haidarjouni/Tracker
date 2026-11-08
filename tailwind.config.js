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
      fontFamily: {
        'heading-bold': ['Inter_600SemiBold'],
        'heading-semibold': ['Inter_600SemiBold'],
        body: ['Inter_400Regular'],
        'body-medium': ['Inter_500Medium'],
        'body-semibold': ['Inter_600SemiBold'],
        mono: ['JetBrainsMono_400Regular'],
        'mono-bold': ['JetBrainsMono_700Bold'],
      },
    },
  },
  plugins: [],
};
