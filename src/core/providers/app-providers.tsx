import { QueryClientProvider } from '@tanstack/react-query';
import { useState, type PropsWithChildren } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { createQueryClient } from '@/core/api/query-client';
import { env } from '@/core/config/env';
import { keyValueStorage } from '@/core/storage/key-value-storage';

import { createDependencies } from './dependencies';
import { DependenciesProvider } from './dependencies-context';

export function AppProviders({ children }: PropsWithChildren) {
  const [queryClient] = useState(createQueryClient);
  const [dependencies] = useState(() => createDependencies(env, keyValueStorage));

  return (
    <SafeAreaProvider>
      <DependenciesProvider dependencies={dependencies}>
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      </DependenciesProvider>
    </SafeAreaProvider>
  );
}
