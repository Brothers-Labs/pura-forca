import { useIsFocused } from 'expo-router';
import type { PropsWithChildren } from 'react';

/**
 * Web: React 19 hoists <title>, <meta> and <link> into <head>, both in the static export and on
 * client navigation. The static renderer does not serialize expo-router/head (Helmet), so tags
 * rendered through it never reached the exported HTML. Screens kept mounted by the stack are
 * skipped, otherwise their tags would coexist with the current page's.
 */
export function DocumentHead({ children }: PropsWithChildren) {
  const isFocused = useIsFocused();
  return isFocused ? children : null;
}
