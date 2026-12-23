import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Pressable, ScrollView } from 'react-native';

import { apiGet } from '@/lib/api';

import { Body, Button, Skeleton } from './ui';

type Photo = { id: string; url: string; takenAt: number | null };

/** Photos load only when asked for, to save mobile data. */
export function StreetPhotos({ lat, lng, name }: { lat: number; lng: number; name: string }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const photos = useQuery({
    queryKey: ['street-photos', lat.toFixed(4), lng.toFixed(4)],
    queryFn: () => apiGet<{ photos: Photo[] }>(`/api/street-photos?lat=${lat}&lng=${lng}`),
    enabled: open,
    staleTime: 60 * 60_000,
    retry: false,
  });

  if (!open) return <Button label={t('street.show')} tone="secondary" onPress={() => setOpen(true)} />;
  if (photos.isPending) return <Skeleton height={150} />;
  if (photos.isError) return <Body>{t('street.failed')}</Body>;
  if (!photos.data.photos.length) return <Body>{t('street.none')}</Body>;
  return (
    <>
      <ScrollView horizontal contentContainerStyle={{ gap: 8 }}>
        {photos.data.photos.map((photo) => (
          <Pressable
            key={photo.id}
            accessibilityRole="link"
            accessibilityLabel={`${t('street.photo')} ${name}`}
            onPress={() => void Linking.openURL(`https://www.mapillary.com/app/?pKey=${photo.id}`)}
          >
            <Image source={{ uri: photo.url }} style={{ width: 220, height: 150, borderRadius: 12 }} contentFit="cover" />
          </Pressable>
        ))}
      </ScrollView>
      <Body>© Mapillary</Body>
    </>
  );
}
