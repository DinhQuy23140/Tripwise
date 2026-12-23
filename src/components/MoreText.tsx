import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { usePalette } from '@/hooks/use-palette';

import { Txt } from './ui';

/** Long text starts at a few lines and opens on request. */
export function MoreText({ children, lines = 3 }: { children: string; lines?: number }) {
  const { t } = useTranslation();
  const { colors } = usePalette();
  const [open, setOpen] = useState(false);
  const long = children.length > lines * 48;
  return (
    <View>
      <Txt color={colors.muted} numberOfLines={long && !open ? lines : undefined}>
        {children}
      </Txt>
      {long ? (
        <Pressable accessibilityRole="button" aria-expanded={open} onPress={() => setOpen(!open)} style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }}>
          <Txt size="sm" weight="600" color={colors.accent}>
            {open ? t('stop.less') : t('common.showMore')}
          </Txt>
        </Pressable>
      ) : null}
    </View>
  );
}
