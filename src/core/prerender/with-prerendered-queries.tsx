import type { ComponentType } from 'react';

import { PrerenderedQueries } from './prerendered-queries';

/**
 * Renders a route screen with the queries its `loader` prerendered. Only routes that export a
 * `loader` may use it.
 *
 * Hydration happens with `hydrate` inside the route instead of `HydrationBoundary`: the store
 * header (layout) renders first and creates the shell queries as pending, and the boundary defers
 * existing queries to an effect, which never runs in the static render. The header therefore
 * stays without data in the HTML; the route content and the footer carry it.
 */
export function withPrerenderedQueries(Screen: ComponentType): ComponentType {
  function PrerenderedScreen() {
    return (
      <PrerenderedQueries>
        <Screen />
      </PrerenderedQueries>
    );
  }
  PrerenderedScreen.displayName = `withPrerenderedQueries(${Screen.displayName ?? Screen.name})`;
  return PrerenderedScreen;
}
