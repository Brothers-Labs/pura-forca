import type { PropsWithChildren } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useBreakpoint } from '@/shared/hooks/use-breakpoint';
import { layout, spacing } from '@/shared/theme';

interface ContainerProps {
  readonly style?: StyleProp<ViewStyle>;
  /** Spans the whole viewport instead of the centered column; for dense pages such as the admin. */
  readonly isFluid?: boolean;
}

export function Container({ children, style, isFluid = false }: PropsWithChildren<ContainerProps>) {
  const { isMobile } = useBreakpoint();
  const desktopGutter = isFluid ? spacing.lg : spacing.xl;
  return (
    <View
      style={[
        styles.container,
        !isFluid && styles.centered,
        { paddingHorizontal: isMobile ? spacing.md : desktopGutter },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%' },
  centered: { maxWidth: layout.containerMaxWidth, alignSelf: 'center' },
});
