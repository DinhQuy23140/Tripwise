import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { I18nextProvider } from 'react-i18next';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { GestureRoot } from '@/components/GestureRoot';
import { OfflineBanner } from '@/components/OfflineBanner';
import { SkeletonScreen } from '@/components/ui';
import i18n from '@/i18n';
import { usePalette } from '@/hooks/use-palette';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { getFirebaseAuth } from '@/services/firebase';
import { useAppStore } from '@/store/app-store';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function ThemedStack() {
  const { mode, colors } = usePalette();
  const still = useReducedMotion();
  return (
    <>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <OfflineBanner />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          animation: still ? 'none' : 'fade',
          animationDuration: 200,
        }}
      />
    </>
  );
}

export default function RootLayout() {
  const hydrate = useAppStore((state) => state.hydrate);
  const ready = useAppStore((state) => state.ready);
  const locale = useAppStore((state) => state.locale);
  const [client] = useState(() => queryClient);

  useEffect(() => {
    void hydrate()
      .catch(() => undefined)
      .finally(() => {
        if (!useAppStore.getState().ready) {
          useAppStore.setState({ ready: true });
        }
        void SplashScreen.hideAsync();
      });
  }, [hydrate]);

  useEffect(() => {
    if (!ready) return;
    void useAppStore.getState().refreshCatalog().catch(() => undefined);
    return getFirebaseAuth()?.onAuthStateChanged((current) => {
      const store = useAppStore.getState();
      if (current) void store.syncAccount();
      else if (store.user) void store.signOut();
    });
  }, [ready]);

  useEffect(() => {
    void i18n.changeLanguage(locale);
  }, [locale]);

  if (!ready) return <SkeletonScreen />;

  return (
    <QueryClientProvider client={client}>
      <I18nextProvider i18n={i18n}>
        <GestureRoot style={{ flex: 1 }}>
          <SafeAreaProvider>
            <ThemedStack />
          </SafeAreaProvider>
        </GestureRoot>
      </I18nextProvider>
    </QueryClientProvider>
  );
}
