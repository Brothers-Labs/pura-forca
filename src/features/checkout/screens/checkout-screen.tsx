import { router } from 'expo-router';
import { Pencil, ShoppingBag } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { getErrorMessage } from '@/core/errors/app-error';
import { useDependencies } from '@/core/providers/dependencies-context';
import { useSession } from '@/features/auth/hooks/use-auth';
import { CartItemRow } from '@/features/cart/components/cart-item-row';
import { CartSummary } from '@/features/cart/components/cart-summary';
import { CouponInput } from '@/features/cart/components/coupon-input';
import { useCartSummary } from '@/features/cart/hooks/use-cart';
import { useCartStore } from '@/features/cart/store/cart.store';
import type { Order } from '@/features/orders/models/order.schema';
import { useReferralStore } from '@/features/partners/store/referral.store';
import type { PaymentMethod } from '@/features/payments/models/payment.schema';
import {
  formatDeliveryEstimate,
  formatShippingPrice,
} from '@/features/shipping/components/shipping-options-list';
import { StoreScreen } from '@/features/store/components/store-screen';
import { withBackendCapability } from '@/features/store/components/with-backend-capability';
import { useStoreSettings } from '@/features/store/hooks/use-store';
import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { IconButton } from '@/shared/components/icon-button';
import { Seo } from '@/shared/components/seo';
import { EmptyState } from '@/shared/components/state-views';
import { Surface } from '@/shared/components/surface';
import { useBreakpoint } from '@/shared/hooks/use-breakpoint';
import { colors, radius, spacing } from '@/shared/theme';
import { generateId } from '@/shared/utils/id';

import { AddressStep } from '../components/address-step';
import { CheckoutStepsIndicator, checkoutStepLabels } from '../components/checkout-steps-indicator';
import { IdentificationStep } from '../components/identification-step';
import { OrderConfirmation } from '../components/order-confirmation';
import { PaymentStep } from '../components/payment-step';
import { ShippingStep } from '../components/shipping-step';
import { useConfirmCheckout } from '../hooks/use-checkout';
import type {
  CheckoutStep,
  IdentificationForm,
  ShippingAddressForm,
} from '../models/checkout.schema';
import type { PaymentForm } from '../models/payment-form.schema';

const paymentLabels: Readonly<Record<PaymentForm['method'], string>> = {
  pix: 'Pix',
  boleto: 'Boleto bancário',
  credit_card: 'Cartão de crédito',
  debit_card: 'Cartão de débito',
};

function ReviewBlock({
  title,
  onEdit,
  children,
}: {
  title: string;
  onEdit: () => void;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.reviewBlock}>
      <View style={styles.reviewHeader}>
        <AppText variant="label">{title}</AppText>
        <IconButton
          icon={Pencil}
          size={16}
          accessibilityLabel={`Alterar ${title.toLowerCase()}`}
          onPress={onEdit}
        />
      </View>
      {children}
    </View>
  );
}

function OnlineCheckoutScreen() {
  const { isDesktop } = useBreakpoint();
  const { isMockMode, cardTokenizer } = useDependencies();
  const { user } = useSession();
  const { data: settings } = useStoreSettings();
  const confirmCheckout = useConfirmCheckout();
  const selectShipping = useCartStore((state) => state.selectShipping);
  const getActiveReferral = useReferralStore((state) => state.getActiveReferral);

  const [step, setStep] = useState<CheckoutStep>('identification');
  const [identification, setIdentification] = useState<IdentificationForm | null>(null);
  const [address, setAddress] = useState<ShippingAddressForm | null>(null);
  const [payment, setPayment] = useState<PaymentForm | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState(() => generateId('checkout'));
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const { items, totals, shipping, couponCode, couponValidation } = useCartSummary({
    paymentDiscountPercentage: paymentMethod?.discountPercentage ?? 0,
  });

  if (confirmedOrder) {
    return (
      <StoreScreen testID="checkout-confirmation">
        <Seo
          title="Pedido realizado | Pura Força"
          description="Confirmação do pedido."
          path="/checkout"
          noIndex
        />
        <OrderConfirmation order={confirmedOrder} />
      </StoreScreen>
    );
  }

  if (items.length === 0) {
    return (
      <StoreScreen>
        <Seo
          title="Checkout | Pura Força"
          description="Finalização da compra."
          path="/checkout"
          noIndex
        />
        <EmptyState
          icon={ShoppingBag}
          title="Seu carrinho está vazio"
          description="Adicione produtos para finalizar a compra."
          action={<Button label="Ver produtos" onPress={() => router.push('/produtos')} />}
        />
      </StoreScreen>
    );
  }

  const confirm = async () => {
    if (!identification || !address || !shipping || !payment || confirmCheckout.isPending) return;
    try {
      const card = 'card' in payment ? await cardTokenizer.tokenize(payment.card) : null;
      const order = await confirmCheckout.mutateAsync({
        customer: identification,
        customerId: user?.id ?? null,
        shippingAddress: address,
        shippingOptionId: shipping.option.id,
        items: items.map((item) => ({
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
        })),
        couponCode: couponValidation?.valid ? couponCode : null,
        payment: {
          method: payment.method,
          installments: payment.method === 'credit_card' ? payment.installments : 1,
          card,
        },
        partnerReferral: getActiveReferral(),
        idempotencyKey,
      });
      // Raw card data is dropped from memory as soon as the order exists.
      setPayment(null);
      setConfirmedOrder(order);
    } catch {
      // A failed attempt (e.g. declined card) must be retried as a new operation.
      setIdempotencyKey(generateId('checkout'));
    }
  };

  const stepContent = {
    identification: (
      <IdentificationStep
        initialValue={identification}
        onSubmit={(value) => {
          setIdentification(value);
          setStep('address');
        }}
      />
    ),
    address: (
      <AddressStep
        initialValue={address}
        recipientName={identification?.name ?? ''}
        onSubmit={(value) => {
          setAddress(value);
          setStep('shipping');
        }}
      />
    ),
    shipping: address ? (
      <ShippingStep
        postalCode={address.postalCode}
        items={items}
        selectedOptionId={shipping?.postalCode === address.postalCode ? shipping.option.id : null}
        onSelect={(option) => selectShipping({ postalCode: address.postalCode, option })}
        onContinue={() => setStep('payment')}
      />
    ) : null,
    payment: (
      <PaymentStep
        totalInCents={totals.totalInCents}
        maxInstallments={settings?.installments.maxInstallments ?? 1}
        minInstallmentInCents={settings?.installments.minInstallmentInCents ?? 0}
        isDemoMode={isMockMode}
        onMethodChange={setPaymentMethod}
        onSubmit={(value) => {
          setPayment(value);
          setStep('review');
        }}
      />
    ),
    review:
      identification && address && shipping && payment ? (
        <View style={styles.review}>
          <ReviewBlock title="Identificação" onEdit={() => setStep('identification')}>
            <AppText variant="small">
              {identification.name} · {identification.email}
            </AppText>
          </ReviewBlock>
          <ReviewBlock title="Endereço" onEdit={() => setStep('address')}>
            <AppText variant="small">
              {address.street}, {address.number}
              {address.complement ? ` - ${address.complement}` : ''} · {address.neighborhood} ·{' '}
              {address.city}/{address.state}
            </AppText>
          </ReviewBlock>
          <ReviewBlock title="Frete" onEdit={() => setStep('shipping')}>
            <AppText variant="small">
              {shipping.option.serviceName} · {formatShippingPrice(shipping.option)} ·{' '}
              {formatDeliveryEstimate(shipping.option)}
            </AppText>
          </ReviewBlock>
          <ReviewBlock title="Pagamento" onEdit={() => setStep('payment')}>
            <AppText variant="small">
              {paymentLabels[payment.method]}
              {payment.method === 'credit_card' ? ` em ${payment.installments}x` : ''}
            </AppText>
          </ReviewBlock>
          {confirmCheckout.isError ? (
            <View style={styles.error} role="alert">
              <AppText color="danger" testID="checkout-error">
                {getErrorMessage(confirmCheckout.error)}
              </AppText>
            </View>
          ) : null}
          <Button
            label={confirmCheckout.isPending ? 'Processando…' : 'Confirmar pedido'}
            isLoading={confirmCheckout.isPending}
            disabled={confirmCheckout.isPending}
            fullWidth
            onPress={() => void confirm()}
            testID="checkout-confirm"
          />
          <AppText variant="caption" color="textSecondary" align="center">
            Preços, estoque, cupom e frete são revalidados na confirmação.
          </AppText>
        </View>
      ) : null,
  } satisfies Record<CheckoutStep, React.ReactNode>;

  return (
    <StoreScreen testID="checkout-screen">
      <Seo
        title="Checkout | Pura Força"
        description="Finalização da compra."
        path="/checkout"
        noIndex
      />
      <AppText variant="heading1" role="heading" aria-level={1}>
        Finalizar compra
      </AppText>
      {isMockMode ? (
        <View style={styles.demoNotice}>
          <AppText variant="small">
            Ambiente demonstrativo: nenhum pagamento real será processado.
          </AppText>
        </View>
      ) : null}
      <CheckoutStepsIndicator current={step} />
      <View style={[styles.layout, isDesktop && styles.layoutDesktop]}>
        <View style={styles.main}>
          <Surface title={checkoutStepLabels[step]}>{stepContent[step]}</Surface>
        </View>
        <View style={[styles.aside, isDesktop && styles.asideDesktop]}>
          <Surface title="Resumo do pedido">
            {items.map((item) => (
              <CartItemRow key={item.id} item={item} isCompact />
            ))}
            <CouponInput />
            <CartSummary
              totals={totals}
              hasShipping={shipping !== null}
              paymentDiscountLabel={paymentMethod ? `Desconto ${paymentMethod.label}` : undefined}
            />
          </Surface>
        </View>
      </View>
    </StoreScreen>
  );
}

/** Without an online checkout, purchases go through WhatsApp. */
export const CheckoutScreen = withBackendCapability('onlineCheckout', OnlineCheckoutScreen, {
  fallbackHref: '/checkout/whatsapp',
});

const styles = StyleSheet.create({
  layout: { gap: spacing.xl },
  layoutDesktop: { flexDirection: 'row', alignItems: 'flex-start' },
  main: { flex: 1, minWidth: 0 },
  aside: { gap: spacing.lg },
  asideDesktop: { width: 400 },
  review: { gap: spacing.lg },
  reviewBlock: {
    gap: spacing.xxs,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  reviewHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  error: { padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.dangerSurface },
  demoNotice: {
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.warningSurface,
  },
});
