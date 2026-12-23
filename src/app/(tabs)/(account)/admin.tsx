import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Page } from '@/components/Page';
import { showToast } from '@/components/Toast';
import { Body, Button, Card, Field, ListRow, StateView, Txt } from '@/components/ui';
import type { Review } from '@/lib/types';
import { hidePublicTrip, loadReports, loadReviews, moderateReview, type ReportEntry } from '@/services/community';
import { getFirebaseAuth } from '@/services/firebase';
import { useAppStore } from '@/store/app-store';

export default function AdminScreen() {
  const { t } = useTranslation();
  const destinations = useAppStore((state) => state.destinations);
  const localReports = useAppStore((state) => state.reports);
  const [remoteReports, setRemoteReports] = useState<ReportEntry[]>([]);
  const [pending, setPending] = useState<Review[]>([]);
  const reports = getFirebaseAuth() ? remoteReports : localReports;
  const saveDestination = useAppStore((state) => state.saveDestination);
  const [name, setName] = useState('');
  const [source, setSource] = useState('admin');
  // Local mode has no accounts to check, so the screen opens there only in development.
  const [allowed, setAllowed] = useState(() => __DEV__ && !getFirebaseAuth());
  const failed = () => showToast(t('auth.failed'), { failed: true });

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!auth) return;
    return auth.onAuthStateChanged((current) => {
      if (!current) {
        setAllowed(false);
        return;
      }
      void current
        .getIdTokenResult()
        .then((token) => setAllowed(token.claims.admin === true))
        .catch(() => setAllowed(false));
    });
  }, []);

  useEffect(() => {
    if (!allowed) return;
    void loadReports().then(setRemoteReports).catch(() => undefined);
    void loadReviews({ status: 'pending' }).then(setPending).catch(() => undefined);
  }, [allowed]);

  const moderate = (id: string, approve: boolean) => moderateReview(id, approve).then(() => setPending((items) => items.filter((item) => item.id !== id)), failed);

  const save = () =>
    saveDestination({
      id: `dest-${Date.now()}`,
      name: { vi: name, en: name, ja: name },
      summary: { vi: name },
      lat: 16.46,
      lng: 107.59,
      region: 'custom',
      goodMonths: [1, 2, 3, 4],
      rainyMonths: [9, 10, 11],
      estimatedCost: 0,
      tags: [],
      source,
      updatedAt: new Date().toISOString().slice(0, 10),
      indoorTips: { vi: '' },
    }).then(() => setName(''), failed);

  if (!allowed) {
    return (
      <Page title={t('admin.title')} back="/profile">
        <StateView icon="lock-closed-outline" title={t('admin.denied')} />
      </Page>
    );
  }

  return (
    <Page title={t('admin.title')} back="/profile">
      <Card>
        <Field label={t('trip.destination')} value={name} onChangeText={setName} next />
        <Field label={t('admin.source')} value={source} onChangeText={setSource} />
        <Button label={t('admin.save')} disabled={!name.trim()} onPress={save} />
      </Card>
      <View>
        {destinations.map((destination) => (
          <ListRow key={destination.id} icon="location-outline" title={destination.name.vi} sub={`${destination.source} · ${destination.updatedAt} · ${t('admin.season')}: ${destination.goodMonths.join(', ')}`} />
        ))}
      </View>
      {pending.map((review) => (
        <Card key={review.id}>
          <Body>
            {review.authorName} · {review.rating}/5 · {review.destinationId}
          </Body>
          <Txt>{review.text}</Txt>
          <Button label={t('review.approve')} onPress={() => moderate(review.id, true)} />
          <Button label={t('common.remove')} tone="danger" onPress={() => moderate(review.id, false)} />
        </Card>
      ))}
      {reports.map((item) => (
        <Card key={item.id}>
          <Body>
            {item.target}: {item.reason}
          </Body>
          {item.target.startsWith('trip:public-') ? <Button label={t('library.hide')} tone="secondary" onPress={() => hidePublicTrip(item.target.slice('trip:'.length)).catch(failed)} /> : null}
        </Card>
      ))}
    </Page>
  );
}
