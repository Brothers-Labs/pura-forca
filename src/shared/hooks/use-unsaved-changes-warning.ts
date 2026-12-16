import { useEffect } from 'react';
import { Platform } from 'react-native';

/**
 * Asks the browser to confirm before closing or reloading the tab while a form has unsaved
 * changes. Native apps have no equivalent event; in-app cancel buttons confirm on their own.
 */
export function useUnsavedChangesWarning(hasUnsavedChanges: boolean): void {
  useEffect(() => {
    if (!hasUnsavedChanges || Platform.OS !== 'web' || typeof window === 'undefined') return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      // Older browsers only prompt when returnValue is set.
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [hasUnsavedChanges]);
}
