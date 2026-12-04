import { Text } from 'react-native';

export type Part = { text: string; tone: 'text' | 'positive' | 'secondary' };
const TONE = { text: 'text-text', positive: 'text-positive', secondary: 'text-text-secondary' };

// Readout row: caption date part, body-sm 600 tabular values (DESIGN.md §6 type table).
export function Readout({ when, parts }: { when: string; parts: Part[] }) {
  return (
    <Text className="font-sans text-caption font-medium text-text-secondary">
      {when}
      {parts.map((p) => (
        <Text key={p.text}>
          {' · '}
          <Text className={`font-sans text-body-sm font-semibold ${TONE[p.tone]}`} style={{ fontVariant: ['tabular-nums'] }}>
            {p.text}
          </Text>
        </Text>
      ))}
    </Text>
  );
}
