import type { PropsWithChildren, ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

interface DeferredContentProps {
  /** False while the content still depends on something only the browser knows. */
  readonly isReady: boolean;
  /** Placeholder shown meanwhile; it must lay out correctly without measurements. */
  readonly fallback: ReactNode;
  readonly style?: StyleProp<ViewStyle>;
}

/**
 * Shows `fallback` until `isReady`, keeping `children` in the markup but hidden. The static HTML is
 * rendered without a viewport, so layouts that depend on the window or on a measured width come
 * out broken until hydration. Hiding them instead of omitting them keeps the prerendered content
 * available to crawlers while visitors see a skeleton.
 */
export function DeferredContent({
  isReady,
  fallback,
  style,
  children,
}: PropsWithChildren<DeferredContentProps>) {
  return (
    <>
      {isReady ? null : fallback}
      <View style={[style, !isReady && styles.hidden]}>{children}</View>
    </>
  );
}

const styles = StyleSheet.create({
  hidden: { display: 'none' },
});
