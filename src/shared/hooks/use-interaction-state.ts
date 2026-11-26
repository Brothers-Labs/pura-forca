import { useMemo, useState } from 'react';

/**
 * Tracks hover and keyboard focus for Pressables. React Native's typings expose only
 * `pressed`, while web needs hover/focus feedback for accessibility.
 */
export function useInteractionState() {
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const handlers = useMemo(
    () => ({
      onHoverIn: () => setIsHovered(true),
      onHoverOut: () => setIsHovered(false),
      onFocus: () => setIsFocused(true),
      onBlur: () => setIsFocused(false),
    }),
    [],
  );

  return { isHovered, isFocused, handlers };
}
