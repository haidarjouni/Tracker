import { StyleSheet, View } from 'react-native';

import type { ThemeMode } from '@/theme/AppThemeProvider';

const RAYS = [0, 45, 90, 135, 180, 225, 270, 315];

export function ThemeModeIcon({
  mode,
  color,
  backgroundColor,
}: {
  mode: ThemeMode;
  color: string;
  backgroundColor: string;
}) {
  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={styles.frame}
    >
      {mode === 'light' ? (
        <>
          <View style={[styles.sun, { borderColor: color }]} />
          {RAYS.map((angle) => (
            <View
              key={angle}
              style={[
                styles.rayFrame,
                { transform: [{ rotate: `${angle}deg` }] },
              ]}
            >
              <View style={[styles.ray, { backgroundColor: color }]} />
            </View>
          ))}
        </>
      ) : (
        <>
          <View style={[styles.moon, { backgroundColor: color }]} />
          <View style={[styles.moonCutout, { backgroundColor }]} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { width: 20, height: 20, overflow: 'hidden' },
  sun: {
    position: 'absolute',
    left: 6,
    top: 6,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
  },
  rayFrame: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  ray: {
    position: 'absolute',
    left: 9.25,
    top: 0,
    width: 1.5,
    height: 3.5,
    borderRadius: 1,
  },
  moon: {
    position: 'absolute',
    left: 2,
    top: 2,
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  moonCutout: {
    position: 'absolute',
    left: 8,
    top: 0,
    width: 14,
    height: 14,
    borderRadius: 7,
  },
});
