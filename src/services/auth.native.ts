import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { GoogleAuthProvider, signInWithCredential } from 'firebase/auth';

import type { UserProfile } from '@/lib/types';

import {
  firebaseEnabled,
  loginEmail,
  loginGooglePopup,
  logoutAuth,
  registerEmail,
  resetPassword,
  sendOtp,
  verifyOtp,
} from './auth-shared';
import { getFirebaseAuth } from './firebase';

WebBrowser.maybeCompleteAuthSession();

export async function loginGoogle(): Promise<UserProfile> {
  const auth = getFirebaseAuth();
  const clientId = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID;
  if (!auth || !clientId) {
    return loginGooglePopup();
  }
  const redirectUri = AuthSession.makeRedirectUri({ scheme: 'tripwise' });
  const discovery = {
    authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenEndpoint: 'https://oauth2.googleapis.com/token',
  };
  const request = new AuthSession.AuthRequest({
    clientId,
    redirectUri,
    scopes: ['openid', 'profile', 'email'],
    responseType: AuthSession.ResponseType.IdToken,
    extraParams: { nonce: String(Date.now()) },
  });
  const result = await request.promptAsync(discovery);
  if (result.type !== 'success' || !result.params.id_token) {
    throw new Error('google_cancelled');
  }
  const credential = GoogleAuthProvider.credential(result.params.id_token);
  const signed = await signInWithCredential(auth, credential);
  return {
    uid: signed.user.uid,
    name: signed.user.displayName ?? signed.user.email ?? 'Google',
    email: signed.user.email ?? '',
    locale: 'vi',
    theme: 'system',
    interests: [],
    homeBase: '',
    avatarUrl: signed.user.photoURL,
  };
}

export { firebaseEnabled, loginEmail, logoutAuth, registerEmail, resetPassword, sendOtp, verifyOtp };
