import { Tabs } from 'expo-router';
import { NavigationBar, type Destination } from '@/components/NavigationBar';
import { Prof } from '@/debug/perf';
import { TrackerDataProvider } from '@/hooks/useTrackerData';
import { OverlayHost } from '@/ui/overlay';

// Order of the navigation bar. A new tab is one route file + one entry here.
const DESTINATIONS: Destination[] = [
  { name: 'index', label: 'Dashboard', icon: 'bar-chart-2' },
  { name: 'history', label: 'History', icon: 'list' },
  { name: 'settings', label: 'Settings', icon: 'settings' },
];

export default function TabsLayout() {
  return (
    <TrackerDataProvider>
      <OverlayHost>
        <Prof id="tabs">
          {/* No activityEnabled: showing a hidden tab again re-runs all its effects (650-1000 ms on History, measured 2026-12-04). */}
          <Tabs
            screenOptions={{ headerShown: false, animation: 'none' }}
            screenLayout={({ children, route }) => <Prof id={`screen:${route.name}`}>{children}</Prof>}
            tabBar={(props) => <NavigationBar {...props} destinations={DESTINATIONS} />}
          >
            {DESTINATIONS.map((d) => (
              <Tabs.Screen key={d.name} name={d.name} />
            ))}
          </Tabs>
        </Prof>
      </OverlayHost>
    </TrackerDataProvider>
  );
}
