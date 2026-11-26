import Head from 'expo-router/head';
import type { PropsWithChildren } from 'react';

/** Android and iOS: expo-router/head feeds Handoff and Spotlight metadata. */
export function DocumentHead({ children }: PropsWithChildren) {
  return <Head>{children}</Head>;
}
