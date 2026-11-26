import type { PropsWithChildren } from 'react';

/** Android and iOS fetch at runtime; only the static web export carries prerendered data. */
export function PrerenderedQueries({ children }: PropsWithChildren) {
  return children;
}
