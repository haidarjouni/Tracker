import { useLocalSearchParams } from 'expo-router';

import TrendsScreen from '@/features/home/screens/TrendsScreen';

export default function TrendsRoute() {
  const { metric } = useLocalSearchParams<{ metric?: string | string[] }>();
  const selected = metric === 'waist' || metric === 'steps' ? metric : 'weight';
  return <TrendsScreen key={selected} initialMetric={selected} />;
}
