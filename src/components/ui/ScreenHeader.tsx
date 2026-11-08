import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { IconButton } from './IconButton';

export const screenContent = {
  padding: 20,
  gap: 24,
  maxWidth: 640,
  width: '100%' as const,
  alignSelf: 'center' as const,
  paddingBottom: 32,
};

export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export function ScreenHeader({
  title,
  subtitle,
  back = false,
  onBack = goBack,
  right,
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
  onBack?: () => void;
  right?: ReactNode;
}) {
  return (
    <View className="flex-row items-center gap-2">
      {back && <IconButton icon="left" label="Back" onPress={onBack} />}
      <View className="min-w-0 flex-1 gap-1">
        <Text
          accessibilityRole="header"
          className="motion-colors font-heading-semibold text-3xl text-foreground"
        >
          {title}
        </Text>
        {subtitle && (
          <Text className="motion-colors font-body text-sm text-muted">
            {subtitle}
          </Text>
        )}
      </View>
      {right}
    </View>
  );
}
