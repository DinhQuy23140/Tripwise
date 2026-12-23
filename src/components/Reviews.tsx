import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { Review } from '@/lib/types';
import { loadReviews, sendReview } from '@/services/community';
import { useAppStore } from '@/store/app-store';

import { Body, Button, Card, Field, Title } from './ui';

/** Rendered only while PUBLIC_LIBRARY_ENABLED is on. */
export function Reviews({ destinationId }: { destinationId: string }) {
  const { t } = useTranslation();
  const user = useAppStore((state) => state.user);
  const verified = useAppStore((state) => state.emailVerified);
  const blocked = useAppStore((state) => state.blocked);
  const blockUser = useAppStore((state) => state.blockUser);
  const addReport = useAppStore((state) => state.addReport);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [rating, setRating] = useState(5);
  const [text, setText] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    loadReviews({ destinationId })
      .then((items) => active && setReviews(items))
      .catch(() => active && setMessage(t('status.retry')));
    return () => {
      active = false;
    };
  }, [destinationId, t]);

  return (
    <>
      <Title>{t('review.title')}</Title>
      {reviews
        .filter((review) => !blocked.includes(review.ownerId))
        .map((review) => (
          <Card key={review.id}>
            <Body>
              {review.authorName} · {review.rating}/5
            </Body>
            <Body>{review.text}</Body>
            <Button label={t('report.send')} tone="secondary" onPress={() => void addReport(`review:${review.id}`, 'review')} />
            <Button label={t('review.block')} tone="secondary" onPress={() => void blockUser(review.ownerId)} />
          </Card>
        ))}
      {user && verified ? (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {[1, 2, 3, 4, 5].map((value) => (
              <Button key={value} label={String(value)} tone={value === rating ? 'primary' : 'secondary'} onPress={() => setRating(value)} />
            ))}
          </View>
          <Field label={t('review.text')} value={text} onChangeText={setText} multiline maxLength={2000} />
          <Button
            label={t('review.send')}
            disabled={!text.trim()}
            onPress={() =>
              void sendReview(destinationId, user.name, rating, text.trim()).then(
                () => {
                  setText('');
                  setMessage(t('review.pending'));
                },
                () => setMessage(t('status.retry')),
              )
            }
          />
        </>
      ) : null}
      {message ? <Body>{message}</Body> : null}
    </>
  );
}
