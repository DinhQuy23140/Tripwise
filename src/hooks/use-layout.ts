import { useWindowDimensions } from 'react-native';

import { breakpoint } from '@/theme/tokens';

export function useLayout() {
  const { width, height } = useWindowDimensions();
  const wide = width >= breakpoint.wide;
  const medium = !wide && width >= breakpoint.medium;
  // A phone held sideways is wide enough for two columns but too short for a tall banner.
  return { width, height, wide, medium, split: wide || medium, short: height < 520 };
}
