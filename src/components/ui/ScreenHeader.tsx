import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { IconButton } from './IconButton';

export const screenContent = {
  padding: 16,
  gap: 16,
  maxWidth: 640,
  width: '100%' as const,
  alignSelf: 'center' as const,
  paddingBottom: 24,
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
    <View className="flex-row items-center gap-sp-2">
      {back && <IconButton icon="left" label="Back" onPress={onBack} />}
      <View className="min-w-0 flex-1 gap-sp-1">
        <Text
          accessibilityRole="header"
          className="font-heading-semibold text-h1 text-foreground"
        >
          {title}
        </Text>
        {subtitle && (
          <Text className="font-body text-small text-muted">{subtitle}</Text>
        )}
      </View>
      {right}
    </View>
  );
}
