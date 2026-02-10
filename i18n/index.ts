/**
 * i18n Translation Registry
 * Maps language codes to translation files and provides lookup with interpolation
 */

import en from './translations/en';
import type { TranslationKeys } from './translations/en';

// Lazy-load translations to avoid bundling everything upfront
const translationLoaders: Record<string, () => Record<string, string>> = {
  'en-US': () => en,
  'en-GB': () => en,
  'zh-CN': () => require('./translations/zh-CN').default,
  'zh-TW': () => require('./translations/zh-TW').default,
  'yue-HK': () => require('./translations/yue-HK').default,
  'ja-JP': () => require('./translations/ja').default,
  'ko-KR': () => require('./translations/ko').default,
  'es-ES': () => require('./translations/es').default,
  'es-MX': () => require('./translations/es').default,
  'fr-FR': () => require('./translations/fr').default,
  'de-DE': () => require('./translations/de').default,
  'it-IT': () => require('./translations/it').default,
  'pt-BR': () => require('./translations/pt').default,
  'ru-RU': () => require('./translations/ru').default,
  'ar-SA': () => require('./translations/ar').default,
  'hi-IN': () => require('./translations/hi').default,
  'th-TH': () => require('./translations/th').default,
  'vi-VN': () => require('./translations/vi').default,
};

// Cache loaded translations
const translationCache: Record<string, Record<string, string>> = {};

function getTranslations(langCode: string): Record<string, string> {
  if (translationCache[langCode]) {
    return translationCache[langCode];
  }

  const loader = translationLoaders[langCode];
  if (loader) {
    const translations = loader();
    translationCache[langCode] = translations;
    return translations;
  }

  // Fallback to English
  translationCache[langCode] = en;
  return en;
}

/**
 * Get a translated string with optional interpolation
 * @param langCode - Language code (e.g., 'en-US', 'zh-CN')
 * @param key - Translation key (e.g., 'home.title')
 * @param params - Optional interpolation params (e.g., { n: 5 })
 */
export function getTranslation(
  langCode: string,
  key: TranslationKeys | string,
  params?: Record<string, string | number>
): string {
  const translations = getTranslations(langCode);
  let text = translations[key] ?? en[key as TranslationKeys] ?? key;

  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      text = text.replace(new RegExp(`\\{\\{${k}\\}\\}`, 'g'), String(v));
    });
  }

  return text;
}

export type { TranslationKeys };
