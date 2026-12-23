import { useColorScheme } from 'react-native';

import { useAppStore } from '@/store/app-store';
import { darkColors, lightColors } from '@/theme/tokens';

export function usePalette() {
  const system = useColorScheme();
  const preference = useAppStore((state) => state.theme);
  const mode = preference === 'system' ? (system === 'dark' ? 'dark' : 'light') : preference;
  return { mode, colors: mode === 'dark' ? darkColors : lightColors };
}
