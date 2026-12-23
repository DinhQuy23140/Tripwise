import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { usePalette } from '@/hooks/use-palette';
import { space } from '@/theme/tokens';

import { FadeInView } from './FadeInView';
import { Icon } from './Icon';
import { Tag, Txt, pressStyle } from './ui';

const remembered = new Map<string, boolean>();

/** Open or closed is kept for the session under `id`. */
export function useRemembered(id: string, initial: boolean) {
  const [open, setOpen] = useState(() => remembered.get(id) ?? initial);
  return [
    open,
    (next: boolean) => {
      remembered.set(id, next);
      setOpen(next);
    },
  ] as const;
}

/** Secondary details behind a heading. The summary and any warning count stay visible while it is closed. */
export function Disclosure({ id, title, summary, warning, initial = false, children }: { id: string; title: string; summary?: string; warning?: string; initial?: boolean; children: React.ReactNode }) {
  const { colors } = usePalette();
  const [open, setOpen] = useRemembered(id, initial);
  return (
    <View style={{ borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border }}>
      <Pressable accessibilityRole="button" accessibilityLabel={title} aria-expanded={open} onPress={() => setOpen(!open)} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, paddingVertical: space.sm }, pressStyle(pressed)]}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt weight="600">{title}</Txt>
          {summary && !open ? (
            <Txt size="sm" color={colors.muted} numberOfLines={2}>
              {summary}
            </Txt>
          ) : null}
        </View>
        {warning ? <Tag label={warning} tone="warning" icon="warning-outline" /> : null}
        <View style={[{ transform: [{ rotate: open ? '180deg' : '0deg' }] }, Platform.OS === 'web' && ({ transitionProperty: 'transform', transitionDuration: '200ms' } as object)]}>
          <Icon name="chevron-down" color={colors.muted} />
        </View>
      </Pressable>
      {open ? (
        <FadeInView>
          <View style={{ gap: space.md, paddingBottom: space.lg }}>{children}</View>
        </FadeInView>
      ) : null}
    </View>
  );
}
