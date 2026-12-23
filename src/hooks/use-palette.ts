import { useColorScheme } from 'react-native';

import { useAppStore } from '@/store/app-store';
import { themeColors, type ThemeMode } from '@/theme/tokens';

export function usePalette() {
  const system = useColorScheme();
  const preference = useAppStore((state) => state.theme);
  const accent = useAppStore((state) => state.accent);
  const mode: ThemeMode = preference === 'system' ? (system === 'dark' ? 'dark' : 'light') : preference;
  return { mode, colors: themeColors(mode, accent) };
}
