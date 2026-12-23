import { useEffect, useEffectEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLayout } from '@/hooks/use-layout';
import { usePalette } from '@/hooks/use-palette';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { backdrop, radius, space } from '@/theme/tokens';

import { FadeInView } from './FadeInView';
import type { IconName } from './Icon';
import { ScrollArea } from './ScrollArea';
import { IconButton, ListRow, Txt } from './ui';

// The browser's modal swallows presses while it fades out, so on web only the opening is animated.
const webFade = Platform.OS === 'web' ? ({ animationKeyframes: { from: { opacity: 0 } }, animationDuration: '220ms' } as object) : null;

/** Slides up from the bottom on phones and in from the right on wide screens. */
export function Sheet({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: React.ReactNode }) {
  const { t } = useTranslation();
  const { colors } = usePalette();
  const { height, split } = useLayout();
  const insets = useSafeAreaInsets();
  const still = useReducedMotion();
  const close = useEffectEvent(onClose);
  useEffect(() => {
    if (Platform.OS !== 'web' || !open) return;
    // Text fields keep key events to themselves, so Escape is caught before it reaches them.
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing) return;
      event.stopPropagation();
      close();
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [open]);
  return (
    <Modal visible={open} transparent animationType={still || Platform.OS === 'web' ? 'none' : 'fade'} onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent aria-label={title}>
      <View style={{ flex: 1, justifyContent: 'flex-end', alignItems: split ? 'flex-end' : 'stretch' }}>
        <Pressable aria-hidden tabIndex={-1} onPress={onClose} style={[StyleSheet.absoluteFill, { backgroundColor: backdrop }, still ? null : webFade]} />
        {open ? (
          <FadeInView from={split ? 'right' : 'bottom'} style={split ? { height: '100%', width: 440 } : { maxHeight: Math.round(height * 0.88) }}>
            <View
              style={{
                flexShrink: 1,
                flexGrow: split ? 1 : 0,
                minHeight: 0,
                backgroundColor: colors.card,
                borderTopLeftRadius: split ? 0 : radius.lg,
                borderTopRightRadius: split ? 0 : radius.lg,
                paddingTop: split ? insets.top : 0,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: space.lg, paddingRight: space.sm, minHeight: 56, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border }}>
                <Txt accessibilityRole="header" aria-level={2} size="lg" weight="700" numberOfLines={1} style={{ flex: 1 }}>
                  {title}
                </Txt>
                <IconButton icon="close" label={t('common.close')} onPress={onClose} />
              </View>
              <ScrollArea style={{ flexShrink: 1, flexGrow: split ? 1 : 0 }} contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: space.xl + insets.bottom }}>
                {children}
              </ScrollArea>
            </View>
          </FadeInView>
        ) : null}
      </View>
    </Modal>
  );
}

export type MenuAction = { icon: IconName; label: string; onPress: () => unknown; danger?: boolean; disabled?: boolean; hidden?: boolean };

export function ActionMenu({ open, title, actions, onClose }: { open: boolean; title: string; actions: MenuAction[]; onClose: () => void }) {
  const shown = actions.filter((action) => !action.hidden);
  return (
    <Sheet open={open} title={title} onClose={onClose}>
      <View>
        {shown.map((action, index) => (
          <ListRow
            key={action.label}
            icon={action.icon}
            title={action.label}
            danger={action.danger}
            disabled={action.disabled}
            last={index === shown.length - 1}
            onPress={() => {
              onClose();
              // iOS cannot present a dialog or a share sheet while this one is still closing.
              if (Platform.OS === 'ios') setTimeout(() => void action.onPress(), 350);
              else void action.onPress();
            }}
          />
        ))}
      </View>
    </Sheet>
  );
}
