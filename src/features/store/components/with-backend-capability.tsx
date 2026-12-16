import { Redirect, router, usePathname, type Href } from 'expo-router';
import { Hourglass } from 'lucide-react-native';
import type { ComponentType } from 'react';

import type { BackendFeature } from '@/core/config/backend-capabilities';
import { useDependencies } from '@/core/providers/dependencies-context';
import { Button } from '@/shared/components/button';
import { Seo } from '@/shared/components/seo';
import { EmptyState } from '@/shared/components/state-views';

import { StoreScreen } from './store-screen';

interface BackendCapabilityOptions {
  /** Page that serves the same purpose without the feature, opened instead. */
  readonly fallbackHref?: Href;
}

function FeatureUnavailableScreen() {
  const pathname = usePathname();
  return (
    <StoreScreen testID="feature-unavailable">
      <Seo
        title="Página indisponível | Pura Força"
        description="Este recurso ainda não está disponível na loja."
        path={pathname}
        noIndex
      />
      <EmptyState
        icon={Hourglass}
        title="Página indisponível"
        description="Este recurso ainda não está disponível na loja."
        action={<Button label="Ir para a loja" onPress={() => router.push('/')} />}
      />
    </StoreScreen>
  );
}

/**
 * Renders a route screen only when the data source serves its feature. Otherwise the screen is
 * not even mounted, so it never requests an API that does not exist: the visitor is sent to the
 * fallback page or told that the page is unavailable.
 */
export function withBackendCapability(
  feature: BackendFeature,
  Screen: ComponentType,
  { fallbackHref }: BackendCapabilityOptions = {},
): ComponentType {
  function BackendCapabilityScreen() {
    const { capabilities } = useDependencies();
    if (capabilities[feature]) return <Screen />;
    return fallbackHref ? <Redirect href={fallbackHref} /> : <FeatureUnavailableScreen />;
  }
  BackendCapabilityScreen.displayName = `withBackendCapability(${Screen.displayName ?? Screen.name})`;
  return BackendCapabilityScreen;
}
