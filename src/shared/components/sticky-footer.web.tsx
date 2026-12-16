import type { CSSProperties, PropsWithChildren } from 'react';
import { View } from 'react-native';

import type { StickyFooterProps } from './sticky-footer';

/**
 * React Native's style typing has no `position: sticky`; a plain element carries it. It sticks
 * to the nearest scrolling container (the page or a dialog body) and never leaves its parent,
 * so the bar rests at the end of the form once the form ends.
 */
const stickyStyle: CSSProperties = { position: 'sticky', bottom: 0, zIndex: 1 };

export function StickyFooter({ style, children }: PropsWithChildren<StickyFooterProps>) {
  return (
    <div style={stickyStyle}>
      <View style={style}>{children}</View>
    </div>
  );
}
