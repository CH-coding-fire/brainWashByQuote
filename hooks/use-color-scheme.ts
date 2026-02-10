import { useAppStore } from '@/store/useAppStore';

export function useColorScheme(): 'mentalHealth' | 'pink' | 'rainbow' | 'rainbowSteroids' | 'dark' {
  return useAppStore((state) => state.colorMode);
}
