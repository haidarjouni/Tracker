import { ActivityIndicator, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppTheme } from '@/theme/AppThemeProvider';

import { ActionButton } from './ActionButton';

export function AppStartup({ onRetry }: { onRetry?: () => void }) {
  const { colors } = useAppTheme();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <View className="motion-colors flex-1 items-center justify-center gap-4 bg-background px-6">
        {onRetry ? (
          <>
            <Text className="motion-colors text-center font-body text-base text-foreground">
              Tracker couldn&apos;t open your local data.
            </Text>
            <ActionButton title="Try again" onPress={onRetry} />
          </>
        ) : (
          <>
            <ActivityIndicator
              color={colors.accent}
              accessibilityLabel="Loading Tracker"
            />
            <Text className="motion-colors font-body text-base text-muted">
              Preparing Tracker...
            </Text>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}
