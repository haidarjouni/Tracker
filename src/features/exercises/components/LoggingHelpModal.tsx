import { MotionModal } from '@/components/ui/Motion';
import { ScrollView, Text, View } from 'react-native';

import { ActionButton } from '@/components/ui/ActionButton';

export function LoggingHelpModal({
  visible,
  title,
  body,
  onClose,
}: {
  visible: boolean;
  title: string;
  body: string;
  onClose: () => void;
}) {
  return (
    <MotionModal visible={visible} transparent onRequestClose={onClose}>
      <View className="motion-colors flex-1 items-center justify-center bg-scrim/50 p-4">
        <View
          accessibilityViewIsModal
          className="motion-colors max-h-[90%] w-full max-w-[480px] rounded-3xl bg-surface-raised p-5"
        >
          <ScrollView contentContainerStyle={{ gap: 16 }}>
            <Text
              accessibilityRole="header"
              className="motion-colors font-heading-semibold text-2xl text-foreground"
            >
              {title}
            </Text>
            <Text className="motion-colors font-body text-base text-foreground">
              {body}
            </Text>
            <ActionButton title="OK" fullWidth onPress={onClose} />
          </ScrollView>
        </View>
      </View>
    </MotionModal>
  );
}
