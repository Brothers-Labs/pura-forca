import { ScrollView, StyleSheet, View } from 'react-native';

import { commerceIcons } from '@/features/store/components/store-icons';
import { AppText } from '@/shared/components/app-text';
import { Container } from '@/shared/components/container';
import { useBreakpoint } from '@/shared/hooks/use-breakpoint';
import { colors, spacing } from '@/shared/theme';

import type { Benefit } from '../models/home.schema';

function BenefitItem({ benefit }: { benefit: Benefit }) {
  const Icon = commerceIcons[benefit.icon];
  return (
    <View style={styles.item}>
      <Icon size={30} color={colors.textPrimary} strokeWidth={1.3} />
      <View>
        <AppText variant="label">{benefit.title}</AppText>
        <AppText variant="caption" color="textSecondary">
          {benefit.description}
        </AppText>
      </View>
    </View>
  );
}

export function BenefitsBar({ benefits }: { benefits: readonly Benefit[] }) {
  const { isDesktop } = useBreakpoint();
  const items = benefits.map((benefit) => <BenefitItem key={benefit.id} benefit={benefit} />);
  return (
    <View style={styles.bar} role="region" aria-label="Vantagens">
      <Container>
        {isDesktop ? (
          <View style={styles.row}>{items}</View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.scroll}
          >
            {items}
          </ScrollView>
        )}
      </Container>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.md,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  scroll: { gap: spacing.xl },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
