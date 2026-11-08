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
    <View className="gap-2">
      <Text
        accessibilityRole="header"
        className="motion-colors font-body-semibold text-xl text-foreground"
      >
        Recent check-ins
      </Text>
      <View className="motion-colors rounded-3xl border border-border-default bg-surface-raised px-5">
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
