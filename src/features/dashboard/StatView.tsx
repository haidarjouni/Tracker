import { Feather } from '@expo/vector-icons';
import type { ComponentRef, ReactNode, Ref } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useScheme } from '@/hooks/useScheme';
import { Odometer } from '@/components/Odometer';
import { colors } from '@/theme/tokens';

export type StatProps = {
  label: string;
  text: string;
  value: number | null;
  unit: string;
  token: 'headline' | 'stat';
  tone: 'text' | 'positive' | 'secondary';
  subLabel: string | null;
  subLink?: { label: string; onPress: () => void };
  subLinkRef?: Ref<ComponentRef<typeof Pressable>>;
  icon?: 'check';
  animate: boolean;
  delay: number;
  a11yLabel: string;
  list?: boolean;
  // Trailing control on the value row, e.g. the waist card's edit button (dashboard.md W3a).
  action?: ReactNode;
};

// Label above value + unit, optional sub-label or link (DESIGN.md §5.6). `list`: font scale >= 1.3 row.
export function StatView({ label, text, value, unit, token, tone, subLabel, subLink, subLinkRef, icon, animate, delay, a11yLabel, list, action }: StatProps) {
  const c = colors[useScheme()];
  const valueRow = (
    <View className="flex-row flex-wrap items-baseline gap-x-1">
      {icon && (
        <View importantForAccessibility="no-hide-descendants" className="self-center">
          <Feather name="check" size={16} color={c.positive} />
        </View>
      )}
      <Odometer text={text} value={value} token={token} tone={tone} animate={animate} delay={delay} accessibilityLabel={a11yLabel} />
      {unit !== '' && (
        <Text importantForAccessibility="no" className="font-sans text-title font-semibold text-text-secondary">
          {unit}
        </Text>
      )}
    </View>
  );
  const sub = subLink ? (
    <Pressable
      ref={subLinkRef}
      role="link"
      accessibilityLabel={subLink.label}
      onPress={subLink.onPress}
      android_ripple={{ color: `${c.text}1F` }}
      className="min-h-12 justify-center self-start rounded-full"
    >
      <Text className="font-sans text-caption font-medium text-text underline">{subLink.label}</Text>
    </Pressable>
  ) : subLabel ? (
    <Text importantForAccessibility="no" className="font-sans text-caption font-medium text-text-secondary">
      {subLabel}
    </Text>
  ) : null;

  if (list) {
    return (
      <View className="min-h-12 flex-row items-center justify-between gap-x-3">
        <Text importantForAccessibility="no" className="shrink font-sans text-caption font-medium text-text-secondary">
          {label}
        </Text>
        <View className="min-h-12 flex-row items-center">
          <View className="items-end">
            {valueRow}
            {sub}
          </View>
          {action}
        </View>
      </View>
    );
  }
  return (
    <View className="flex-1">
      <Text importantForAccessibility="no" className="font-sans text-caption font-medium text-text-secondary">
        {label}
      </Text>
      {action ? (
        // The row grows to 48 so the whole edit target sits inside it (touches outside a parent are lost).
        <View className="min-h-12 flex-row items-center">
          <View className="flex-1">{valueRow}</View>
          {action}
        </View>
      ) : (
        valueRow
      )}
      {sub}
    </View>
  );
}
