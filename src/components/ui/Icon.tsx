import Svg, { Path } from 'react-native-svg';
import type { ColorValue } from 'react-native';

const paths = {
  today: 'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
  history: 'M3 11a9 9 0 1 1 2.6 7M3 4v7h7M12 7v5l3 2',
  settings:
    'm9 3-.7 2.2-2 .9-2.1-.5-1.5 2.6L4.3 10v2l-1.6 1.8 1.5 2.6 2.1-.5 2 .9L9 19h3l.7-2.2 2-.9 2.1.5 1.5-2.6L16.7 12v-2l1.6-1.8-1.5-2.6-2.1.5-2-.9L12 3ZM13 11a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
  left: 'm14 6-6 6 6 6',
  right: 'm10 6 6 6-6 6',
  calendar: 'M4 5h16v16H4ZM8 3v4M16 3v4M4 10h16',
  weight:
    'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM8 9a5 5 0 0 1 8 0M12 12l2-4',
  waist: 'M4 7h16v10H4ZM8 7v4M12 7v6M16 7v4',
  steps:
    'M8 3c3 0 4 4 3 7s-4 4-6 2-1-9 3-9ZM16 12c3 0 4 4 3 7s-4 4-6 2-1-9 3-9',
  info: 'M12 8h.01M12 11v6M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
} as const;

export type IconName = keyof typeof paths;

export function Icon({
  name,
  color,
  size = 22,
}: {
  name: IconName;
  color: ColorValue;
  size?: number;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      accessible={false}
    >
      <Path
        d={paths[name]}
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
