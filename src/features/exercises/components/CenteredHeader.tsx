import type { ReactNode } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';

import { IconButton } from '@/components/ui/IconButton';
import { goBack } from '@/components/ui/ScreenHeader';

export function CenteredHeader({
  title,
  back = true,
  right,
  onBack = goBack,
}: {
  title: string;
  back?: boolean;
  right?: ReactNode;
  onBack?: () => void;
}) {
  const { width, fontScale } = useWindowDimensions();
  const sideWidth = Math.ceil(72 * Math.max(1, fontScale));
  const stacked =
    sideWidth * 2 + 120 * fontScale + 16 > Math.min(width, 640) - 40;
  const heading = (
    <Text
      accessibilityRole="header"
      className="motion-colors min-w-0 flex-1 text-center font-heading-semibold text-3xl text-foreground"
    >
      {title}
    </Text>
  );
  const backButton = back && (
    <IconButton icon="left" label="Back" onPress={onBack} />
  );
  if (stacked) {
    return (
      <View className="gap-1">
        <View className="flex-row">{heading}</View>
        <View className="flex-row items-center justify-between gap-2">
          <View>{backButton}</View>
          <View className="items-end">{right}</View>
        </View>
      </View>
    );
  }
  return (
    <View className="flex-row items-center gap-2">
      <View style={{ width: sideWidth }} className="shrink-0 items-start">
        {backButton}
      </View>
      {heading}
      <View style={{ width: sideWidth }} className="shrink-0 items-end">
        {right}
      </View>
    </View>
  );
}
