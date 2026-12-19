import { router, type Href } from 'expo-router';
import { ShoppingBag } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/shared/components/button';
import { ModalDialog } from '@/shared/components/modal-dialog';
import { EmptyState, ErrorState } from '@/shared/components/state-views';
import { spacing } from '@/shared/theme';

import { CART_SALES_CHANNEL, useCartSummary } from '../hooks/use-cart';
import { useCartStore } from '../store/cart.store';
import { CartItemRow } from './cart-item-row';
import { CartItemsSkeleton } from './cart-items-skeleton';
import { CartSummary } from './cart-summary';
import { WhatsAppOrderButton } from './whatsapp-order-button';

/** Quick view opened after adding a product; full management lives on /carrinho. */
export function CartDrawer() {
  const isOpen = useCartStore((state) => state.isDrawerOpen);
  const closeDrawer = useCartStore((state) => state.closeDrawer);
  const { items, totals, shipping, isLoadingQuote, quoteError, retryQuote } = useCartSummary({
    channel: CART_SALES_CHANNEL,
  });
  const clearCart = useCartStore((state) => state.clear);

  const navigate = (path: Href) => {
    closeDrawer();
    router.push(path);
  };

  return (
    <ModalDialog
      isVisible={isOpen}
      title="Seu carrinho"
      onClose={closeDrawer}
      placement="right"
      footer={
        items.length > 0 ? (
          <View style={styles.footer}>
            <CartSummary totals={totals} hasShipping={shipping !== null} />
            {/*
              The store sells only through WhatsApp for now. When the online checkout returns,
              restore this choice (and the useDependencies import and `capabilities` above):
              {capabilities.onlineCheckout ? (
                <Button
                  label="Finalizar compra"
                  fullWidth
                  onPress={() => navigate('/checkout')}
                  testID="drawer-checkout"
                />
              ) : ( ...the WhatsApp button below... )}
            */}
            <WhatsAppOrderButton onNavigate={closeDrawer} testID="drawer-whatsapp-checkout" />
            <Button
              label="Ver carrinho"
              variant="secondary"
              fullWidth
              onPress={() => navigate('/carrinho')}
              testID="drawer-view-cart"
            />
            <Button label="Continuar comprando" variant="ghost" fullWidth onPress={closeDrawer} />
          </View>
        ) : null
      }
    >
      {isLoadingQuote ? (
        <CartItemsSkeleton />
      ) : quoteError ? (
        <View style={styles.footer}>
          <ErrorState error={quoteError} onRetry={retryQuote} />
          <Button label="Limpar carrinho" variant="secondary" onPress={clearCart} />
        </View>
      ) : items.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="Seu carrinho está vazio"
          action={<Button label="Continuar comprando" variant="secondary" onPress={closeDrawer} />}
        />
      ) : (
        items.map((item) => <CartItemRow key={item.id} item={item} isCompact />)
      )}
    </ModalDialog>
  );
}

const styles = StyleSheet.create({
  footer: { gap: spacing.sm },
});
