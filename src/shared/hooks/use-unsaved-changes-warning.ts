import { useFocusEffect } from 'expo-router';
import { useCallback, useId } from 'react';
import { Platform } from 'react-native';

import { useUnsavedChangesStore } from '@/shared/store/unsaved-changes.store';

function warnBeforeUnload(event: BeforeUnloadEvent) {
  event.preventDefault();
  // Older browsers only prompt when returnValue is set.
  event.returnValue = '';
}

/**
 * Protects unsaved edits while the screen holding them is focused: in-app navigation that goes
 * through `useUnsavedChangesStore.requestLeave` asks for confirmation, and on the web the browser
 * confirms before closing or reloading the tab. The router keeps previous screens mounted, so the
 * protection follows focus instead of mounting.
 */
export function useUnsavedChangesWarning(hasUnsavedChanges: boolean): void {
  const sourceId = useId();
  const setSourceDirty = useUnsavedChangesStore((state) => state.setSourceDirty);

  useFocusEffect(
    useCallback(() => {
      if (!hasUnsavedChanges) return undefined;
      setSourceDirty(sourceId, true);
      const canWarnBeforeUnload = Platform.OS === 'web' && typeof window !== 'undefined';
      if (canWarnBeforeUnload) window.addEventListener('beforeunload', warnBeforeUnload);
      return () => {
        setSourceDirty(sourceId, false);
        if (canWarnBeforeUnload) window.removeEventListener('beforeunload', warnBeforeUnload);
      };
    }, [hasUnsavedChanges, setSourceDirty, sourceId]),
  );
}
