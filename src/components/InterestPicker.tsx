import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useAppStore } from '@/store/app-store';
import { space } from '@/theme/tokens';

import { Chip, Txt, Wrap } from './ui';

const COMMON = ['culture', 'nature', 'beach', 'food', 'history', 'adventure', 'relax', 'family'];

/** Interests are the catalogue's own tags, so a choice always matches in every language. */
export function InterestPicker({ value, onChange }: { value: string[]; onChange: (next: string[]) => void }) {
  const { t } = useTranslation();
  const destinations = useAppStore((state) => state.destinations);
  const tags = [...new Set([...COMMON, ...destinations.flatMap((item) => item.tags)])];
  return (
    <View style={{ gap: space.sm }}>
      <Txt size="sm" weight="600">
        {t('profile.interests')}
      </Txt>
      <Wrap label={t('profile.interests')}>
        {tags.map((tag) => (
          <Chip
            key={tag}
            role="checkbox"
            label={t(`tag.${tag}`, { defaultValue: tag })}
            selected={value.includes(tag)}
            onPress={() => onChange(value.includes(tag) ? value.filter((item) => item !== tag) : [...value, tag])}
          />
        ))}
      </Wrap>
    </View>
  );
}
