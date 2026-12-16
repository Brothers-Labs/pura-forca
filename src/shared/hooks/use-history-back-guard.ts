import { router } from 'expo-router';
import { useEffect } from 'react';
import { BackHandler, Platform } from 'react-native';

import { useUnsavedChangesStore } from '@/shared/store/unsaved-changes.store';

type LeaveRequest = (leave: () => void) => void;

/** Position of the current history entry, when the browser exposes the Navigation API. */
function readHistoryIndex(): number | null {
  if (!('navigation' in window)) return null;
  return window.navigation.currentEntry?.index ?? null;
}

type PopStateHandler = (event: PopStateEvent) => void;

let activePopStateHandler: PopStateHandler | null = null;

function interceptPopState(event: PopStateEvent) {
  activePopStateHandler?.(event);
}

// Listeners on `window` run in registration order (capturing ones are not promoted there), so
// hiding a traversal from the router requires a listener registered before the router mounts:
// this module is loaded with the root layout, ahead of the router's own subscription.
if (Platform.OS === 'web' && typeof window !== 'undefined') {
  window.addEventListener('popstate', interceptPopState);
}

/**
 * Browser Back/Forward: the traversal is hidden from the router, the page returns to the entry
 * holding the edits, and the traversal is only performed once the user confirms.
 */
function guardBrowserHistory(requestLeave: LeaveRequest): () => void {
  const guardedIndex = readHistoryIndex();
  let isReturning = false;

  function stopGuarding() {
    if (activePopStateHandler === handlePopState) activePopStateHandler = null;
  }

  function handlePopState(event: PopStateEvent) {
    event.stopImmediatePropagation();
    if (isReturning) {
      isReturning = false;
      return;
    }
    const currentIndex = readHistoryIndex();
    // Without the Navigation API the direction is unknown; Back is by far the common case.
    const delta =
      guardedIndex !== null && currentIndex !== null && currentIndex !== guardedIndex
        ? currentIndex - guardedIndex
        : -1;
    isReturning = true;
    window.history.go(-delta);
    requestLeave(() => {
      stopGuarding();
      window.history.go(delta);
    });
  }

  activePopStateHandler = handlePopState;
  return stopGuarding;
}

/** Android hardware Back button. */
function guardHardwareBack(requestLeave: LeaveRequest): () => void {
  const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
    requestLeave(() => {
      subscription.remove();
      if (router.canGoBack()) router.back();
      else BackHandler.exitApp();
    });
    return true;
  });
  return () => subscription.remove();
}

/**
 * Extends the unsaved-changes protection to the Back button, which never goes through in-app
 * links. Mounted once, because the store already tracks only the focused screen's forms.
 */
export function useHistoryBackGuard(): void {
  const hasUnsavedChanges = useUnsavedChangesStore((state) => state.dirtySourceIds.length > 0);
  const requestLeave = useUnsavedChangesStore((state) => state.requestLeave);

  useEffect(() => {
    if (!hasUnsavedChanges) return undefined;
    if (Platform.OS === 'web') {
      return typeof window === 'undefined' ? undefined : guardBrowserHistory(requestLeave);
    }
    return Platform.OS === 'android' ? guardHardwareBack(requestLeave) : undefined;
  }, [hasUnsavedChanges, requestLeave]);
}
