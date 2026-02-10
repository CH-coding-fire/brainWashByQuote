import { useEffect, useState } from 'react';
import { useAppStore } from '@/store/useAppStore';

/**
 * To support static rendering, this value needs to be re-calculated on the client side for web
 */
export function useColorScheme(): 'mentalHealth' | 'pink' | 'rainbow' | 'rainbowSteroids' | 'dark' {
  const [hasHydrated, setHasHydrated] = useState(false);
  const colorMode = useAppStore((state) => state.colorMode);

  useEffect(() => {
    setHasHydrated(true);
  }, []);

  if (hasHydrated) {
    return colorMode;
  }

  return 'mentalHealth';
}
