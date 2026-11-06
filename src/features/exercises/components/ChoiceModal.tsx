import { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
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
    <Modal visible={visible} animationType="none" onRequestClose={close}>
      <SafeAreaView className="flex-1 bg-background">
        <View className="mx-auto w-full max-w-[640px] flex-1 gap-compact p-sp-3">
          <View className="flex-row items-center gap-sp-2">
            <Text
              accessibilityRole="header"
              className="flex-1 font-heading-semibold text-h3 text-foreground"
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
            className="min-h-[44px] rounded-control border border-border-control bg-surface-sunken px-compact py-sp-2 font-body text-body text-foreground"
          />
          <FlatList
            data={matches}
            keyExtractor={(item) => item.value}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <Text className="p-compact font-body text-small text-muted">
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
                className="min-h-[48px] flex-row items-center justify-between gap-compact border-b border-border-default py-compact focus:bg-accent-soft active:bg-surface-overlay"
              >
                <Text
                  className={`flex-1 font-body text-body ${item.value === value ? 'text-accent' : 'text-foreground'}`}
                >
                  {item.label}
                </Text>
                {item.value === value && (
                  <Text className="font-body-semibold text-small text-accent">
                    Selected
                  </Text>
                )}
              </Pressable>
            )}
          />
        </View>
      </SafeAreaView>
    </Modal>
  );
}
