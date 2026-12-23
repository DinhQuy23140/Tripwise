import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Body, Button, Card, Field, Screen, Title } from '@/components/ui';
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

  function moderate(id: string, approve: boolean) {
    void moderateReview(id, approve)
      .then(() => setPending((items) => items.filter((item) => item.id !== id)))
      .catch(() => undefined);
  }

  if (!allowed) {
    return (
      <Screen>
        <Body>{t('status.empty')}</Body>
      </Screen>
    );
  }

  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
          <Title>{t('admin.title')}</Title>
          <Field label={t('trip.destination')} value={name} onChangeText={setName} />
          <Field label={t('admin.source')} value={source} onChangeText={setSource} />
          <Button
            label={t('trip.save')}
            onPress={() => {
              if (!name.trim()) return;
              void saveDestination({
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
              });
              setName('');
            }}
          />
          {destinations.map((destination) => (
            <Card key={destination.id}>
              <Body>
                {destination.name.vi} · {destination.source} · {destination.updatedAt}
              </Body>
              <Body>
                {t('admin.season')}: {destination.goodMonths.join(', ')}
              </Body>
            </Card>
          ))}
          {pending.map((review) => (
            <Card key={review.id}>
              <Body>
                {review.authorName} · {review.rating}/5 · {review.destinationId}
              </Body>
              <Body>{review.text}</Body>
              <Button label={t('review.approve')} onPress={() => moderate(review.id, true)} />
              <Button label={t('common.remove')} tone="secondary" onPress={() => moderate(review.id, false)} />
            </Card>
          ))}
          {reports.map((item) => (
            <Card key={item.id}>
              <Body>
                {item.target}: {item.reason}
              </Body>
              {item.target.startsWith('trip:public-') ? (
                <Button label={t('library.hide')} tone="secondary" onPress={() => hidePublicTrip(item.target.slice('trip:'.length))} />
              ) : null}
            </Card>
          ))}
        </ScrollView>
      </SafeAreaView>
    </Screen>
  );
}
