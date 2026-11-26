import { useSyncExternalStore } from 'react';

const subscribeToNothing = () => () => undefined;

/**
 * False while React hydrates the static web export and true afterwards (always true on native).
 * Values only known in the browser, such as query strings, must wait for it; rendering them
 * during hydration differs from the prerendered HTML and React discards the markup (error #418).
 */
export function useIsHydrated(): boolean {
  return useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
}
