import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { FormField } from '@/components/FormField';
import { Page } from '@/components/Page';
import { Button, Card, Field, Notice, Segmented } from '@/components/ui';
import { schemaResolver } from '@/lib/formResolver';
import { firebaseEnabled, loginEmail, loginGoogle, registerEmail, resetPassword, sendOtp, verifyOtp } from '@/services/auth';
import { getFirebaseAuth } from '@/services/firebase';
import { useAppStore } from '@/store/app-store';

type Account = { name: string; email: string; password: string };

export default function LoginScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const locale = useAppStore((state) => state.locale);
  const user = useAppStore((state) => state.user);
  const verified = useAppStore((state) => state.emailVerified);
  const setUser = useAppStore((state) => state.setUser);
  const syncAccount = useAppStore((state) => state.syncAccount);
  const signInLocal = useAppStore((state) => state.signInLocal);
  const { control, handleSubmit, trigger, getValues } = useForm<Account, unknown, Account>({
    resolver: schemaResolver<Account, Account>(async () => (await import('@/lib/formSchemas')).accountSchema),
    defaultValues: { name: '', email: '', password: '' },
  });
  const [mode, setMode] = useState<'login' | 'register'>('login');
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

  const signIn = handleSubmit(({ name, email, password }) =>
    run(async () => {
      if (!firebaseEnabled) {
        await signInLocal(email, name || email.split('@')[0] || email);
        router.replace('/trips');
        return;
      }
      const account = await loginEmail(email, password);
      const confirmed = getFirebaseAuth()?.currentUser?.emailVerified ?? false;
      await setUser(account, confirmed);
      if (!confirmed) {
        await sendOtp(locale);
        setMessage(t('auth.otpSent'));
        return;
      }
      await syncAccount();
      router.replace(hasConsent() ? '/trips' : '/consent');
    }),
  );

  const signUp = handleSubmit(({ name, email, password }) =>
    run(async () => {
      if (!firebaseEnabled) {
        await signInLocal(email, name || email);
        router.replace('/consent');
        return;
      }
      const account = await registerEmail(email, password, name || email);
      await setUser(account, false);
      await sendOtp(locale);
      setMessage(t('auth.otpSent'));
    }),
  );

  const verify = () =>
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
    });

  const google = () =>
    run(async () => {
      if (!firebaseEnabled) {
        setMessage(t('auth.googleMissing'));
        return;
      }
      const account = await loginGoogle();
      await setUser(account, true);
      router.replace('/consent');
    });

  async function forgot() {
    if (!(await trigger('email'))) return;
    await run(async () => {
      await resetPassword(getValues('email').trim());
      setMessage(t('auth.resetSent'));
    });
  }

  const registering = mode === 'register';
  const title = t(registering ? 'auth.register' : 'auth.login');
  const submit = () => (registering ? signUp() : signIn());

  return (
    <Page title={title} image="hills" back="/profile" standalone maxWidth={480}>
      {!firebaseEnabled ? <Notice>{t('auth.demo')}</Notice> : null}
      <Segmented
        label={t('nav.account')}
        value={mode}
        options={[
          { value: 'login', label: t('auth.login') },
          { value: 'register', label: t('auth.register') },
        ]}
        onChange={setMode}
      />
      {registering ? <FormField control={control} name="name" label={t('auth.name')} autoComplete="name" autoCapitalize="words" next /> : null}
      <FormField control={control} name="email" label={t('auth.email')} autoCapitalize="none" autoCorrect={false} autoComplete="email" keyboardType="email-address" inputMode="email" next />
      <FormField control={control} name="password" label={t('auth.password')} autoComplete={registering ? 'new-password' : 'current-password'} secureTextEntry onSubmitEditing={() => void submit()} />
      {message ? <Notice>{message}</Notice> : null}
      <Button label={title} disabled={busy} onPress={submit} />
      {user && !verified ? (
        <Card>
          <Field label={t('auth.otp')} value={otp} onChangeText={setOtp} keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" />
          <Button label={t('auth.verify')} tone="secondary" disabled={busy || !otp} onPress={verify} />
        </Card>
      ) : null}
      <Button label={t('auth.google')} tone="secondary" disabled={busy} onPress={google} />
      {registering ? null : <Button label={t('auth.forgot')} tone="ghost" disabled={busy} onPress={forgot} />}
    </Page>
  );
}
