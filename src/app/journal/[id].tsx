import * as DocumentPicker from 'expo-document-picker';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrivateImage } from '@/components/PrivateImage';
import { Body, Button, Card, Field, Screen, Title } from '@/components/ui';
import type { Ticket, Trip } from '@/lib/types';
import { FILE_TYPES, deleteTripFile, storageEnabled, tripFileUrl, uploadTripFile } from '@/services/storage';
import { useAppStore } from '@/store/app-store';

export default function JournalScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const locale = useAppStore((state) => state.locale);
  const user = useAppStore((state) => state.user);
  const trip = useAppStore((state) => state.trips.find((item) => item.id === id));
  const saveTrip = useAppStore((state) => state.saveTrip);
  const [note, setNote] = useState('');
  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  if (!trip) {
    return (
      <Screen>
        <Body>{t('status.empty')}</Body>
      </Screen>
    );
  }

  const canEdit = trip.ownerId === 'guest' || trip.ownerId === user?.uid || (user ? trip.roles[user.uid] === 'editor' : false);
  const journal = trip.journal ?? [];
  const tickets = trip.tickets ?? [];
  const save = (patch: Partial<Trip>) => void saveTrip({ ...trip, ...patch });

  function runFileAction(action: () => Promise<void>) {
    setBusy(true);
    setFailed(false);
    action()
      .catch(() => setFailed(true))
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
    <Screen>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
          <Title>{t('journal.title')}</Title>
          <Body>{trip.title || trip.destinationName}</Body>
          {canEdit ? (
            <>
              <Field label={t('journal.note')} value={note} onChangeText={setNote} multiline />
              <Button
                label={t('journal.add')}
                disabled={!note.trim()}
                onPress={() => {
                  save({ journal: [{ id: `note-${Date.now()}`, text: note.trim(), createdAt: Date.now() }, ...journal] });
                  setNote('');
                }}
              />
              {storageEnabled && user ? <Button label={t('journal.addPhoto')} tone="secondary" disabled={busy} onPress={() => runFileAction(addPhoto)} /> : null}
            </>
          ) : null}
          {journal.map((entry) => (
            <Card key={entry.id}>
              <Body>{new Date(entry.createdAt).toLocaleString(locale)}</Body>
              {entry.text ? <Body>{entry.text}</Body> : null}
              {entry.photoPath ? <PrivateImage path={entry.photoPath} label={entry.text || t('journal.photo')} size={240} /> : null}
              {canEdit ? (
                <Button label={t('common.remove')} tone="secondary" disabled={busy} onPress={() => runFileAction(() => removeEntry(entry.id, entry.photoPath))} />
              ) : null}
            </Card>
          ))}
          {canEdit ? (
            <>
              <Field label={t('ticket.name')} value={title} onChangeText={setTitle} />
              <Field label={t('trip.ticket')} value={code} onChangeText={setCode} autoCapitalize="characters" />
              <Button
                label={t('ticket.add')}
                disabled={!title.trim()}
                onPress={() => {
                  save({ tickets: [...tickets, { id: `ticket-${Date.now()}`, title: title.trim(), code: code.trim() }] });
                  setTitle('');
                  setCode('');
                }}
              />
            </>
          ) : null}
          {failed ? <Body>{t('ticket.failed')}</Body> : null}
          {tickets.map((ticket) => (
            <Card key={ticket.id}>
              <Body>
                {ticket.title}
                {ticket.code ? ` · ${ticket.code}` : ''}
              </Body>
              {ticket.filePath ? (
                <Button
                  label={t('ticket.open')}
                  disabled={busy}
                  onPress={() => runFileAction(async () => void (await Linking.openURL(await tripFileUrl(ticket.filePath!))))}
                />
              ) : canEdit && storageEnabled && user ? (
                <Button label={t('ticket.attach')} tone="secondary" disabled={busy} onPress={() => runFileAction(() => attach(ticket))} />
              ) : null}
              {canEdit ? (
                <Button label={t('common.remove')} tone="secondary" disabled={busy} onPress={() => runFileAction(() => removeTicket(ticket))} />
              ) : null}
            </Card>
          ))}
        </ScrollView>
      </SafeAreaView>
    </Screen>
  );
}
