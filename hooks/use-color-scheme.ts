import { useAppStore } from '@/store/useAppStore';

export function useColorScheme(): 'mentalHealth' | 'pink' | 'rainbow' | 'dark' {
  return useAppStore((state) => state.colorMode);
}
