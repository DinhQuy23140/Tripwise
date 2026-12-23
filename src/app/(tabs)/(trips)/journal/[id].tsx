import * as DocumentPicker from 'expo-document-picker';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, View } from 'react-native';

import { Page } from '@/components/Page';
import { PrivateImage } from '@/components/PrivateImage';
import { showToast } from '@/components/Toast';
import { Body, Button, Card, Field, IconButton, ListRow, StateView, Title } from '@/components/ui';
import { coverSource } from '@/lib/covers';
import type { Ticket, Trip } from '@/lib/types';
import { FILE_TYPES, deleteTripFile, storageEnabled, tripFileUrl, uploadTripFile } from '@/services/storage';
import { useAppStore } from '@/store/app-store';

export default function JournalScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const locale = useAppStore((state) => state.locale);
  const user = useAppStore((state) => state.user);
  const trip = useAppStore((state) => state.trips.find((item) => item.id === id));
  const destination = useAppStore((state) => state.destinations.find((item) => item.id === trip?.destinationId));
  const saveTrip = useAppStore((state) => state.saveTrip);
  const [note, setNote] = useState('');
  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);

  if (!trip) {
    return (
      <Page title={t('journal.title')} back="/trips">
        <StateView icon="book-outline" title={t('trip.missing')} />
      </Page>
    );
  }

  const canEdit = trip.ownerId === 'guest' || trip.ownerId === user?.uid || (user ? trip.roles[user.uid] === 'editor' : false);
  const canUpload = canEdit && storageEnabled && Boolean(user);
  const journal = trip.journal ?? [];
  const tickets = trip.tickets ?? [];
  const save = (patch: Partial<Trip>) => void saveTrip({ ...trip, ...patch });

  function runFileAction(action: () => Promise<void>) {
    setBusy(true);
    action()
      .catch(() => showToast(t('ticket.failed'), { failed: true }))
      .finally(() => setBusy(false));
  }

  /** Reads the trip again because an upload can outlast other edits. */
  async function updateTickets(change: (current: Ticket[]) => Ticket[]) {
    const latest = useAppStore.getState().trips.find((item) => item.id === id);
    if (latest) await saveTrip({ ...latest, tickets: change(latest.tickets ?? []) });
  }

  async function attach(ticket: Ticket) {
    const picked = await DocumentPicker.getDocumentAsync({ type: FILE_TYPES, copyToCacheDirectory: true });
    if (picked.canceled) return;
    const [file] = picked.assets;
    const filePath = await uploadTripFile(file.name, file.uri, file.mimeType ?? '');
    await updateTickets((current) => current.map((item) => (item.id === ticket.id ? { ...item, filePath } : item)));
  }

  async function addPhoto() {
    const picked = await DocumentPicker.getDocumentAsync({ type: FILE_TYPES.filter((type) => type.startsWith('image/')), copyToCacheDirectory: true });
    if (picked.canceled) return;
    const [file] = picked.assets;
    const photoPath = await uploadTripFile(file.name, file.uri, file.mimeType ?? '');
    const latest = useAppStore.getState().trips.find((item) => item.id === id);
    if (latest) await saveTrip({ ...latest, journal: [{ id: `note-${Date.now()}`, text: note.trim(), createdAt: Date.now(), photoPath }, ...(latest.journal ?? [])] });
    setNote('');
  }

  async function removeEntry(entryId: string, photoPath?: string) {
    if (photoPath) await deleteTripFile(photoPath);
    const latest = useAppStore.getState().trips.find((item) => item.id === id);
    if (latest) await saveTrip({ ...latest, journal: (latest.journal ?? []).filter((item) => item.id !== entryId) });
  }

  async function removeTicket(ticket: Ticket) {
    if (ticket.filePath) await deleteTripFile(ticket.filePath);
    await updateTickets((current) => current.filter((item) => item.id !== ticket.id));
  }

  return (
    <Page title={t('journal.title')} subtitle={trip.title || trip.destinationName} image={coverSource(trip, destination)} back={{ pathname: '/trip/[id]', params: { id } }}>
      <Card>
        <Title>{t('journal.notes')}</Title>
        {canEdit ? (
          <>
            <Field label={t('journal.note')} value={note} onChangeText={setNote} multiline />
            <Button
              icon="add"
              label={t('journal.add')}
              disabled={!note.trim()}
              onPress={() => {
                save({ journal: [{ id: `note-${Date.now()}`, text: note.trim(), createdAt: Date.now() }, ...journal] });
                setNote('');
              }}
            />
          </>
        ) : null}
        {canUpload ? <Button icon="camera-outline" label={t('journal.addPhoto')} tone="secondary" disabled={busy} onPress={() => runFileAction(addPhoto)} /> : null}
        {journal.length ? null : <Body>{t('journal.empty')}</Body>}
        <View>
          {journal.map((entry, index) => {
            const name = entry.text || t('journal.photo');
            return (
              <View key={entry.id}>
                <ListRow
                  title={name}
                  sub={new Date(entry.createdAt).toLocaleString(locale)}
                  last={index === journal.length - 1}
                  right={canEdit ? <IconButton icon="trash-outline" label={`${t('common.remove')}: ${name}`} disabled={busy} onPress={() => runFileAction(() => removeEntry(entry.id, entry.photoPath))} /> : null}
                />
                {entry.photoPath ? <PrivateImage path={entry.photoPath} label={name} size={240} /> : null}
              </View>
            );
          })}
        </View>
      </Card>
      <Card>
        <Title>{t('ticket.title')}</Title>
        {canEdit ? (
          <>
            <Field label={t('ticket.name')} value={title} onChangeText={setTitle} next />
            <Field label={t('trip.ticket')} value={code} onChangeText={setCode} autoCapitalize="characters" />
            <Button
              icon="ticket-outline"
              label={t('ticket.add')}
              tone="secondary"
              disabled={!title.trim()}
              onPress={() => {
                save({ tickets: [...tickets, { id: `ticket-${Date.now()}`, title: title.trim(), code: code.trim() }] });
                setTitle('');
                setCode('');
              }}
            />
          </>
        ) : null}
        {tickets.length ? null : <Body>{t('ticket.empty')}</Body>}
        <View>
          {tickets.map((ticket, index) => (
            <View key={ticket.id}>
              <ListRow
                icon="ticket-outline"
                title={[ticket.title, ticket.code].filter(Boolean).join(' · ')}
                last={index === tickets.length - 1}
                right={canEdit ? <IconButton icon="trash-outline" label={`${t('common.remove')}: ${ticket.title}`} disabled={busy} onPress={() => runFileAction(() => removeTicket(ticket))} /> : null}
              />
              {ticket.filePath ? (
                <Button icon="open-outline" label={t('ticket.open')} tone="ghost" disabled={busy} onPress={() => runFileAction(async () => void (await Linking.openURL(await tripFileUrl(ticket.filePath!))))} />
              ) : canUpload ? (
                <Button icon="link-outline" label={t('ticket.attach')} tone="ghost" disabled={busy} onPress={() => runFileAction(() => attach(ticket))} />
              ) : null}
            </View>
          ))}
        </View>
      </Card>
    </Page>
  );
}
