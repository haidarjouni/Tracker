import { faCalendarDay } from '@fortawesome/free-solid-svg-icons/faCalendarDay';
import { faCalendarDays } from '@fortawesome/free-solid-svg-icons/faCalendarDays';
import { faCheck } from '@fortawesome/free-solid-svg-icons/faCheck';
import { faChevronDown } from '@fortawesome/free-solid-svg-icons/faChevronDown';
import { faChevronLeft } from '@fortawesome/free-solid-svg-icons/faChevronLeft';
import { faChevronRight } from '@fortawesome/free-solid-svg-icons/faChevronRight';
import { faCircleInfo } from '@fortawesome/free-solid-svg-icons/faCircleInfo';
import { faClipboardList } from '@fortawesome/free-solid-svg-icons/faClipboardList';
import { faClone } from '@fortawesome/free-solid-svg-icons/faClone';
import { faClockRotateLeft } from '@fortawesome/free-solid-svg-icons/faClockRotateLeft';
import { faDumbbell } from '@fortawesome/free-solid-svg-icons/faDumbbell';
import { faEllipsis } from '@fortawesome/free-solid-svg-icons/faEllipsis';
import { faFolderPlus } from '@fortawesome/free-solid-svg-icons/faFolderPlus';
import { faGear } from '@fortawesome/free-solid-svg-icons/faGear';
import { faMagnifyingGlass } from '@fortawesome/free-solid-svg-icons/faMagnifyingGlass';
import { faPen } from '@fortawesome/free-solid-svg-icons/faPen';
import { faPlus } from '@fortawesome/free-solid-svg-icons/faPlus';
import { faRulerHorizontal } from '@fortawesome/free-solid-svg-icons/faRulerHorizontal';
import { faShoePrints } from '@fortawesome/free-solid-svg-icons/faShoePrints';
import { faTrashCan } from '@fortawesome/free-solid-svg-icons/faTrashCan';
import { faWeightScale } from '@fortawesome/free-solid-svg-icons/faWeightScale';
import { faXmark } from '@fortawesome/free-solid-svg-icons/faXmark';
import type { ColorValue } from 'react-native';
import Svg, { Path } from 'react-native-svg';

const icons = {
  workout: faDumbbell,
  plus: faPlus,
  search: faMagnifyingGlass,
  down: faChevronDown,
  folder: faFolderPlus,
  clipboard: faClipboardList,
  duplicate: faClone,
  more: faEllipsis,
  close: faXmark,
  check: faCheck,
  edit: faPen,
  trash: faTrashCan,
  today: faCalendarDay,
  history: faClockRotateLeft,
  settings: faGear,
  left: faChevronLeft,
  right: faChevronRight,
  calendar: faCalendarDays,
  weight: faWeightScale,
  waist: faRulerHorizontal,
  steps: faShoePrints,
  info: faCircleInfo,
} as const;

export type IconName = keyof typeof icons;

export function Icon({
  name,
  color,
  size = 22,
}: {
  name: IconName;
  color: ColorValue;
  size?: number;
}) {
  const [width, height, , , paths] = icons[name].icon;
  return (
    <Svg
      width={size}
      height={size}
      viewBox={`0 -32 ${width} ${height + 64}`}
      accessible={false}
    >
      {(Array.isArray(paths) ? paths : [paths]).map((path, index) => (
        <Path key={index} d={path} fill={color} />
      ))}
    </Svg>
  );
}
