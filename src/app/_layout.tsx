import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { I18nextProvider } from 'react-i18next';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { GestureRoot } from '@/components/GestureRoot';
import { OfflineBanner } from '@/components/OfflineBanner';
import { ToastHost } from '@/components/Toast';
import { SkeletonScreen } from '@/components/ui';
import i18n from '@/i18n';
import { usePalette } from '@/hooks/use-palette';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { getFirebaseAuth } from '@/services/firebase';
import { useAppStore } from '@/store/app-store';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

/** On web a new theme fades in; the browser's own controls and page background follow it. */
function useWebTheme(mode: string, background: string, accent: string) {
  const first = useRef(true);
  useLayoutEffect(() => {
    if (Platform.OS !== 'web') return;
    const root = document.documentElement;
    root.style.background = background;
    root.style.colorScheme = mode;
    if (first.current) {
      first.current = false;
      return;
    }
    root.classList.add('tw-theme');
    const timer = setTimeout(() => root.classList.remove('tw-theme'), 300);
    return () => clearTimeout(timer);
  }, [mode, background, accent]);
}

function ThemedStack() {
  const { mode, colors } = usePalette();
  const still = useReducedMotion();
  useWebTheme(mode, colors.bg, colors.accent);
  return (
    <>
      <StatusBar style={mode === 'dark' ? 'light' : 'auto'} />
      <OfflineBanner />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: still ? 'none' : 'default', animationDuration: 250 }} />
      <ToastHost />
    </>
  );
}

export default function RootLayout() {
  const hydrate = useAppStore((state) => state.hydrate);
  const ready = useAppStore((state) => state.ready);
  const locale = useAppStore((state) => state.locale);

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
    if (Platform.OS === 'web') document.documentElement.lang = locale;
  }, [locale]);

  if (!ready) return <SkeletonScreen />;

  return (
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <GestureRoot>
          <SafeAreaProvider>
            <ThemedStack />
          </SafeAreaProvider>
        </GestureRoot>
      </I18nextProvider>
    </QueryClientProvider>
  );
}
