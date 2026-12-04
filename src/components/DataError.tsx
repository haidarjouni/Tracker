import { Feather } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import { useScheme } from '@/hooks/useScheme';
import { Button } from '@/components/Button';
import { colors } from '@/theme/tokens';

// The database error block (dashboard.md §9), shared by every tab. History names its own title (history.md §9).
export function DataError({ onRetry, title = "Couldn't open your data" }: { onRetry: () => void; title?: string }) {
  const c = colors[useScheme()];
  return (
    <View className="flex-1 items-center justify-center gap-y-3 px-8">
      <Feather name="alert-circle" size={24} color={c.danger} />
      <Text role="heading" className="text-center font-sans text-title font-semibold text-text">
        {title}
      </Text>
      <Text className="text-center font-sans text-body-sm font-normal text-text-secondary">
        Tracker couldn&apos;t read its database on this device. Try again, or close and reopen the app.
      </Text>
      <Button variant="tonal" label="Try again" onPress={onRetry} />
    </View>
  );
}
