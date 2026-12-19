import { StyleSheet, View } from 'react-native';

import { Skeleton, SkeletonGroup, TextSkeleton } from '@/shared/components/state-views';
import { spacing } from '@/shared/theme';

/** Shape of the cart rows (photo, name and price) while the cart is priced. */
export function CartItemsSkeleton({ rows = 2 }: { rows?: number }) {
  return (
    <SkeletonGroup label="Carregando carrinho…">
      {Array.from({ length: rows }, (_, index) => (
        <View key={index} style={styles.row}>
          <Skeleton width={88} height={88} />
          <View style={styles.details}>
            <TextSkeleton lines={2} />
            <Skeleton height={36} width={120} />
          </View>
        </View>
      ))}
    </SkeletonGroup>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md },
  details: { flex: 1, gap: spacing.md },
});
