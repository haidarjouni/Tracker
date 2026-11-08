import { MotionModal, MotionView } from '@/components/ui/Motion';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui/IconButton';
import { useAppTheme } from '@/theme/AppThemeProvider';

export function ChoiceModal({
  visible,
  title,
  options,
  value,
  onSelect,
  onClose,
}: {
  visible: boolean;
  title: string;
  options: readonly { value: string; label: string }[];
  value?: string;
  onSelect: (value: string) => void;
  onClose: () => void;
}) {
  const { colors } = useAppTheme();
  const [query, setQuery] = useState('');
  const close = () => {
    setQuery('');
    onClose();
  };
  const matches = useMemo(
    () =>
      options.filter((option) =>
        option.label.toLocaleLowerCase().includes(query.toLocaleLowerCase()),
      ),
    [options, query],
  );
  return (
    <MotionModal visible={visible} onRequestClose={close}>
      <SafeAreaView className="motion-colors flex-1 bg-background">
        <View className="mx-auto w-full max-w-screen-sm flex-1 gap-3 p-4">
          <View className="flex-row items-center gap-2">
            <Text
              accessibilityRole="header"
              className="motion-colors flex-1 font-heading-semibold text-2xl text-foreground"
            >
              {title}
            </Text>
            <IconButton icon="close" label="Close choices" onPress={close} />
          </View>
          <TextInput
            value={query}
            onChangeText={setQuery}
            accessibilityLabel={`Search ${title.toLowerCase()}`}
            placeholder="Search choices"
            placeholderTextColor={colors.muted}
            className="motion-colors min-h-12 rounded-xl border border-border-control bg-surface-sunken px-3 py-2 font-body text-base text-foreground"
          />
          <MotionView className="flex-1" transitionKey={query}>
            <FlatList
              data={matches}
              keyExtractor={(item) => item.value}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={
                <Text className="motion-colors p-3 font-body text-sm text-muted">
                  No matching choices
                </Text>
              }
              renderItem={({ item }) => (
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ checked: item.value === value }}
                  onPress={() => {
                    onSelect(item.value);
                    close();
                  }}
                  className="min-h-12 flex-row items-center justify-between gap-3 border-b border-border-default py-3 transition-colors duration-150 ease-out focus:bg-accent-soft active:bg-surface-overlay motion-reduce:transition-none"
                >
                  <Text
                    className={`motion-colors flex-1 font-body text-base ${item.value === value ? 'text-accent-ink' : 'text-foreground'}`}
                  >
                    {item.label}
                  </Text>
                  {item.value === value && (
                    <Text className="motion-colors font-body-semibold text-sm text-accent-ink">
                      Selected
                    </Text>
                  )}
                </Pressable>
              )}
            />
          </MotionView>
        </View>
      </SafeAreaView>
    </MotionModal>
  );
}
