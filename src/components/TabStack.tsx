import { Stack } from 'expo-router';

import { usePalette } from '@/hooks/use-palette';
import { useReducedMotion } from '@/hooks/use-reduced-motion';

/** Each tab has its own stack, so it keeps its own history. */
export function TabStack() {
  const { colors } = usePalette();
  const still = useReducedMotion();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: still ? 'none' : 'default', animationDuration: 250 }} />;
}
