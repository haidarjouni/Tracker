import { Feather } from '@expo/vector-icons';
import type { BottomTabBarProps } from 'expo-router/tabs';
import type { ComponentProps } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useScheme } from '@/hooks/useScheme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { mark } from '@/debug/perf';
import { colors, radiusDp } from '@/theme/tokens';
import { useOverlayModal, useSetBarHeight } from '@/ui/overlay';

export type Destination = { name: string; label: string; icon: ComponentProps<typeof Feather>['name'] };

// Material 3 navigation bar drawn from tokens (DESIGN.md §5.4). No motion on switch, no press scale.
export function NavigationBar({ state, emitter, navigateToTab, destinations }: BottomTabBarProps & { destinations: Destination[] }) {
  const c = colors[useScheme()];
  const { bottom } = useSafeAreaInsets();
  const modal = useOverlayModal();
  const setBarHeight = useSetBarHeight();
  const current = state.routes[state.index]?.name;

  return (
    <View
      accessibilityRole="tablist"
      importantForAccessibility={modal ? 'no-hide-descendants' : 'auto'}
      onLayout={(e) => setBarHeight(e.nativeEvent.layout.height)}
      className="flex-row border-t border-line bg-surface"
      style={{ paddingBottom: bottom }}
    >
      {destinations.map((d) => {
        const route = state.routes.find((r) => r.name === d.name);
        const selected = d.name === current;
        const press = () => {
          mark(`nav:${d.name}`);
          if (!route || selected) return; // tapping the selected destination does nothing this phase
          const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!event.defaultPrevented) navigateToTab(route.key);
        };
        return (
          <Pressable
            key={d.name}
            role="tab"
            accessibilityLabel={d.label}
            accessibilityState={{ selected }}
            onPress={press}
            className="flex-1 items-center pb-4 pt-3"
          >
            <View
              className={`h-8 w-16 items-center justify-center overflow-hidden rounded-full ${selected ? 'bg-accent-container' : ''}`}
            >
              {/* Ripple bounded to the 64 x 32 indicator area (§5.4). */}
              <Pressable
                importantForAccessibility="no-hide-descendants"
                accessible={false}
                onPress={press}
                android_ripple={{ color: `${c.text}1F` }}
                style={{ borderRadius: radiusDp.full }}
                className="h-8 w-16 items-center justify-center"
              >
                <Feather name={d.icon} size={24} color={selected ? c['on-accent-container'] : c['text-secondary']} />
              </Pressable>
            </View>
            <Text
              className={`mt-1 text-center font-sans text-[12px] font-semibold leading-4 tracking-[0.12px] ${
                selected ? 'text-text' : 'text-text-secondary'
              }`}
            >
              {d.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
