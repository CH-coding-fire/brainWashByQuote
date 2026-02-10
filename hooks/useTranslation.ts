/**
 * useTranslation Hook
 * Returns a t() function bound to the current UI language from settings
 */

import { useCallback } from 'react';
import { getTranslation, TranslationKeys } from '@/i18n';
import { useSettings } from '@/hooks/useQuotes';

export function useTranslation() {
  const { data: settings } = useSettings();
  const language = settings?.language ?? 'en-US';

  const t = useCallback(
    (key: TranslationKeys | string, params?: Record<string, string | number>): string => {
      return getTranslation(language, key, params);
    },
    [language]
  );

  return { t, language };
}
