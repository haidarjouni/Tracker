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
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView contentContainerStyle={screenContent}>
        <ScreenHeader title="Settings" back />
        <View className="gap-compact rounded-card bg-surface-raised p-sp-3">
          <Text
            accessibilityRole="header"
            className="font-body-semibold text-h4 text-foreground"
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
              className="font-body text-small text-error"
            >
              {theme.error}
            </Text>
          ) : null}
        </View>
        <View className="gap-compact rounded-card bg-surface-raised p-sp-3">
          <Text
            accessibilityRole="header"
            className="font-body-semibold text-h4 text-foreground"
          >
            Measurement units
          </Text>
          <Text className="font-body text-small text-muted">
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
            <View className="gap-sp-2">
              <Text
                accessibilityRole="alert"
                className="font-body text-small text-error"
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
      </ScrollView>
    </SafeAreaView>
  );
}
