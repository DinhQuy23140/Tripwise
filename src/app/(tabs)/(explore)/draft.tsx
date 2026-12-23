import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { FieldRow } from '@/components/FieldRow';
import { FormField } from '@/components/FormField';
import { Page } from '@/components/Page';
import { Body, Button, Card, Chip, Notice, Txt, Wrap } from '@/components/ui';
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
    <Page title={t('draft.title')} subtitle={t('draft.subtitle')} image="road" back="/">
      <Card>
        <Txt size="sm" weight="600">
          {t('trip.destination')}
        </Txt>
        <Wrap label={t('trip.destination')}>
          {destinations.map((item) => (
            <Chip key={item.id} label={localizedName(item.name, locale)} selected={item.id === destinationId} onPress={() => setDestinationId(item.id)} />
          ))}
        </Wrap>
        <FormField control={control} name="startDate" kind="date" label={t('trip.date')} />
        <FormField control={control} name="budget" kind="money" label={t('trip.budget')} next />
        <FieldRow>
          <FormField control={control} name="partySize" label={t('trip.party')} keyboardType="number-pad" next />
          <FormField control={control} name="days" label={t('explore.days')} keyboardType="number-pad" />
        </FieldRow>
        <Button icon="color-wand-outline" label={t('draft.create')} disabled={!destination} onPress={() => createByRules()} />
        {getFirebaseAuth() ? (
          <>
            <Button label={t('draft.ai')} tone="secondary" disabled={!destination} onPress={() => createByAi()} />
            <Body>{user ? t('draft.aiNote') : t('draft.aiLogin')}</Body>
          </>
        ) : null}
      </Card>
      {summary ? <Notice action={draftId ? <Button icon="open-outline" label={t('draft.open')} onPress={() => router.push(`/trip/${draftId}`)} /> : null}>{summary}</Notice> : null}
      <Body>{t('sim.disclaimer')}</Body>
    </Page>
  );
}
