import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { CostSummary } from '@/components/CostPanel';
import { ExpensePanel } from '@/components/ExpensePanel';
import { FieldRow } from '@/components/FieldRow';
import { Page } from '@/components/Page';
import { showToast } from '@/components/Toast';
import { Body, Button, Card, Field, StateView, Title } from '@/components/ui';
import { coverSource } from '@/lib/covers';
import { useAppStore } from '@/store/app-store';

export default function GroupScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const router = useRouter();
  const trip = useAppStore((state) => state.trips.find((item) => item.id === id));
  const destination = useAppStore((state) => state.destinations.find((item) => item.id === trip?.destinationId));
  const user = useAppStore((state) => state.user);
  const locale = useAppStore((state) => state.locale);
  const saveTrip = useAppStore((state) => state.saveTrip);
  const inviteMember = useAppStore((state) => state.inviteMember);
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  if (!trip) {
    return (
      <Page title={t('group.title')} back="/trips">
        <StateView icon="briefcase-outline" title={t('trip.missing')} action={<Button label={t('nav.trips')} onPress={() => router.replace('/trips')} />} />
      </Page>
    );
  }
  const canEdit = trip.ownerId === 'guest' || trip.ownerId === user?.uid || trip.roles[user?.uid ?? ''] === 'editor';

  async function invite(role: 'editor' | 'viewer') {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError(t('form.email'));
    setError('');
    try {
      await inviteMember(id, email.trim(), role);
      setEmail('');
      showToast(t('trip.invited'));
    } catch {
      setError(t('trip.inviteFailed'));
    }
  }

  return (
    <Page title={t('group.title')} subtitle={trip.title} image={coverSource(trip, destination)} back={{ pathname: '/trip/[id]', params: { id } }}>
      <Card>
        <CostSummary trip={trip} locale={locale} />
      </Card>
      <ExpensePanel trip={trip} dayId={trip.days[0]?.id ?? ''} locale={locale} canEdit={canEdit} onChange={(patch) => void saveTrip({ ...trip, ...patch })} />
      {canEdit ? (
        <Card>
          <Title>{t('group.invite')}</Title>
          <Body>{t('group.inviteNote')}</Body>
          <Field label={t('trip.invite')} value={email} onChangeText={setEmail} error={error} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" inputMode="email" />
          <FieldRow>
            <Button label={t('trip.inviteEditor')} onPress={() => invite('editor')} />
            <Button label={t('trip.inviteViewer')} tone="secondary" onPress={() => invite('viewer')} />
          </FieldRow>
        </Card>
      ) : null}
    </Page>
  );
}
