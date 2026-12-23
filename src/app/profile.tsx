import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppNav } from '@/components/AppNav';
import { PrivateImage } from '@/components/PrivateImage';
import { InterestPicker } from '@/components/InterestPicker';
import { Body, Button, Field, Screen, Title } from '@/components/ui';
import { confirm } from '@/lib/confirm';
import { localizedName } from '@/lib/format';
import { saveFile } from '@/lib/saveFile';
import type { LocaleCode, ThemePreference } from '@/lib/types';
import { logoutAuth } from '@/services/auth';
import { deleteTripFile, storageEnabled, uploadTripFile } from '@/services/storage';
import { useAppStore } from '@/store/app-store';

export default function ProfileScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const user = useAppStore((state) => state.user);
  const locale = useAppStore((state) => state.locale);
  const theme = useAppStore((state) => state.theme);
  const favorites = useAppStore((state) => state.favorites);
  const trips = useAppStore((state) => state.trips);
  const setLocale = useAppStore((state) => state.setLocale);
  const setTheme = useAppStore((state) => state.setTheme);
  const updateProfile = useAppStore((state) => state.updateProfile);
  const signOut = useAppStore((state) => state.signOut);
  const deleteAccountData = useAppStore((state) => state.deleteAccountData);
  const addReport = useAppStore((state) => state.addReport);
  const [homeBase, setHomeBase] = useState(user?.homeBase ?? '');
  const [interests, setInterests] = useState(user?.interests ?? []);
  const [deleteFailed, setDeleteFailed] = useState(false);
  const [report, setReport] = useState('');
  const [reported, setReported] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const destinations = useAppStore((state) => state.destinations);

  async function changeAvatar() {
    const picked = await DocumentPicker.getDocumentAsync({ type: ['image/jpeg', 'image/png', 'image/webp'], copyToCacheDirectory: true });
    if (picked.canceled) return;
    const [file] = picked.assets;
    const previous = user?.avatarUrl;
    await updateProfile({ avatarUrl: await uploadTripFile(file.name, file.uri, file.mimeType ?? '') });
    if (previous) await deleteTripFile(previous).catch(() => undefined);
  }

  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
          <Title>{t('nav.profile')}</Title>
          <Body>{user ? `${user.name} · ${user.email}` : t('auth.login')}</Body>
          {user?.avatarUrl && storageEnabled ? <PrivateImage path={user.avatarUrl} label={user.name} size={96} round /> : null}
          {user && storageEnabled ? (
            <Button
              label={t('profile.avatar')}
              tone="secondary"
              onPress={() => {
                setAvatarFailed(false);
                void changeAvatar().catch(() => setAvatarFailed(true));
              }}
            />
          ) : null}
          {avatarFailed ? <Body>{t('ticket.failed')}</Body> : null}
          {(['vi', 'en', 'ja'] as LocaleCode[]).map((code) => (
            <Button key={code} label={t(`lang.${code}`)} tone={locale === code ? 'primary' : 'secondary'} onPress={() => void setLocale(code)} />
          ))}
          {(['light', 'dark', 'system'] as ThemePreference[]).map((code) => (
            <Button key={code} label={t(`theme.${code}`)} tone={theme === code ? 'primary' : 'secondary'} onPress={() => void setTheme(code)} />
          ))}
          <Field label={t('profile.home')} value={homeBase} onChangeText={setHomeBase} />
          <InterestPicker value={interests} onChange={setInterests} />
          <Button
            label={t('profile.save')}
            disabled={!user}
            onPress={() => updateProfile({ homeBase, interests })}
          />
          <Body>
            {t('favorite.add')}: {destinations.filter((item) => favorites.includes(item.id)).map((item) => localizedName(item.name, locale)).join(', ') || t('status.empty')}
          </Body>
          <Button
            label={t('profile.export')}
            tone="secondary"
            onPress={() => void saveFile('tripwise-data.json', JSON.stringify({ user, trips, favorites, consents: useAppStore.getState().consents, reports: useAppStore.getState().reports }, null, 2), 'application/json')}
          />
          <Field label={t('report.title')} value={report} onChangeText={setReport} />
          <Button
            label={t('report.send')}
            tone="secondary"
            disabled={!report.trim()}
            onPress={() =>
              addReport('content', report.trim()).then(
                () => {
                  setReport('');
                  setReported(true);
                },
                () => setReported(false),
              )
            }
          />
          {reported ? <Body>{t('report.sent')}</Body> : null}
          <Button label={t('consent.title')} tone="secondary" onPress={() => router.push('/consent')} />
          <Button label={t('legal.terms')} tone="secondary" onPress={() => router.push('/legal/terms')} />
          <Button label={t('legal.privacy')} tone="secondary" onPress={() => router.push('/legal/privacy')} />
          <Button label={t('legal.disclaimer')} tone="secondary" onPress={() => router.push('/legal/disclaimer')} />
          <Button label={t('legal.complaint')} tone="secondary" onPress={() => router.push('/legal/complaint')} />
          <Button label={t('admin.title')} tone="secondary" onPress={() => router.push('/admin')} />
          {user ? (
            <Button
              label={t('auth.logout')}
              onPress={() => {
                void logoutAuth().finally(() => signOut());
              }}
            />
          ) : (
            <Button label={t('auth.login')} onPress={() => router.push('/login')} />
          )}
          {deleteFailed ? <Body>{t('profile.deleteFailed')}</Body> : null}
          <Button
            label={t('profile.delete')}
            tone="secondary"
            onPress={async () => {
              if (!(await confirm(t('profile.confirmDelete')))) return;
              await deleteAccountData().then(
                () => router.replace('/'),
                () => setDeleteFailed(true),
              );
            }}
          />
        </ScrollView>
        <AppNav />
      </SafeAreaView>
    </Screen>
  );
}
