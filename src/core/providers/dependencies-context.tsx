import { createContext, useContext, type PropsWithChildren } from 'react';

import type { Dependencies } from './dependencies';

const DependenciesContext = createContext<Dependencies | null>(null);

export function DependenciesProvider({
  dependencies,
  children,
}: PropsWithChildren<{ dependencies: Dependencies }>) {
  return (
    <DependenciesContext.Provider value={dependencies}>{children}</DependenciesContext.Provider>
  );
}

export function useDependencies(): Dependencies {
  const dependencies = useContext(DependenciesContext);
  if (!dependencies) {
    throw new Error('useDependencies must be used inside <DependenciesProvider>.');
  }
  return dependencies;
}
