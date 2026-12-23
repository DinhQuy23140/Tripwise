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

/** `2026-12-24` as the locale writes it. Dates are plain calendar days, so no time zone is applied. */
export function formatDate(iso: string, locale: LocaleCode, style: 'short' | 'long' = 'short'): string {
  const at = Date.parse(`${iso}T00:00:00Z`);
  if (Number.isNaN(at)) return '';
  return new Intl.DateTimeFormat(localeTag[locale], {
    day: 'numeric',
    month: style === 'long' ? 'long' : 'numeric',
    ...(style === 'long' ? { year: 'numeric' as const } : { weekday: 'short' as const }),
    timeZone: 'UTC',
  }).format(at);
}

export function formatDistance(km: number, locale: LocaleCode): string {
  return `${new Intl.NumberFormat(localeTag[locale], { maximumFractionDigits: km < 10 ? 1 : 0 }).format(km)} km`;
}

type Translate = (key: string, values?: Record<string, unknown>) => string;

export function formatDuration(minutes: number, t: Translate): string {
  const hours = Math.floor(minutes / 60);
  const rest = Math.round(minutes % 60);
  if (!hours) return t('sim.minutes', { count: rest });
  return rest ? t('time.hoursMinutes', { hours, minutes: rest }) : t('time.hours', { hours });
}

export function localizedName(
  value: { vi: string; en?: string; ja?: string },
  locale: LocaleCode,
): string {
  return value[locale] || value.vi;
}
