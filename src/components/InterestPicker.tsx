import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useAppStore } from '@/store/app-store';

import { Body, Button } from './ui';

const COMMON = ['culture', 'nature', 'beach', 'food', 'history', 'adventure', 'relax', 'family'];

/** Interests are the catalogue's own tags, so a choice always matches in every language. */
export function InterestPicker({ value, onChange }: { value: string[]; onChange: (next: string[]) => void }) {
  const { t } = useTranslation();
  const destinations = useAppStore((state) => state.destinations);
  const tags = [...new Set([...COMMON, ...destinations.flatMap((item) => item.tags)])];
  return (
    <View style={{ gap: 6 }}>
      <Body>{t('profile.interests')}</Body>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {tags.map((tag) => (
          <Button
            key={tag}
            label={t(`tag.${tag}`, { defaultValue: tag })}
            tone={value.includes(tag) ? 'primary' : 'secondary'}
            onPress={() => onChange(value.includes(tag) ? value.filter((item) => item !== tag) : [...value, tag])}
          />
        ))}
      </View>
    </View>
  );
}
