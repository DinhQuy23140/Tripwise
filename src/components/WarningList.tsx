import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { usePalette } from '@/hooks/use-palette';
import type { TripWarning } from '@/lib/warnings';
import { TOUCH, radius, space } from '@/theme/tokens';

import { FadeInView } from './FadeInView';
import { Icon } from './Icon';
import { Txt, pressStyle } from './ui';

/** One warning is shown in full. Several become a count that opens the list. */
export function WarningList({ warnings, onFix }: { warnings: TripWarning[]; onFix?: (warning: TripWarning) => void }) {
  const { t } = useTranslation();
  const { colors } = usePalette();
  const [open, setOpen] = useState(false);
  if (!warnings.length) return null;
  const many = warnings.length > 1;
  const rows = many && !open ? [] : warnings;
  return (
    // A new clash shakes once when it appears.
    <FadeInView from={warnings.some((item) => item.type === 'OVERLAP') ? 'shake' : 'near'}>
      <View accessibilityLiveRegion="polite" style={{ backgroundColor: colors.warningSoft, borderRadius: radius.md, paddingHorizontal: space.md }}>
        {many ? (
          <Pressable accessibilityRole="button" aria-expanded={open} onPress={() => setOpen(!open)} style={({ pressed }) => [{ minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', gap: space.sm }, pressStyle(pressed)]}>
            <Icon name="warning-outline" size={20} color={colors.warning} />
            <Txt size="sm" weight="600" color={colors.warning} style={{ flex: 1 }}>
              {t('warn.count', { count: warnings.length })}
            </Txt>
            <View style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}>
              <Icon name="chevron-down" size={20} color={colors.warning} />
            </View>
          </Pressable>
        ) : null}
        {rows.map((warning) => (
          <View key={warning.key} style={{ flexDirection: 'row', gap: space.sm, paddingTop: many ? 0 : space.md, paddingBottom: warning.fix && onFix ? space.xs : space.md }}>
            {many ? null : <Icon name="warning-outline" size={20} color={colors.warning} />}
            <View style={{ flex: 1, alignItems: 'flex-start' }}>
              <Txt size="sm">{warning.text}</Txt>
              {warning.fix && onFix ? (
                <Pressable accessibilityRole="button" onPress={() => onFix(warning)} style={({ pressed }) => [{ minHeight: 44, justifyContent: 'center' }, pressStyle(pressed)]}>
                  <Txt size="sm" weight="700" color={colors.warning} style={{ textDecorationLine: 'underline' }}>
                    {warning.fix.label}
                  </Txt>
                </Pressable>
              ) : null}
            </View>
          </View>
        ))}
      </View>
    </FadeInView>
  );
}
