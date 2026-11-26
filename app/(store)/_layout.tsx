import { Stack } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { CartDrawer } from '@/features/cart/components/cart-drawer';
import { useReferralCapture } from '@/features/partners/hooks/use-referral-capture';
import { StoreHeader } from '@/features/store/components/store-header';
import { ToastHost } from '@/shared/components/toast';
import { colors } from '@/shared/theme';

export default function StoreLayout() {
  useReferralCapture();
  return (
    <View style={styles.root}>
      <StoreHeader />
      <Stack
        screenOptions={{ headerShown: false, contentStyle: styles.content, animation: 'none' }}
      />
      <CartDrawer />
      <ToastHost />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.backgroundSecondary },
  content: { backgroundColor: colors.backgroundSecondary },
});
