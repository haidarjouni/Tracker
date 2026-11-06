import { router } from 'expo-router';
import {
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/ui/Icon';
import { screenContent } from '@/components/ui/ScreenHeader';
import { useAppTheme } from '@/theme/AppThemeProvider';

function WorkoutAction({
  title,
  icon,
  disabled = false,
  onPress,
}: {
  title: string;
  icon: IconName;
  disabled?: boolean;
  onPress?: () => void;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={
        disabled ? 'Coming later' : 'Browse built-in and custom exercises'
      }
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className="min-h-[52px] flex-1 flex-row items-center justify-center gap-sp-2 rounded-control border border-transparent bg-surface-overlay px-compact py-compact focus:border-accent active:bg-accent-soft"
    >
      <Icon name={icon} color={disabled ? colors.muted : colors.foreground} />
      <Text
        className={`shrink font-body-semibold text-body ${disabled ? 'text-muted' : 'text-foreground'}`}
      >
        {title}
      </Text>
    </Pressable>
  );
}

export default function WorkoutsScreen() {
  const { colors } = useAppTheme();
  const { width, fontScale } = useWindowDimensions();
  const stack = width < 350 || fontScale > 1.3;
  return (
    <SafeAreaView
      className="flex-1 bg-background"
      edges={['top', 'left', 'right']}
    >
      <ScrollView contentContainerStyle={screenContent}>
        <View className="min-h-[52px] flex-row items-center justify-center gap-sp-1">
          <Text
            accessibilityRole="header"
            className="font-heading-semibold text-h1 text-foreground"
          >
            Workout
          </Text>
        </View>
        <View className="flex-row">
          <WorkoutAction title="Start Empty Workout" icon="plus" disabled />
        </View>
        <View className="mt-sp-2 gap-sp-2">
          <View className="min-h-[44px] flex-row items-center justify-between gap-sp-2">
            <Text
              accessibilityRole="header"
              className="font-body-semibold text-h3 text-foreground"
            >
              Routines
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Create routine folder"
              accessibilityHint="Coming later"
              accessibilityState={{ disabled: true }}
              disabled
              className="h-[44px] w-[44px] items-center justify-center rounded-control"
            >
              <Icon name="folder" color={colors.muted} />
            </Pressable>
          </View>
          <View className={stack ? 'gap-sp-2' : 'flex-row gap-sp-2'}>
            <WorkoutAction title="New Routine" icon="clipboard" disabled />
            <WorkoutAction
              title="Explore"
              icon="search"
              onPress={() => router.push('/exercises')}
            />
          </View>
          <Text className="font-body text-small text-muted">
            Routines and workout logging are coming later.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
