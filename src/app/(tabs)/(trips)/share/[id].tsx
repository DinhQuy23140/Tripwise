import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Share, View } from 'react-native';

import { DayRows } from '@/components/DayRows';
import { Page } from '@/components/Page';
import { QrCode } from '@/components/QrCode';
import { Reviews } from '@/components/Reviews';
import { showToast } from '@/components/Toast';
import { Body, Button, Card, IconButton, SkeletonScreen, StateView, Title } from '@/components/ui';
import { apiBase } from '@/lib/api';
import { coverSource } from '@/lib/covers';
import { PUBLIC_LIBRARY_ENABLED } from '@/lib/flags';
import { isPublicTripId } from '@/lib/library';
import { toPublicTrip } from '@/lib/privacy';
import { localIsoDate, newTripId, withStartDate } from '@/lib/tripDates';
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
  const locale = useAppStore((state) => state.locale);
  const destination = useAppStore((state) => state.destinations.find((item) => item.id === shared?.destinationId));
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
      <Page title={t('share.title')} back="/">
        <StateView icon="link-outline" title={t('share.missing')} action={<Button label={t('nav.explore')} onPress={() => router.replace('/')} />} />
      </Page>
    );
  }

  const visible = toPublicTrip(shared);
  const url = `${apiBase()}/share/${id}`;
  const failed = () => showToast(t('auth.failed'), { failed: true });
  const report = (action: Promise<unknown>, done: string) => action.then(() => showToast(done), failed);

  function copyTrip() {
    if (!user) return router.push('/login');
    const copy = {
      ...withStartDate(visible, localIsoDate()),
      id: newTripId(),
      ownerId: user.uid,
      memberIds: [user.uid],
      roles: { [user.uid]: 'owner' as const },
      authorName: user.name,
      sourceAuthorName: visible.sourceAuthorName ?? visible.authorName,
      visibility: 'private' as const,
    };
    return saveTrip(copy).then(() => router.push(`/trip/${copy.id}`));
  }

  return (
    <Page
      title={visible.title || visible.destinationName}
      subtitle={[visible.sourceAuthorName ?? visible.authorName, t('trip.dayCount', { count: visible.days.length })].filter(Boolean).join(' · ')}
      image={coverSource(visible, destination)}
      back="/"
      action={<Button icon="play" label={t('trip.simulate')} onPress={() => router.push(`/simulate/${isPost ? id : shared.id}`)} />}
      right={
        post
          ? (color, background) => (
              <IconButton icon={favorite ? 'heart' : 'heart-outline'} label={favorite ? t('favorite.remove') : t('favorite.add')} color={color} background={background} size={44} onPress={() => void toggleFavorite(id)} />
            )
          : undefined
      }
    >
      <Button icon="copy-outline" label={t('trip.copy')} onPress={copyTrip} />
      {visible.days.map((day, index) => (
        <Card key={day.id}>
          <DayRows trip={visible} index={index} locale={locale} />
        </Card>
      ))}
      <Card>
        <Title>{t('share.title')}</Title>
        <View style={{ alignItems: 'center' }}>
          <QrCode value={url} label={t('share.qr')} />
        </View>
        <Body>{url}</Body>
        <Button icon="link-outline" label={t('share.copyLink')} tone="secondary" onPress={() => report(Clipboard.setStringAsync(url), t('share.copied'))} />
        {Platform.OS !== 'web' ? <Button icon="share-social-outline" label={t('share.send')} tone="secondary" onPress={() => void Share.share({ message: url })} /> : null}
        {mine ? (
          <>
            <Button icon="time-outline" label={t('share.expireWeek')} tone="secondary" onPress={() => report(saveShare(id, mine, Date.now() + WEEK), t('share.expireSet'))} />
            <Button icon="ban-outline" label={t('share.revoke')} tone="danger" onPress={() => revokeShare(id).then(() => router.replace(`/trip/${mine.id}`), failed)} />
          </>
        ) : null}
      </Card>
      {post ? (
        <>
          <Button icon="flag-outline" label={t('library.report')} tone="secondary" onPress={() => report(addReport(`trip:${id}`, 'public trip'), t('report.sent'))} />
          <Button icon="ban-outline" label={t('review.block')} tone="secondary" onPress={() => blockUser(post.ownerId).then(() => router.replace('/library'))} />
          <Reviews destinationId={id} />
        </>
      ) : null}
      <Body>{t('sim.disclaimer')}</Body>
    </Page>
  );
}
