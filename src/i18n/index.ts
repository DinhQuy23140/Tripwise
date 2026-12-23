import * as Localization from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from '../../locales/en.json';
import ja from '../../locales/ja.json';
import vi from '../../locales/vi.json';
import type { LocaleCode } from '@/lib/types';

export function detectLocale(): LocaleCode {
  const language = Localization.getLocales()[0]?.languageCode;
  if (language === 'en' || language === 'ja' || language === 'vi') return language;
  return 'vi';
}

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    compatibilityJSON: 'v4',
    resources: {
      vi: { translation: vi },
      en: { translation: en },
      ja: { translation: ja },
    },
    lng: detectLocale(),
    fallbackLng: 'vi',
    interpolation: { escapeValue: false },
  });
}

export default i18n;
