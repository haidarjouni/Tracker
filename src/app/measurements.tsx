import { useLocalSearchParams } from 'expo-router';

import { localDate, validDate } from '@/features/body/model';
import BodyScreen from '@/features/body/screens/BodyScreen';

export default function MeasurementsRoute() {
  const { date } = useLocalSearchParams<{ date?: string | string[] }>();
  const today = localDate();
  const selected =
    typeof date === 'string' && validDate(date) && date <= today ? date : today;
  return <BodyScreen key={selected} initialDate={selected} />;
}
