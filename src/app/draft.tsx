import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FormField } from '@/components/FormField';
import { Body, Button, Screen, Title } from '@/components/ui';
import { apiPost } from '@/lib/api';
import { draftTrip, repairDraft, tripFromPlan, type DraftOptions, type DraftResult } from '@/lib/draft';
import { schemaResolver } from '@/lib/formResolver';
import { localizedName } from '@/lib/format';
import { localIsoDate } from '@/lib/tripDates';
import { getFirebaseAuth } from '@/services/firebase';
import { useAppStore } from '@/store/app-store';

type Values = { startDate: string; budget: string; partySize: string; days: string };
type Parsed = { startDate: string; budget: number; partySize: number; days: number };

export default function DraftScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const user = useAppStore((state) => state.user);
  const locale = useAppStore((state) => state.locale);
  const destinations = useAppStore((state) => state.destinations);
  const activities = useAppStore((state) => state.activities);
  const saveTrip = useAppStore((state) => state.saveTrip);
  const [destinationId, setDestinationId] = useState(destinations[0]?.id);
  const destination = destinations.find((item) => item.id === destinationId);
  const [summary, setSummary] = useState('');
  const [draftId, setDraftId] = useState('');
  const { control, handleSubmit } = useForm<Values, unknown, Parsed>({
    resolver: schemaResolver<Values, Parsed>(async () => (await import('@/lib/formSchemas')).draftSchema),
    defaultValues: { startDate: localIsoDate(), budget: '3000000', partySize: '2', days: '2' },
  });

  function optionsFrom(values: Parsed): DraftOptions | null {
    if (!destination) return null;
    return {
      ...values,
      ownerId: user?.uid ?? 'guest',
      authorName: user?.name ?? 'Guest',
      destination,
      activities,
      locale,
      labels: { rest: t('stop.rest'), lodging: t('stop.lodging') },
    };
  }

  async function finish(options: DraftOptions, first: DraftResult) {
    const checked = repairDraft(options, first);
    setSummary(
      `${checked.feasible ? t('draft.ok') : t('draft.fix')}. ${t('draft.report', { before: first.warnings.length, after: checked.warnings.length, changes: checked.changes })}`,
    );
    await saveTrip(checked.trip);
    setDraftId(checked.trip.id);
  }

  const createByRules = handleSubmit(async (values) => {
    const options = optionsFrom(values);
    if (options) await finish(options, draftTrip(options));
  });

  const createByAi = handleSubmit(async (values) => {
    const options = optionsFrom(values);
    if (!options) return;
    setSummary('');
    const token = await getFirebaseAuth()?.currentUser?.getIdToken();
    if (!token) {
      router.push('/login');
      return;
    }
    try {
      const { budget, partySize, days } = values;
      const wish = { destinationId: options.destination.id, budget, partySize, days, month: Number(values.startDate.slice(5, 7)), interests: user?.interests ?? [] };
      const plan = await apiPost<{ days: string[][] }>('/api/draft', wish, token);
      await finish(options, tripFromPlan(options, plan.days));
    } catch (error) {
      setSummary(t(error instanceof Error && error.message === 'rate_limited' ? 'draft.limit' : 'draft.aiUnavailable'));
    }
  });

  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
          <Title>{t('draft.title')}</Title>
          <Body>{t('sim.disclaimer')}</Body>
          {destinations.map((item) => (
            <Button key={item.id} label={localizedName(item.name, locale)} tone={item.id === destinationId ? 'primary' : 'secondary'} onPress={() => setDestinationId(item.id)} />
          ))}
          <FormField control={control} name="startDate" label={t('trip.date')} />
          <FormField control={control} name="budget" label={t('trip.budget')} keyboardType="numeric" />
          <FormField control={control} name="partySize" label={t('trip.party')} keyboardType="numeric" />
          <FormField control={control} name="days" label={t('explore.days')} keyboardType="numeric" />
          <Button label={t('draft.create')} disabled={!destination} onPress={() => createByRules()} />
          {getFirebaseAuth() ? (
            <>
              <Body>{user ? t('draft.aiNote') : t('draft.aiLogin')}</Body>
              <Button label={t('draft.ai')} tone="secondary" disabled={!destination} onPress={() => createByAi()} />
            </>
          ) : null}
          {summary ? <Body>{summary}</Body> : null}
          {draftId ? <Button label={t('draft.open')} onPress={() => router.push(`/trip/${draftId}`)} /> : null}
        </ScrollView>
      </SafeAreaView>
    </Screen>
  );
}
