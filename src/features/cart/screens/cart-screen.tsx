import { router } from 'expo-router';
import { ShoppingBag } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { useDependencies } from '@/core/providers/dependencies-context';
import { ShippingCalculator } from '@/features/shipping/components/shipping-calculator';
import { StoreScreen } from '@/features/store/components/store-screen';
import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { Breadcrumb } from '@/shared/components/navigation-elements';
import { Seo } from '@/shared/components/seo';
import { EmptyState, ErrorState } from '@/shared/components/state-views';
import { Surface } from '@/shared/components/surface';
import { useBreakpoint } from '@/shared/hooks/use-breakpoint';
import { spacing } from '@/shared/theme';

import { CartItemRow } from '../components/cart-item-row';
import { CartItemsSkeleton } from '../components/cart-items-skeleton';
import { CartSummary } from '../components/cart-summary';
import { CouponInput } from '../components/coupon-input';
import { WhatsAppOrderButton } from '../components/whatsapp-order-button';
import { CART_SALES_CHANNEL, useCartSummary } from '../hooks/use-cart';
import { useCartStore } from '../store/cart.store';

export function CartScreen() {
  const { isDesktop } = useBreakpoint();
  const { capabilities } = useDependencies();
  const { items, totals, shipping, isLoadingQuote, quoteError, retryQuote } = useCartSummary({
    channel: CART_SALES_CHANNEL,
  });
  const clearCart = useCartStore((state) => state.clear);
  const selectShipping = useCartStore((state) => state.selectShipping);

  return (
    <StoreScreen testID="cart-screen">
      <Seo
        title="Carrinho | Pura Força"
        description="Seu carrinho de compras."
        path="/carrinho"
        noIndex
      />
      <Breadcrumb items={[{ label: 'Início', href: '/' }, { label: 'Carrinho' }]} />
      <AppText variant="heading1" role="heading" aria-level={1}>
        Carrinho
      </AppText>
      {isLoadingQuote ? (
        <CartItemsSkeleton />
      ) : quoteError ? (
        <View style={{ gap: spacing.md }}>
          <ErrorState error={quoteError} onRetry={retryQuote} />
          <Button label="Limpar carrinho" variant="secondary" onPress={clearCart} />
        </View>
      ) : items.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="Seu carrinho está vazio"
          description="Explore o catálogo e adicione produtos ao carrinho."
          action={<Button label="Ver produtos" onPress={() => router.push('/produtos')} />}
        />
      ) : (
        <View style={[styles.layout, isDesktop && styles.layoutDesktop]}>
          <View style={styles.main}>
            <Surface>
              {items.map((item) => (
                <CartItemRow key={item.id} item={item} />
              ))}
            </Surface>
            {capabilities.shippingQuotes ? (
              <Surface title="Entrega">
                <ShippingCalculator
                  items={items.map((item) => ({
                    productId: item.productId,
                    variantId: item.variantId,
                    quantity: item.quantity,
                  }))}
                  initialPostalCode={shipping?.postalCode ?? ''}
                  selectedOptionId={shipping?.option.id ?? null}
                  onSelect={(postalCode, option) => selectShipping({ postalCode, option })}
                />
              </Surface>
            ) : null}
          </View>
          <View style={[styles.aside, isDesktop && styles.asideDesktop]}>
            <Surface title="Resumo">
              <CouponInput channel={CART_SALES_CHANNEL} />
              <CartSummary totals={totals} hasShipping={shipping !== null} />
              {/*
                The store sells only through WhatsApp for now. Restore this block when the online
                checkout returns:
                {capabilities.onlineCheckout ? (
                  <Button
                    label="Finalizar compra"
                    fullWidth
                    onPress={() => router.push('/checkout')}
                    testID="cart-checkout"
                  />
                ) : null}
              */}
              <WhatsAppOrderButton />
              <Button
                label="Continuar comprando"
                variant="ghost"
                fullWidth
                onPress={() => router.push('/produtos')}
              />
            </Surface>
          </View>
        </View>
      )}
    </StoreScreen>
  );
}

const styles = StyleSheet.create({
  layout: { gap: spacing.xl },
  layoutDesktop: { flexDirection: 'row', alignItems: 'flex-start' },
  main: { flex: 1, gap: spacing.lg, minWidth: 0 },
  aside: { gap: spacing.lg },
  asideDesktop: { width: 380 },
});
