import type { DehydratedState } from '@tanstack/react-query';

/**
 * The snapshot was taken at build time, so its age says nothing about freshness. Invalidating it
 * keeps the rendered data (no hydration mismatch) while forcing a refetch as soon as each query
 * mounts, so price, stock and catalog edits are always live.
 */
export function markPrerenderedStateStale(state: DehydratedState): DehydratedState {
  return {
    ...state,
    queries: state.queries.map((query) => ({
      ...query,
      state: { ...query.state, isInvalidated: true },
    })),
  };
}
