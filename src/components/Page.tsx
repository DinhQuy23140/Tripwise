import { FlashList, type FlashListRef } from '@shopify/flash-list';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useIsFocused, useRouter, type Href } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLayout } from '@/hooks/use-layout';
import { usePalette } from '@/hooks/use-palette';
import { scenes, type SceneName } from '@/lib/covers';
import { scrollTop } from '@/lib/scrollTop';
import { onImage, space } from '@/theme/tokens';

import { FadeInView } from './FadeInView';
import { ScrollArea } from './ScrollArea';
import { IconButton, Txt } from './ui';

type PageList<T> = { data: T[]; renderItem: (item: T, index: number) => React.ReactElement; keyExtractor: (item: T) => string; columns?: number; empty?: React.ReactElement | null };

export type PageProps<T> = {
  title: string;
  subtitle?: string;
  /** Without a picture the page gets a plain header, which suits forms and legal text. */
  image?: SceneName | { uri: string } | number;
  /** The one main action of the banner. */
  action?: React.ReactNode;
  /** Where "back" goes when the screen was opened from a link and there is no history. */
  back?: Href;
  /** Stays reachable in the compact bar after scrolling. Receives the icon colour for its background. */
  right?: (color: string | undefined, background: string) => React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  list?: PageList<T>;
  /** Takes the whole page under a plain header, such as the map on a phone. The page behind keeps its position. */
  fill?: React.ReactNode;
  /** Second column on wide screens, such as the map. */
  aside?: React.ReactNode;
  /** Outside the tabs there is no bar that clears the system navigation. */
  standalone?: boolean;
  maxWidth?: number;
};

const BAR = 56;
const GRID = 1200;

export function BackButton({ fallback, color, background }: { fallback: Href; color?: string; background?: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <IconButton
      icon={Platform.OS === 'android' ? 'arrow-back' : 'chevron-back'}
      label={t('common.back')}
      color={color}
      background={background}
      size={44}
      onPress={() => (router.canGoBack() ? router.back() : router.replace(fallback))}
    />
  );
}

export function Page<T>({ title, subtitle, image, action, back, right, children, footer, list, fill, aside, standalone, maxWidth = 760 }: PageProps<T>) {
  const { mode, colors } = usePalette();
  const { wide, split, short } = useLayout();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const columns = list?.columns ?? 1;
  // Lines the cards of a grid up with the text above them.
  const side = columns > 1 ? Math.max(space.sm, (width - GRID) / 2 + space.sm) : 0;
  const focused = useIsFocused();
  const scroller = useRef<ScrollViewInstance>(null);
  const rows = useRef<FlashListRef<T>>(null);
  const [compact, setCompact] = useState(false);
  const bannerHeight = (short ? 120 : wide && !aside ? 260 : 160) + insets.top;
  const collapseAt = image ? bannerHeight - BAR - insets.top - 8 : 24;

  useEffect(() => {
    if (!focused) return;
    return scrollTop.listen(() => {
      scroller.current?.scrollTo({ y: 0, animated: true });
      rows.current?.scrollToOffset({ offset: 0, animated: true });
    });
  }, [focused]);

  // State changes only when the threshold is crossed, so scrolling itself never re-renders the page.
  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => setCompact(event.nativeEvent.contentOffset.y > collapseAt);

  const column = { width: '100%', maxWidth: aside && split ? undefined : columns > 1 ? GRID : maxWidth, alignSelf: 'center' } as const;
  const header = image ? (
    <View style={{ height: bannerHeight, justifyContent: 'flex-end', backgroundColor: colors.track }}>
      <Image source={typeof image === 'string' ? scenes[image] : image} style={StyleSheet.absoluteFill} contentFit="cover" priority="high" transition={150} aria-hidden />
      <LinearGradient colors={onImage.scrim} style={StyleSheet.absoluteFill} />
      {mode === 'dark' ? <View style={[StyleSheet.absoluteFill, { backgroundColor: onImage.dim }]} /> : null}
      <View style={{ position: 'absolute', top: insets.top + 6, left: space.sm, right: space.sm, flexDirection: 'row', justifyContent: 'space-between' }}>
        {back && !compact ? <BackButton fallback={back} color={onImage.text} background={onImage.button} /> : <View />}
        <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>{compact ? null : right?.(onImage.text, onImage.button)}</View>
      </View>
      <View style={[column, { flexDirection: 'row', alignItems: 'flex-end', gap: space.md, padding: space.lg, paddingBottom: space.md }]}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt accessibilityRole="header" aria-level={1} size={wide ? 'xxl' : 'xl'} weight="700" color={onImage.text} numberOfLines={2}>
            {title}
          </Txt>
          {subtitle ? (
            <Txt size="sm" color={onImage.text} numberOfLines={2}>
              {subtitle}
            </Txt>
          ) : null}
        </View>
        {action}
      </View>
    </View>
  ) : (
    <View style={{ paddingTop: insets.top, paddingHorizontal: space.sm }}>
      <View style={[column, { flexDirection: 'row', alignItems: 'center', minHeight: BAR, gap: space.xs }]}>
        {back && !compact ? <BackButton fallback={back} /> : <View style={{ width: back ? 44 : space.sm }} />}
        <Txt accessibilityRole="header" aria-level={1} size="xl" weight="700" style={{ flex: 1 }}>
          {title}
        </Txt>
        {compact ? null : right?.(undefined, 'transparent')}
      </View>
      {subtitle ? (
        <View style={[column, { paddingHorizontal: space.sm }]}>
          <Txt size="sm" color={colors.muted}>
            {subtitle}
          </Txt>
        </View>
      ) : null}
    </View>
  );

  const bottom = { paddingBottom: space.xl + (standalone ? insets.bottom : 0) };
  const main = (
    <View style={{ flex: 1, minHeight: 0, minWidth: 0, display: fill ? 'none' : 'flex' }}>
      {list ? (
        <FlashList
          key={columns}
          ref={rows}
          data={list.data}
          numColumns={columns}
          keyExtractor={list.keyExtractor}
          renderItem={({ item, index }) => <View style={{ flex: 1, padding: space.sm, paddingHorizontal: columns > 1 ? space.sm : space.lg }}>{list.renderItem(item, index)}</View>}
          ListHeaderComponent={
            <View style={{ marginHorizontal: -side }}>
              {header}
              {children ? <View style={[column, { padding: space.lg, gap: space.lg }]}>{children}</View> : <View style={{ height: space.sm }} />}
            </View>
          }
          ListEmptyComponent={list.empty}
          ListFooterComponent={footer ? <View style={[column, { padding: space.lg, gap: space.lg }]}>{footer}</View> : null}
          contentContainerStyle={{ ...bottom, paddingHorizontal: side }}
          keyboardShouldPersistTaps="handled"
          onScroll={onScroll}
          scrollEventThrottle={32}
        />
      ) : (
        <ScrollArea ref={scroller} style={{ flex: 1 }} contentContainerStyle={bottom} onScroll={onScroll} scrollEventThrottle={32}>
          {header}
          <View style={[column, { padding: space.lg, gap: space.lg }]}>{children}</View>
          {footer ? <View style={[column, { paddingHorizontal: space.lg, gap: space.lg }]}>{footer}</View> : null}
        </ScrollArea>
      )}
      {compact ? (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, paddingTop: insets.top, backgroundColor: colors.card, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border }}>
          <FadeInView>
            <View style={[column, { flexDirection: 'row', alignItems: 'center', minHeight: BAR, paddingHorizontal: space.sm, gap: space.xs }]}>
              {back ? <BackButton fallback={back} /> : <View style={{ width: space.sm }} />}
              <Txt weight="700" numberOfLines={1} style={{ flex: 1 }} aria-hidden>
                {title}
              </Txt>
              {right?.(undefined, 'transparent')}
            </View>
          </FadeInView>
        </View>
      ) : null}
    </View>
  );

  return (
    <View style={{ flex: 1, minHeight: 0, backgroundColor: colors.bg, flexDirection: 'row' }}>
      {fill ? (
        <View style={{ flex: 1, paddingTop: insets.top }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: BAR, paddingHorizontal: space.sm, gap: space.xs }}>
            {back ? <BackButton fallback={back} /> : null}
            <Txt weight="700" numberOfLines={1} style={{ flex: 1 }}>
              {title}
            </Txt>
            {right?.(undefined, 'transparent')}
          </View>
          {fill}
        </View>
      ) : null}
      {main}
      {aside && split ? <View style={{ flex: wide ? 1.1 : 1, minWidth: 0, borderLeftWidth: StyleSheet.hairlineWidth, borderColor: colors.border }}>{aside}</View> : null}
    </View>
  );
}
