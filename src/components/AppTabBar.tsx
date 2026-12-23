import { usePathname, useRouter, type Href } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useKeyboardOpen } from '@/hooks/use-keyboard-open';
import { useLayout } from '@/hooks/use-layout';
import { usePalette } from '@/hooks/use-palette';
import { scrollTop } from '@/lib/scrollTop';
import { space } from '@/theme/tokens';

import { Icon, type IconName } from './Icon';
import { Txt, pressStyle } from './ui';

const TABS: { group: string; href: Href; label: string; icon: IconName; filled: IconName }[] = [
  { group: '(explore)', href: '/', label: 'nav.explore', icon: 'compass-outline', filled: 'compass' },
  { group: '(trips)', href: '/trips', label: 'nav.trips', icon: 'briefcase-outline', filled: 'briefcase' },
  { group: '(today)', href: '/today', label: 'today.title', icon: 'location-outline', filled: 'location' },
  { group: '(account)', href: '/profile', label: 'nav.account', icon: 'person-outline', filled: 'person' },
];

export function AppTabBar({ state, navigateToTab }: BottomTabBarProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const { colors } = usePalette();
  const { wide } = useLayout();
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardOpen();
  const active = state.routes[state.index]?.name;
  const opened = useRef(new Set<string>());
  useEffect(() => {
    if (active) opened.current.add(active);
  }, [active]);
  if (keyboard && !wide) return null;

  const press = (tab: (typeof TABS)[number]) => {
    if (active === tab.group) {
      if (pathname === tab.href) scrollTop.emit();
      else router.dismissTo(tab.href);
      return;
    }
    // A tab that was opened before returns to where it was left.
    const route = state.routes.find((item) => item.name === tab.group);
    if (route && opened.current.has(tab.group)) navigateToTab(route.key);
    else router.navigate(tab.href);
  };

  const create = (
    <Pressable key="create" role="link" accessibilityLabel={t('nav.create')} onPress={() => router.push('/trip/new')} style={({ pressed }) => [wide ? { minHeight: 48, justifyContent: 'center' } : { flex: 1, minHeight: 60, alignItems: 'center', justifyContent: 'center', gap: 2 }, pressStyle(pressed)]}>
      <View style={{ flexDirection: 'row', gap: 6, height: wide ? 40 : 36, minWidth: wide ? undefined : 48, paddingHorizontal: wide ? space.lg : 0, marginVertical: wide ? 0 : -2, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent }}>
        <Icon name="add" color={colors.onAccent} size={24} />
        {wide ? (
          <Txt size="sm" weight="600" color={colors.onAccent}>
            {t('nav.create')}
          </Txt>
        ) : null}
      </View>
      {wide ? null : (
        <Txt size="xs" weight="600" color={colors.muted} numberOfLines={1}>
          {t('nav.create')}
        </Txt>
      )}
    </Pressable>
  );

  const items = TABS.map((tab) => {
    const selected = active === tab.group;
    const color = selected ? colors.accent : colors.muted;
    return (
      <Pressable
        key={tab.group}
        role="tab"
        aria-selected={selected}
        accessibilityLabel={t(tab.label)}
        onPress={() => press(tab)}
        style={({ pressed }) => [wide ? { minHeight: 48, justifyContent: 'center' } : { flex: 1, minHeight: 60, alignItems: 'center', justifyContent: 'center', gap: 2 }, pressStyle(pressed)]}
      >
        {/* Android drops the rounded corners when a clear background gets a colour, so the view is replaced. */}
        <View key={String(selected)} style={{ flexDirection: 'row', gap: space.sm, height: wide ? 40 : 32, minWidth: wide ? undefined : 56, paddingHorizontal: wide ? space.md : 0, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? colors.soft : 'transparent' }}>
          <Icon name={selected ? tab.filled : tab.icon} color={color} />
          {wide ? (
            <Txt size="sm" weight="600" color={color}>
              {t(tab.label)}
            </Txt>
          ) : null}
        </View>
        {wide ? null : (
          <Txt size="xs" weight={selected ? '700' : '600'} color={color} numberOfLines={1}>
            {t(tab.label)}
          </Txt>
        )}
      </Pressable>
    );
  });

  if (wide) {
    return (
      <View style={{ paddingTop: insets.top, backgroundColor: colors.card, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, height: 64, paddingHorizontal: space.xl }}>
          <Txt size="lg" weight="700" color={colors.accent} style={{ marginRight: space.lg }}>
            Tripwise
          </Txt>
          <View role="tablist" style={{ flexDirection: 'row', gap: space.sm, flex: 1 }}>
            {items}
          </View>
          {create}
        </View>
      </View>
    );
  }
  return (
    <View role="tablist" style={{ flexDirection: 'row', paddingBottom: insets.bottom, paddingHorizontal: space.xs, backgroundColor: colors.card, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border }}>
      {[items[0], items[1], create, items[2], items[3]]}
    </View>
  );
}
