import { useSyncExternalStore } from 'react';
import { Dimensions } from 'react-native';

import { resolveBreakpoint, type Breakpoint } from '@/shared/theme';

export interface ResponsiveInfo {
  readonly width: number;
  readonly breakpoint: Breakpoint;
  readonly isMobile: boolean;
  readonly isTablet: boolean;
  readonly isDesktop: boolean;
}

function subscribe(onChange: () => void) {
  const subscription = Dimensions.addEventListener('change', onChange);
  return () => subscription.remove();
}

const getWindowWidth = () => Dimensions.get('window').width;

/**
 * Static HTML is rendered without a viewport (width 0). Returning the same value while
 * hydrating avoids hydration mismatches; React re-renders with the real width right after.
 */
const getServerWidth = () => 0;

export function useBreakpoint(): ResponsiveInfo {
  const width = useSyncExternalStore(subscribe, getWindowWidth, getServerWidth);
  const breakpoint = resolveBreakpoint(width);
  return {
    width,
    breakpoint,
    isMobile: breakpoint === 'mobile',
    isTablet: breakpoint === 'tablet',
    isDesktop: breakpoint === 'desktop',
  };
}

/** Picks a value per breakpoint, falling back to the closest smaller definition. */
export function useResponsiveValue<TValue>(values: {
  readonly mobile: TValue;
  readonly tablet?: TValue;
  readonly desktop?: TValue;
}): TValue {
  const { breakpoint } = useBreakpoint();
  if (breakpoint === 'desktop') return values.desktop ?? values.tablet ?? values.mobile;
  if (breakpoint === 'tablet') return values.tablet ?? values.mobile;
  return values.mobile;
}
