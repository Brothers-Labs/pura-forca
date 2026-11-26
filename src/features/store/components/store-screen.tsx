import type { PropsWithChildren } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Container } from '@/shared/components/container';
import { colors, spacing } from '@/shared/theme';

import { StoreFooter } from './store-footer';

interface StoreScreenProps {
  /** Full-bleed screens (e.g. Home) manage their own containers. */
  readonly isFullBleed?: boolean;
  readonly testID?: string;
}

/** Scrollable page body shared by every storefront screen, ending with the footer. */
export function StoreScreen({
  children,
  isFullBleed = false,
  testID,
}: PropsWithChildren<StoreScreenProps>) {
  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      testID={testID}
    >
      <View role="main" style={styles.main}>
        {isFullBleed ? children : <Container style={styles.container}>{children}</Container>}
      </View>
      <StoreFooter />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.backgroundSecondary },
  content: { flexGrow: 1 },
  main: { flexGrow: 1 },
  container: { paddingTop: spacing.xl, gap: spacing.xl },
});
