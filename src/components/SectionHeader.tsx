import { Text } from 'react-native';

// DESIGN.md §5.20. `first`: sits space-4 under the top app bar instead of space-8 above.
export function SectionHeader({ label, first }: { label: string; first?: boolean }) {
  return (
    <Text
      accessibilityRole="header"
      className={`${first ? 'mt-4' : 'mt-8'} font-sans text-caption font-medium text-text-secondary`}
    >
      {label}
    </Text>
  );
}
