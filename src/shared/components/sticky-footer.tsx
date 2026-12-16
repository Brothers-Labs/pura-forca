import type { PropsWithChildren } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

export interface StickyFooterProps {
  readonly style?: StyleProp<ViewStyle>;
}

/**
 * Bar that stays at the bottom of the visible area while its container scrolls past, and rests
 * at the container's end. Native has no sticky positioning, so there it stays in the flow.
 */
export function StickyFooter({ style, children }: PropsWithChildren<StickyFooterProps>) {
  return <View style={style}>{children}</View>;
}
