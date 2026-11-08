import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export function PlaceholderScreen({ title }: { title: string }) {
  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top', 'left', 'right']}>
      <View className="motion-colors flex-1 items-center justify-center bg-background px-6">
        <Text
          accessibilityRole="header"
          className="motion-colors text-2xl font-semibold text-foreground"
        >
          {title}
        </Text>
      </View>
    </SafeAreaView>
  );
}
