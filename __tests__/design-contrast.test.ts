import palettes from '@/theme/tokens.json';

function luminance(hex: string) {
  const channels = hex.match(/[a-f\d]{2}/gi)!.map((channel) => {
    const value = parseInt(channel, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

function contrast(first: string, second: string) {
  const values = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

describe.each(['light', 'dark'] as const)('%s design contrast', (mode) => {
  const colors = palettes[mode];

  it('keeps body text, supporting text, and status labels readable', () => {
    for (const surface of [
      colors.background,
      colors.surface.raised,
      colors.surface.sunken,
      colors.surface.overlay,
    ]) {
      for (const ink of [colors.foreground, colors.muted, colors.error]) {
        expect(contrast(ink, surface)).toBeGreaterThanOrEqual(4.5);
      }
    }
    expect(contrast(colors.error, colors.alert.surface)).toBeGreaterThanOrEqual(
      4.5,
    );
    expect(
      contrast(colors['accent-ink'], colors['accent-soft']),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrast(colors.foreground, colors['accent-soft']),
    ).toBeGreaterThanOrEqual(4.5);
    expect(contrast(colors['on-accent'], colors.accent)).toBeGreaterThanOrEqual(
      4.5,
    );
    expect(
      contrast(colors['on-accent'], colors['accent-pressed']),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps essential input boundaries visible', () => {
    expect(
      contrast(colors.border.control, colors.surface.sunken),
    ).toBeGreaterThanOrEqual(3);
    expect(
      contrast(colors.border.control, colors.surface.raised),
    ).toBeGreaterThanOrEqual(3);
  });
});
