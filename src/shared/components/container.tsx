import type { PropsWithChildren } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useBreakpoint } from '@/shared/hooks/use-breakpoint';
import { layout, spacing } from '@/shared/theme';

export function Container({
  children,
  style,
}: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  const { isMobile } = useBreakpoint();
  return (
    <View
      style={[styles.container, { paddingHorizontal: isMobile ? spacing.md : spacing.xl }, style]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%', maxWidth: layout.containerMaxWidth, alignSelf: 'center' },
});
