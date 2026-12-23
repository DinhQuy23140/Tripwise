import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Disclosure } from '@/components/Disclosure';
import { Icon } from '@/components/Icon';
import { InterestPicker } from '@/components/InterestPicker';
import { Page } from '@/components/Page';
import { PrivateImage } from '@/components/PrivateImage';
import { showToast } from '@/components/Toast';
import { Body, Button, Card, Field, ListRow, Segmented, Title, Txt, pressStyle } from '@/components/ui';
import { usePalette } from '@/hooks/use-palette';
import { confirm } from '@/lib/confirm';
import { localizedName } from '@/lib/format';
import { saveFile } from '@/lib/saveFile';
import type { LocaleCode, ThemePreference } from '@/lib/types';
import { logoutAuth } from '@/services/auth';
import { deleteTripFile, storageEnabled, uploadTripFile } from '@/services/storage';
import { useAppStore } from '@/store/app-store';
import { accents, space, type AccentName } from '@/theme/tokens';

export default function ProfileScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { mode, colors } = usePalette();
  const user = useAppStore((state) => state.user);
  const locale = useAppStore((state) => state.locale);
  const theme = useAppStore((state) => state.theme);
  const accent = useAppStore((state) => state.accent);
  const favorites = useAppStore((state) => state.favorites);
  const trips = useAppStore((state) => state.trips);
  const setLocale = useAppStore((state) => state.setLocale);
  const setTheme = useAppStore((state) => state.setTheme);
  const setAccent = useAppStore((state) => state.setAccent);
  const updateProfile = useAppStore((state) => state.updateProfile);
  const signOut = useAppStore((state) => state.signOut);
  const deleteAccountData = useAppStore((state) => state.deleteAccountData);
  const addReport = useAppStore((state) => state.addReport);
  const favorite = useAppStore((state) => state.destinations).filter((item) => favorites.includes(item.id));
  const [homeBase, setHomeBase] = useState(user?.homeBase ?? '');
  const [interests, setInterests] = useState(user?.interests ?? []);
  const [report, setReport] = useState('');
  const failed = (key: string) => () => showToast(t(key), { failed: true });

  async function changeAvatar() {
    const picked = await DocumentPicker.getDocumentAsync({ type: ['image/jpeg', 'image/png', 'image/webp'], copyToCacheDirectory: true });
    if (picked.canceled) return;
    const [file] = picked.assets;
    const previous = user?.avatarUrl;
    await updateProfile({ avatarUrl: await uploadTripFile(file.name, file.uri, file.mimeType ?? '') });
    if (previous) await deleteTripFile(previous).catch(() => undefined);
  }

  function exportData() {
    const { consents, reports } = useAppStore.getState();
    void Promise.resolve(saveFile('tripwise-data.json', JSON.stringify({ user, trips, favorites, consents, reports }, null, 2), 'application/json')).catch(failed('trip.exportFailed'));
  }

  return (
    <Page title={t('nav.account')} image="night">
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
          {user?.avatarUrl && storageEnabled ? <PrivateImage path={user.avatarUrl} label={user.name} size={64} round /> : <Icon name="person-outline" size={32} />}
          <View style={{ flex: 1, minWidth: 0 }}>
            <Txt size="lg" weight="700">
              {user ? user.name : t('profile.guest')}
            </Txt>
            <Body>{user ? user.email : t('profile.guestHint')}</Body>
          </View>
        </View>
        {user ? null : <Button icon="log-in-outline" label={t('auth.login')} onPress={() => router.push('/login')} />}
        {user && storageEnabled ? <Button icon="image-outline" label={t('profile.avatar')} tone="ghost" onPress={() => changeAvatar().catch(failed('ticket.failed'))} /> : null}
      </Card>
      <Card>
        <Title>{t('profile.display')}</Title>
        <Txt size="sm" weight="600">
          {t('profile.language')}
        </Txt>
        <Segmented label={t('profile.language')} value={locale} options={(['vi', 'en', 'ja'] as LocaleCode[]).map((code) => ({ value: code, label: t(`lang.${code}`) }))} onChange={(code) => void setLocale(code)} />
        <Txt size="sm" weight="600">
          {t('profile.theme')}
        </Txt>
        <Segmented label={t('profile.theme')} value={theme} options={(['light', 'dark', 'system'] as ThemePreference[]).map((code) => ({ value: code, label: t(`theme.${code}`) }))} onChange={(code) => void setTheme(code)} />
        <Txt size="sm" weight="600">
          {t('profile.accent')}
        </Txt>
        <View role="radiogroup" aria-label={t('profile.accent')} style={{ flexDirection: 'row', gap: space.sm }}>
          {(Object.keys(accents) as AccentName[]).map((name) => (
            <Pressable
              key={name}
              role="radio"
              aria-checked={accent === name}
              accessibilityLabel={t(`accent.${name}`)}
              onPress={() => void setAccent(name)}
              style={({ pressed }) => [{ flex: 1, minHeight: 72, alignItems: 'center', justifyContent: 'center', gap: space.xs }, pressStyle(pressed)]}
            >
              <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: accents[name][mode] }}>
                {accent === name ? <Icon name="checkmark" size={20} color={colors.onAccent} /> : null}
              </View>
              <Txt size="sm" weight={accent === name ? '700' : '400'} center>
                {t(`accent.${name}`)}
              </Txt>
            </Pressable>
          ))}
        </View>
      </Card>
      <View>
        <Disclosure id="profile-travel" title={t('profile.travel')} summary={[homeBase, ...interests.map((tag) => t(`tag.${tag}`, { defaultValue: tag }))].filter(Boolean).join(', ') || t('common.unknown')}>
          <Field label={t('profile.home')} value={homeBase} onChangeText={setHomeBase} />
          <InterestPicker value={interests} onChange={setInterests} />
          <Button label={t('profile.save')} disabled={!user} onPress={() => updateProfile({ homeBase, interests }).then(() => showToast(t('profile.saved')))} />
          {user ? null : <Body>{t('profile.guestHint')}</Body>}
        </Disclosure>
        <Disclosure id="profile-favorites" title={t('favorite.title')} summary={favorite.map((item) => localizedName(item.name, locale)).join(', ') || t('favorite.none')}>
          {favorite.length ? (
            favorite.map((item) => <ListRow key={item.id} icon="heart-outline" title={localizedName(item.name, locale)} onPress={() => router.push({ pathname: '/destination/[id]', params: { id: item.id } })} />)
          ) : (
            <Body>{t('favorite.none')}</Body>
          )}
        </Disclosure>
        <Disclosure id="profile-report" title={t('report.title')}>
          <Field label={t('report.text')} value={report} onChangeText={setReport} multiline />
          <Button
            icon="flag-outline"
            label={t('report.send')}
            tone="secondary"
            disabled={!report.trim()}
            onPress={() =>
              addReport('content', report.trim()).then(() => {
                setReport('');
                showToast(t('report.sent'));
              }, failed('auth.failed'))
            }
          />
        </Disclosure>
        <ListRow icon="download-outline" title={t('profile.export')} onPress={exportData} />
        <ListRow icon="lock-closed-outline" title={t('consent.title')} onPress={() => router.push('/consent')} />
        <ListRow icon="document-text-outline" title={t('legal.terms')} onPress={() => router.push('/legal/terms')} />
        <ListRow icon="document-text-outline" title={t('legal.privacy')} onPress={() => router.push('/legal/privacy')} />
        <ListRow icon="information-circle-outline" title={t('legal.disclaimer')} onPress={() => router.push('/legal/disclaimer')} />
        <ListRow icon="flag-outline" title={t('legal.complaint')} onPress={() => router.push('/legal/complaint')} />
        <ListRow icon="construct-outline" title={t('admin.title')} onPress={() => router.push('/admin')} />
        {user ? <ListRow icon="log-out-outline" title={t('auth.logout')} onPress={() => void logoutAuth().finally(() => signOut())} /> : null}
        <ListRow
          icon="trash-outline"
          title={t('profile.delete')}
          danger
          last
          onPress={async () => {
            if (!(await confirm(t('profile.confirmDelete')))) return;
            await deleteAccountData().then(() => router.replace('/'), failed('profile.deleteFailed'));
          }}
        />
      </View>
    </Page>
  );
}
