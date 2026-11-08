import { MotionView } from '@/components/ui/Motion';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionButton } from '@/components/ui/ActionButton';
import { ScreenHeader, screenContent } from '@/components/ui/ScreenHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useUnitPreference } from '@/features/body/useUnitPreference';
import { useAppTheme } from '@/theme/AppThemeProvider';

export default function SettingsScreen() {
  const theme = useAppTheme();
  const preference = useUnitPreference();
  return (
    <SafeAreaView className="motion-colors flex-1 bg-background">
      <ScrollView contentContainerStyle={screenContent}>
        <MotionView
          transitionKey={`${theme.mode}:${preference.unit}:${preference.loading}:${preference.error}:${theme.error}`}
          className="gap-6"
        >
          <ScreenHeader title="Settings" back />
          <View className="motion-colors gap-3 rounded-3xl bg-surface-raised p-5">
            <Text
              accessibilityRole="header"
              className="motion-colors font-body-semibold text-xl text-foreground"
            >
              Appearance
            </Text>
            <SegmentedControl
              label="Appearance"
              options={
                [
                  { label: 'Light', value: 'light' },
                  { label: 'Dark', value: 'dark' },
                ] as const
              }
              value={theme.mode}
              disabled={!theme.ready || theme.saving}
              onChange={(mode) => void theme.setMode(mode)}
            />
            {theme.error ? (
              <Text
                accessibilityRole="alert"
                className="motion-colors font-body text-sm text-error"
              >
                {theme.error}
              </Text>
            ) : null}
          </View>
          <View className="motion-colors gap-3 rounded-3xl bg-surface-raised p-5">
            <Text
              accessibilityRole="header"
              className="motion-colors font-body-semibold text-xl text-foreground"
            >
              Measurement units
            </Text>
            <Text className="motion-colors font-body text-sm text-muted">
              {preference.loading
                ? 'Loading units…'
                : 'Used throughout your measurements and trends.'}
            </Text>
            <SegmentedControl
              label="Measurement units"
              options={
                [
                  { label: 'Metric · kg, cm', value: 'metric' },
                  { label: 'Imperial · lb, in', value: 'imperial' },
                ] as const
              }
              value={preference.unit}
              disabled={
                preference.loading || preference.saving || !!preference.error
              }
              onChange={(unit) => void preference.save(unit)}
            />
            {preference.error ? (
              <View className="gap-2">
                <Text
                  accessibilityRole="alert"
                  className="motion-colors font-body text-sm text-error"
                >
                  {preference.error}
                </Text>
                <ActionButton
                  title="Retry units"
                  secondary
                  onPress={() => void preference.reload()}
                />
              </View>
            ) : null}
          </View>
        </MotionView>
      </ScrollView>
    </SafeAreaView>
  );
}
