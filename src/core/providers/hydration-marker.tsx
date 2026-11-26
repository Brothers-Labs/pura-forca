import { useEffect } from 'react';
import { Platform } from 'react-native';

/**
 * Flags the document once React has hydrated the static HTML. Automated tests wait for it
 * before interacting, since inputs are not interactive until hydration completes.
 */
export function HydrationMarker() {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    document.documentElement.dataset.hydrated = 'true';
  }, []);
  return null;
}
