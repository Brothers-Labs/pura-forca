import { StyleSheet, View } from 'react-native';

import { AppText } from '@/shared/components/app-text';
import { Container } from '@/shared/components/container';
import { useBreakpoint } from '@/shared/hooks/use-breakpoint';
import { colors, spacing } from '@/shared/theme';

import { useStoreSettings } from '../hooks/use-store';
import { commerceIcons } from './store-icons';

export function TopBar() {
  const { data: settings } = useStoreSettings();
  const { isDesktop } = useBreakpoint();
  const messages = settings?.topBarMessages ?? [];
  const visibleMessages = isDesktop ? messages : messages.slice(0, 1);
  if (visibleMessages.length === 0) return null;

  return (
    <View style={styles.bar}>
      <Container style={[styles.row, !isDesktop && styles.centered]}>
        {visibleMessages.map((message) => {
          const Icon = commerceIcons[message.icon];
          return (
            <View key={message.id} style={styles.message}>
              <Icon size={16} color={colors.textInverseMuted} strokeWidth={1.6} />
              <AppText variant="caption" color="textInverse">
                {message.text}
              </AppText>
            </View>
          );
        })}
      </Container>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.brandBackground,
    minHeight: 32,
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.darkBorder,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  centered: { justifyContent: 'center' },
  message: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
