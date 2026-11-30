import { LOCALES_EAST } from './locales-east';
import { LOCALES_WEST } from './locales-west';
import type { Messages, SupportedLocale } from './types';

export { LANGUAGE_OPTIONS } from './types';
export type { Messages, SupportedLocale } from './types';

const DICTIONARIES: Record<SupportedLocale, Messages> = {
  ...LOCALES_EAST,
  ...LOCALES_WEST,
};

export function normalizeLocale(raw: string | undefined): SupportedLocale {
  const value = (raw || '').trim().toLowerCase().replace(/_/g, '-');
  if (!value) return 'en';
  if (value === 'zh-tw' || value === 'zh-hk' || value === 'zh-mo' || value.includes('hant')) {
    return 'zh-TW';
  }
  if (value.startsWith('zh')) return 'zh-CN';
  if (value.startsWith('ja')) return 'ja';
  if (value.startsWith('ko')) return 'ko';
  if (value.startsWith('es')) return 'es';
  if (value.startsWith('pt')) return 'pt';
  if (value.startsWith('fr')) return 'fr';
  if (value.startsWith('de')) return 'de';
  if (value.startsWith('ru')) return 'ru';
  if (value.startsWith('ar')) return 'ar';
  return 'en';
}

export function resolveLocale(
  preference: string | undefined,
  hostLocale: string | undefined,
): SupportedLocale {
  if (preference && preference !== 'auto') {
    return normalizeLocale(preference);
  }
  if (hostLocale) {
    return normalizeLocale(hostLocale);
  }
  if (typeof navigator !== 'undefined' && navigator.language) {
    return normalizeLocale(navigator.language);
  }
  return 'en';
}

export function isRtlLocale(locale: SupportedLocale): boolean {
  return locale === 'ar';
}

export type Translator = (
  key: keyof Messages,
  params?: Record<string, string | number>,
) => string;

export function createTranslator(locale: SupportedLocale): Translator {
  const dict = DICTIONARIES[locale] || DICTIONARIES.en;
  return (key, params) => {
    let text = dict[key] ?? DICTIONARIES.en[key] ?? key;
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
      }
    }
    return text;
  };
}
