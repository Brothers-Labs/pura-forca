import { useCallback, useEffect, useRef, useState } from 'react';

const URL_UPDATE_DELAY_IN_MS = 300;

export interface UrlSearchInput {
  readonly text: string;
  readonly changeText: (text: string) => void;
  /**
   * Cancels the delayed URL write and returns the field's text, for another URL update (page,
   * filter, sort) to carry it. Otherwise the late write would undo that update.
   */
  readonly takeText: () => string;
}

/**
 * Search field backed by the URL. Router updates are asynchronous, so a field bound straight to
 * the URL drops keystrokes typed before the previous update lands. The field keeps its own text
 * and the URL follows once typing pauses; URL changes made elsewhere (links, back button) still
 * reach the field.
 */
export function useUrlSearchInput(
  urlSearch: string,
  commit: (search: string) => void,
): UrlSearchInput {
  const [text, setText] = useState(urlSearch);
  const textRef = useRef(urlSearch);
  // Text typed but not yet in the URL; null when the field and the URL agree.
  const pendingTextRef = useRef<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const urlSearchRef = useRef(urlSearch);
  const commitRef = useRef(commit);

  useEffect(() => {
    commitRef.current = commit;
  });

  useEffect(() => {
    urlSearchRef.current = urlSearch;
    if (pendingTextRef.current === null) {
      textRef.current = urlSearch;
      setText(urlSearch);
    } else if (pendingTextRef.current === urlSearch) {
      pendingTextRef.current = null;
    }
  }, [urlSearch]);

  const cancelDelayedWrite = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
  }, []);

  useEffect(() => cancelDelayedWrite, [cancelDelayedWrite]);

  const changeText = useCallback(
    (nextText: string) => {
      textRef.current = nextText;
      setText(nextText);
      pendingTextRef.current = nextText;
      cancelDelayedWrite();
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        // Typed back to what the URL already holds: nothing to write, nothing to wait for.
        if (nextText === urlSearchRef.current) pendingTextRef.current = null;
        else commitRef.current(nextText);
      }, URL_UPDATE_DELAY_IN_MS);
    },
    [cancelDelayedWrite],
  );

  const takeText = useCallback(() => {
    cancelDelayedWrite();
    if (textRef.current === urlSearchRef.current) pendingTextRef.current = null;
    return textRef.current;
  }, [cancelDelayedWrite]);

  return { text, changeText, takeText };
}
