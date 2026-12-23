import { Tabs } from 'expo-router/js-tabs';

import { AppTabBar } from '@/components/AppTabBar';
import { useLayout } from '@/hooks/use-layout';
import { usePalette } from '@/hooks/use-palette';
import { useReducedMotion } from '@/hooks/use-reduced-motion';

export default function TabsLayout() {
  const { colors } = usePalette();
  const { wide } = useLayout();
  const still = useReducedMotion();
  return (
    <Tabs
      backBehavior="history"
      tabBar={(props) => <AppTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarPosition: wide ? 'top' : 'bottom',
        animation: still ? 'none' : 'shift',
        transitionSpec: { animation: 'timing', config: { duration: 220 } },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="(explore)" />
      <Tabs.Screen name="(trips)" />
      <Tabs.Screen name="(today)" />
      <Tabs.Screen name="(account)" />
    </Tabs>
  );
}
