import { hydrate, useQueryClient, type DehydratedState } from '@tanstack/react-query';
import { useLoaderData } from 'expo-router';
import { useMemo, type PropsWithChildren } from 'react';

import { useIsHydrated } from '@/shared/hooks/use-is-hydrated';

import type { PrerenderLoader } from './prerender-loader';
import { markPrerenderedStateStale } from './stale-snapshot';

const SNAPSHOT_ELEMENT_ID = 'prerendered-queries';
const isStaticRender = typeof window === 'undefined';

/** JSON for a <script> element: "<" is escaped so the payload cannot close it. */
function serializeSnapshot(state: DehydratedState): string {
  return JSON.stringify(state).replace(/</g, '\\u003c');
}

/** Build time: the route loader result is available synchronously. */
function useStaticRenderSnapshot(): string | null {
  const state = useLoaderData<PrerenderLoader>();
  return state ? serializeSnapshot(state) : null;
}

/**
 * Browser: the snapshot is read from the HTML once, while React hydrates it. `useLoaderData` is
 * deliberately not used here: its key includes the query string, so every filter change or
 * `?utm_` entry would suspend the route waiting for a loader request. After hydration the
 * screens fetch through their hooks as usual.
 */
function useBrowserSnapshot(): string | null {
  const isHydrated = useIsHydrated();
  if (isHydrated) return null;
  return document.getElementById(SNAPSHOT_ELEMENT_ID)?.textContent ?? null;
}

const useSnapshot = isStaticRender ? useStaticRenderSnapshot : useBrowserSnapshot;

/**
 * Writes the route's prerendered queries into the cache before the screen renders, so the static
 * HTML and the hydration render read the same data, and embeds that snapshot for the browser.
 */
export function PrerenderedQueries({ children }: PropsWithChildren) {
  const queryClient = useQueryClient();
  const snapshot = useSnapshot();
  useMemo(() => {
    if (!snapshot) return;
    hydrate(queryClient, markPrerenderedStateStale(JSON.parse(snapshot) as DehydratedState));
  }, [queryClient, snapshot]);

  return (
    <>
      {snapshot ? (
        <script
          id={SNAPSHOT_ELEMENT_ID}
          type="application/json"
          dangerouslySetInnerHTML={{ __html: snapshot }}
        />
      ) : null}
      {children}
    </>
  );
}
