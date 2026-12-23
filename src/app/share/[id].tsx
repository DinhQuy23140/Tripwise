import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, ScrollView, Share } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { QrCode } from '@/components/QrCode';
import { STOP_ICONS } from '@/components/StopCard';
import { Reviews } from '@/components/Reviews';
import { Body, Button, Card, Screen, SkeletonScreen, Title } from '@/components/ui';
import { apiBase } from '@/lib/api';
import { PUBLIC_LIBRARY_ENABLED } from '@/lib/flags';
import { isPublicTripId } from '@/lib/library';
import { toPublicTrip } from '@/lib/privacy';
import { localIsoDate, withStartDate } from '@/lib/tripDates';
import { useAppStore } from '@/store/app-store';

const WEEK = 7 * 24 * 60 * 60 * 1000;

export default function ShareScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const router = useRouter();
  const isPost = isPublicTripId(id ?? '');
  const post = useAppStore((state) => (PUBLIC_LIBRARY_ENABLED && id ? state.publicTrips[id] : undefined));
  const share = useAppStore((state) => (id ? state.shares[id] : undefined));
  const shared = isPost ? post?.trip : share;
  const favorite = useAppStore((state) => state.favorites.includes(id ?? ''));
  const toggleFavorite = useAppStore((state) => state.toggleFavorite);
  const addReport = useAppStore((state) => state.addReport);
  const blockUser = useAppStore((state) => state.blockUser);
  const mine = useAppStore((state) => state.trips.find((trip) => trip.shareId === id));
  const loadShare = useAppStore((state) => state.loadShare);
  const saveShare = useAppStore((state) => state.saveShare);
  const revokeShare = useAppStore((state) => state.revokeShare);
  const saveTrip = useAppStore((state) => state.saveTrip);
  const user = useAppStore((state) => state.user);
  const [message, setMessage] = useState('');
  const [loaded, setLoaded] = useState(false);

  const missing = !shared;
  useEffect(() => {
    if (id && missing)
      void loadShare(id)
        .catch(() => undefined)
        .finally(() => setLoaded(true));
  }, [id, missing, loadShare]);

  if (!shared && !loaded) return <SkeletonScreen />;
  if (!shared || !id) {
    return (
      <Screen>
        <SafeAreaView style={{ flex: 1, padding: 16 }}>
          <Body>{t('share.missing')}</Body>
        </SafeAreaView>
      </Screen>
    );
  }

  const visible = toPublicTrip(shared);
  const url = `${apiBase()}/share/${id}`;
  const report = (action: Promise<unknown>, done: string) =>
    void action.then(
      () => setMessage(done),
      () => setMessage(t('auth.failed')),
    );

  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
          <Title>{visible.title}</Title>
          <Body>{t('sim.disclaimer')}</Body>
          <Body>{visible.sourceAuthorName ?? visible.authorName}</Body>
          <Button label={t('trip.simulate')} onPress={() => router.push(`/simulate/${isPost ? id : shared.id}`)} />
          <Button
            label={t('trip.copy')}
            onPress={() => {
              if (!user) {
                router.push('/login');
                return undefined;
              }
              const copy = {
                ...withStartDate(visible, localIsoDate()),
                id: `trip-${Date.now()}`,
                ownerId: user.uid,
                memberIds: [user.uid],
                roles: { [user.uid]: 'owner' as const },
                authorName: user.name,
                sourceAuthorName: shared.sourceAuthorName ?? shared.authorName,
                visibility: 'private' as const,
              };
              return saveTrip(copy).then(() => router.push(`/trip/${copy.id}`));
            }}
          />
          {visible.days.map((day, index) => (
            <Card key={day.id}>
              <Body>
                {t('sim.day')} {index + 1}
              </Body>
              {day.stops.map((stop) => (
                <Body key={stop.id}>
                  {STOP_ICONS[stop.kind]} {stop.name}
                </Body>
              ))}
            </Card>
          ))}
          <QrCode value={url} label={t('share.qr')} />
          <Body>{url}</Body>
          <Button label={t('share.copyLink')} tone="secondary" onPress={() => report(Clipboard.setStringAsync(url), t('share.copied'))} />
          {Platform.OS !== 'web' ? <Button label={t('share.send')} tone="secondary" onPress={() => void Share.share({ message: url })} /> : null}
          {mine ? (
            <>
              <Button label={t('share.expireWeek')} tone="secondary" onPress={() => report(saveShare(id, mine, Date.now() + WEEK), t('share.expireSet'))} />
              <Button
                label={t('share.revoke')}
                tone="secondary"
                onPress={() =>
                  void revokeShare(id).then(
                    () => router.replace(`/trip/${mine.id}`),
                    () => setMessage(t('auth.failed')),
                  )
                }
              />
            </>
          ) : null}
          {post ? (
            <>
              <Button label={favorite ? t('favorite.remove') : t('favorite.add')} tone="secondary" onPress={() => toggleFavorite(id)} />
              <Button label={t('library.report')} tone="secondary" onPress={() => report(addReport(`trip:${id}`, 'public trip'), t('report.sent'))} />
              <Button label={t('review.block')} tone="secondary" onPress={() => blockUser(post.ownerId).then(() => router.replace('/library'))} />
              <Reviews destinationId={id} />
            </>
          ) : null}
          {message ? <Body>{message}</Body> : null}
        </ScrollView>
      </SafeAreaView>
    </Screen>
  );
}
