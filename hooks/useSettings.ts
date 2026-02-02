/**
 * React Query hooks for settings operations
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateSettings } from '@/services/storageService';
import { Settings } from '@/types';
import { QUERY_KEYS, useSettings } from './useQuotes';

/**
 * Hook to update settings
 */
export function useUpdateSettings() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (updates: Partial<Settings>) => updateSettings(updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.appData });
    },
  });
}

/**
 * Hook to get and update a specific setting
 */
export function useSetting<K extends keyof Settings>(key: K) {
  const { data: settings } = useSettings();
  const updateMutation = useUpdateSettings();
  
  const value = settings?.[key];
  
  const setValue = (newValue: Settings[K]) => {
    updateMutation.mutate({ [key]: newValue });
  };
  
  return [value, setValue, updateMutation.isPending] as const;
}

/**
 * Hook to get frequency in milliseconds
 */
export function useFrequencyMs() {
  const { data: settings } = useSettings();
  
  if (!settings) return 10000; // Default 10 seconds
  
  const { frequencyValue, frequencyUnit } = settings;
  
  switch (frequencyUnit) {
    case 'seconds':
      return frequencyValue * 1000;
    case 'minutes':
      return frequencyValue * 60 * 1000;
    case 'hours':
      return frequencyValue * 60 * 60 * 1000;
    default:
      return frequencyValue * 1000;
  }
}
