import { Tabs } from 'expo-router';
import { NavigationBar, type Destination } from '@/components/NavigationBar';
import { WeightDataProvider } from '@/hooks/useWeightData';
import { OverlayHost } from '@/ui/overlay';

// Order of the navigation bar. History goes between these two later: one route file + one entry here.
const DESTINATIONS: Destination[] = [
  { name: 'index', label: 'Dashboard', icon: 'bar-chart-2' },
  { name: 'settings', label: 'Settings', icon: 'settings' },
];

export default function TabsLayout() {
  return (
    <WeightDataProvider>
      <OverlayHost>
        <Tabs
          screenOptions={{ headerShown: false, animation: 'none' }}
          tabBar={(props) => <NavigationBar {...props} destinations={DESTINATIONS} />}
        >
          {DESTINATIONS.map((d) => (
            <Tabs.Screen key={d.name} name={d.name} />
          ))}
        </Tabs>
      </OverlayHost>
    </WeightDataProvider>
  );
}
