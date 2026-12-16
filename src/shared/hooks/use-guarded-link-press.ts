import { router, type Href } from 'expo-router';
import { useCallback } from 'react';

import { useUnsavedChangesStore } from '@/shared/store/unsaved-changes.store';

interface PreventableEvent {
  preventDefault(): void;
}

/**
 * `onPress` for an expo-router `Link` that would leave a screen holding unsaved edits: the link
 * is held back and the navigation only happens once the user confirms discarding them.
 */
export function useGuardedLinkPress(href: Href): (event: PreventableEvent) => void {
  const hasUnsavedChanges = useUnsavedChangesStore((state) => state.dirtySourceIds.length > 0);
  const requestLeave = useUnsavedChangesStore((state) => state.requestLeave);
  return useCallback(
    (event: PreventableEvent) => {
      if (!hasUnsavedChanges) return;
      // Prevented events are not followed by the Link; navigation resumes once confirmed.
      event.preventDefault();
      requestLeave(() => router.push(href));
    },
    [hasUnsavedChanges, requestLeave, href],
  );
}
