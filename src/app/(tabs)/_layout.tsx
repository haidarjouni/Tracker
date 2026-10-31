import { Tabs } from 'expo-router';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useNavigationGuard } from '@/components/ui/NavigationGuard';
import { useAppTheme } from '@/theme/AppThemeProvider';

export default function TabsLayout() {
  const guard = useNavigationGuard();
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const tabHeight = Math.max(44, Math.ceil(16 * fontScale + 12));
  return (
    <Tabs
      screenListeners={({ navigation, route }) => ({
        tabPress: (event) => {
          const state = navigation.getState();
          const current = state.routes[state.index];
          if (current.name !== 'body' || current.key === route.key) return;
          event.preventDefault();
          guard.leave(() => navigation.navigate(route.name));
        },
      })}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarAllowFontScaling: true,
        tabBarStyle: {
          backgroundColor: colors.surface.sunken,
          borderTopColor: colors.border.default,
          height: tabHeight + insets.bottom,
          minHeight: tabHeight + insets.bottom,
          paddingTop: 0,
          paddingBottom: insets.bottom,
        },
        tabBarItemStyle: { minHeight: tabHeight, paddingVertical: 0 },
        tabBarLabelStyle: {
          fontFamily: 'Inter_600SemiBold',
          fontSize: 12,
          lineHeight: 16,
          margin: 0,
        },
        tabBarHideOnKeyboard: true,
        tabBarIconStyle: { display: 'none' },
        tabBarLabelPosition: 'beside-icon',
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="body" options={{ title: 'Body' }} />
      <Tabs.Screen name="workouts" options={{ title: 'Workouts' }} />
      <Tabs.Screen name="exercises" options={{ title: 'Exercises' }} />
    </Tabs>
  );
}
