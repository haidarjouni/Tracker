import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { ActionButton } from '@/components/ui/ActionButton';
import { HistoryRow } from '@/features/body/components/HistoryRow';
import type { BodyRecord, UnitSystem } from '@/features/body/types';

export function RecentCheckIns({
  records,
  today,
  unit,
}: {
  records: BodyRecord[];
  today: string;
  unit: UnitSystem;
}) {
  const recent = records.slice(-3).reverse();
  if (!recent.length) return null;
  return (
    <View className="gap-sp-2">
      <Text
        accessibilityRole="header"
        className="font-body-semibold text-h4 text-foreground"
      >
        Recent check-ins
      </Text>
      <View className="rounded-card bg-surface-raised px-compact">
        {recent.map((record) => (
          <HistoryRow
            key={record.date}
            date={record.date}
            today={today}
            record={record}
            unit={unit}
            onPress={() =>
              router.push({
                pathname: '/measurements',
                params: { date: record.date },
              })
            }
          />
        ))}
      </View>
      <ActionButton
        title="View history"
        secondary
        onPress={() => router.navigate('/history')}
      />
    </View>
  );
}
