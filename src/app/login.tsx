import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FormField } from '@/components/FormField';
import { Body, Button, Field, Screen, Title } from '@/components/ui';
import { schemaResolver } from '@/lib/formResolver';
import { firebaseEnabled, loginEmail, loginGoogle, registerEmail, resetPassword, sendOtp, verifyOtp } from '@/services/auth';
import { getFirebaseAuth } from '@/services/firebase';
import { useAppStore } from '@/store/app-store';

type Account = { name: string; email: string; password: string };

export default function LoginScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const locale = useAppStore((state) => state.locale);
  const setUser = useAppStore((state) => state.setUser);
  const syncAccount = useAppStore((state) => state.syncAccount);
  const signInLocal = useAppStore((state) => state.signInLocal);
  const { control, handleSubmit, trigger, getValues } = useForm<Account, unknown, Account>({
    resolver: schemaResolver<Account, Account>(async () => (await import('@/lib/formSchemas')).accountSchema),
    defaultValues: { name: '', email: '', password: '' },
  });
  const [otp, setOtp] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  function hasConsent() {
    const { consents } = useAppStore.getState();
    return ['account', 'itinerary'].every((purpose) => consents.filter((item) => item.purpose === purpose).at(-1)?.granted);
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setMessage('');
    try {
      await action();
    } catch {
      setMessage(t('auth.failed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
          <Title>{t('auth.login')}</Title>
          {!firebaseEnabled ? <Body>{t('auth.demo')}</Body> : null}
          <FormField control={control} name="name" label={t('auth.name')} autoComplete="name" />
          <FormField control={control} name="email" label={t('auth.email')} autoCapitalize="none" autoComplete="email" keyboardType="email-address" />
          <FormField control={control} name="password" label={t('auth.password')} autoComplete="password" secureTextEntry />
          <Field label={t('auth.otp')} value={otp} onChangeText={setOtp} keyboardType="numeric" />
          {message ? <Body>{message}</Body> : null}
          <Button
            label={t('auth.login')}
            disabled={busy}
            onPress={() =>
              handleSubmit(({ name, email, password }) =>
                run(async () => {
                  if (!firebaseEnabled) {
                    await signInLocal(email, name || email.split('@')[0] || email);
                    router.replace('/trips');
                    return;
                  }
                  const user = await loginEmail(email, password);
                  const verified = getFirebaseAuth()?.currentUser?.emailVerified ?? false;
                  await setUser(user, verified);
                  if (!verified) {
                    await sendOtp(locale);
                    setMessage(t('auth.otpSent'));
                    return;
                  }
                  await syncAccount();
                  router.replace(hasConsent() ? '/trips' : '/consent');
                }),
              )()
            }
          />
          <Button
            label={t('auth.register')}
            tone="secondary"
            disabled={busy}
            onPress={() =>
              handleSubmit(({ name, email, password }) =>
                run(async () => {
                  if (!firebaseEnabled) {
                    await signInLocal(email, name || email);
                    router.replace('/consent');
                    return;
                  }
                  const user = await registerEmail(email, password, name || email);
                  await setUser(user, false);
                  await sendOtp(locale);
                  setMessage(t('auth.otpSent'));
                }),
              )()
            }
          />
          <Button
            label={t('auth.verify')}
            tone="secondary"
            disabled={busy || !otp}
            onPress={() =>
              run(async () => {
                if (!useAppStore.getState().user) return;
                if (!firebaseEnabled) {
                  await setUser(useAppStore.getState().user, true);
                  router.replace('/consent');
                  return;
                }
                await verifyOtp(otp);
                await setUser(useAppStore.getState().user, true);
                await syncAccount();
                router.replace('/consent');
              })
            }
          />
          <Button
            label={t('auth.google')}
            tone="secondary"
            disabled={busy}
            onPress={() =>
              run(async () => {
                if (!firebaseEnabled) {
                  setMessage(t('auth.googleMissing'));
                  return;
                }
                const user = await loginGoogle();
                await setUser(user, true);
                router.replace('/consent');
              })
            }
          />
          <Button
            label={t('auth.forgot')}
            tone="secondary"
            onPress={async () => {
              if (await trigger('email')) 
                await run(async () => {
                  await resetPassword(getValues('email').trim());
                  setMessage(t('auth.resetSent'));
                });
            }}
          />
        </ScrollView>
      </SafeAreaView>
    </Screen>
  );
}
