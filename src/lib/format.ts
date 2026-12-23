import type { LocaleCode } from './types';

const localeTag: Record<LocaleCode, string> = {
  vi: 'vi-VN',
  en: 'en-US',
  ja: 'ja-JP',
};

export function formatMoney(amount: number, locale: LocaleCode): string {
  return new Intl.NumberFormat(localeTag[locale], {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatMinutes(total: number, locale: LocaleCode): string {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  const date = new Date(Date.UTC(2026, 0, 1, hours, minutes));
  return new Intl.DateTimeFormat(localeTag[locale], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'UTC',
  }).format(date);
}

export function localizedName(
  value: { vi: string; en?: string; ja?: string },
  locale: LocaleCode,
): string {
  return value[locale] || value.vi;
}
