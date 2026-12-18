import { router } from 'expo-router';
import { MessageCircle, Pencil, ShoppingBag } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { useDependencies } from '@/core/providers/dependencies-context';
import { CartItemRow } from '@/features/cart/components/cart-item-row';
import { CartSummary } from '@/features/cart/components/cart-summary';
import { CouponInput } from '@/features/cart/components/coupon-input';
import { useCartSummary } from '@/features/cart/hooks/use-cart';
import { StoreScreen } from '@/features/store/components/store-screen';
import { useStoreSettings, useWhatsAppChannels } from '@/features/store/hooks/use-store';
import type { WhatsAppChannel } from '@/features/store/models/store-settings.schema';
import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { IconButton } from '@/shared/components/icon-button';
import { Seo } from '@/shared/components/seo';
import { EmptyState, ErrorState, LoadingIndicator } from '@/shared/components/state-views';
import { Surface } from '@/shared/components/surface';
import { toast } from '@/shared/components/toast';
import { useBreakpoint } from '@/shared/hooks/use-breakpoint';
import { colors, spacing } from '@/shared/theme';
import { generateId } from '@/shared/utils/id';

import { IdentificationStep } from '../components/identification-step';
import { useCreateWhatsAppOrder } from '../hooks/use-checkout';
import type { WhatsAppIdentificationForm } from '../models/checkout.schema';
import type { WhatsAppOrderRequest } from '../models/whatsapp-order.schema';
import { buildWhatsAppOrderMessage, buildWhatsAppUrl } from '../utils/whatsapp-order';

const SCREEN_PATH = '/checkout/whatsapp';

type OrderDetails = Omit<WhatsAppOrderRequest, 'idempotencyKey'>;

/** Remembers the last registration so resending the same order never creates a duplicate. */
interface OrderRegistration {
  readonly signature: string;
  readonly idempotencyKey: string;
  readonly orderNumber: string | null;
}

function WhatsAppCheckoutSeo() {
  return (
    <Seo
      title="Comprar pelo WhatsApp | Pura Força"
      description="Envie seu pedido pelo WhatsApp."
      path={SCREEN_PATH}
      noIndex
    />
  );
}

/**
 * Alternative checkout: identifies the customer, then opens a WhatsApp chat with a sales number
 * carrying the order, so the team confirms shipping, discount and payment in the conversation.
 */
export function WhatsAppCheckoutScreen() {
  const { isDesktop } = useBreakpoint();
  const { capabilities } = useDependencies();
  const settings = useStoreSettings();
  const channels = useWhatsAppChannels();
  const { items, totals, couponCode, couponValidation } = useCartSummary({ channel: 'whatsapp' });
  const createWhatsAppOrder = useCreateWhatsAppOrder();
  const [customer, setCustomer] = useState<WhatsAppIdentificationForm | null>(null);
  const [isEditingCustomer, setIsEditingCustomer] = useState(true);
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  const registration = useRef<OrderRegistration | null>(null);

  if (items.length === 0) {
    return (
      <StoreScreen>
        <WhatsAppCheckoutSeo />
        <EmptyState
          icon={ShoppingBag}
          title="Seu carrinho está vazio"
          description="Adicione produtos para comprar pelo WhatsApp."
          action={<Button label="Ver produtos" onPress={() => router.push('/produtos')} />}
        />
      </StoreScreen>
    );
  }

  if (settings.isError || channels.isError) {
    return (
      <StoreScreen>
        <WhatsAppCheckoutSeo />
        <ErrorState
          error={settings.error ?? channels.error}
          onRetry={() => {
            void settings.refetch();
            void channels.refetch();
          }}
        />
      </StoreScreen>
    );
  }

  if (!settings.data || !channels.data) {
    return (
      <StoreScreen>
        <WhatsAppCheckoutSeo />
        <LoadingIndicator />
      </StoreScreen>
    );
  }

  const activeChannels = channels.data;
  if (!settings.data.whatsAppOrder.enabled || activeChannels.length === 0) {
    return (
      <StoreScreen>
        <WhatsAppCheckoutSeo />
        <EmptyState
          icon={MessageCircle}
          title="Compra pelo WhatsApp indisponível"
          description={
            capabilities.onlineCheckout
              ? 'No momento, finalize sua compra pelo site.'
              : 'No momento, não estamos recebendo pedidos. Tente novamente mais tarde.'
          }
          action={<Button label="Voltar ao carrinho" onPress={() => router.push('/carrinho')} />}
        />
      </StoreScreen>
    );
  }

  const { name: storeName, whatsAppOrder } = settings.data;
  const hasSeveralChannels = activeChannels.length > 1;
  const appliedCouponCode = couponValidation?.valid ? couponCode : null;

  /** Returns the order number, or null when registration failed and the chat opens without it. */
  const registerOrder = async (details: OrderDetails): Promise<string | null> => {
    const signature = JSON.stringify(details);
    const previous = registration.current?.signature === signature ? registration.current : null;
    if (previous?.orderNumber) return previous.orderNumber;

    // A retry of the same order keeps its key, so a request that reached the store is not doubled.
    const idempotencyKey = previous?.idempotencyKey ?? generateId('whatsapp-order');
    registration.current = { signature, idempotencyKey, orderNumber: null };
    try {
      const order = await createWhatsAppOrder.mutateAsync({ ...details, idempotencyKey });
      registration.current = { signature, idempotencyKey, orderNumber: order.number };
      setOrderNumber(order.number);
      return order.number;
    } catch (error) {
      // The sale matters more than the record: the team still receives the order in the chat.
      console.error('Failed to register the WhatsApp order.', error);
      setOrderNumber(null);
      return null;
    }
  };

  const openChat = async (
    channel: WhatsAppChannel,
    identifiedCustomer: WhatsAppIdentificationForm,
  ) => {
    const registeredNumber = await registerOrder({
      customer: identifiedCustomer,
      channelId: channel.id,
      items: items.map(({ productId, variantId, quantity }) => ({
        productId,
        variantId,
        quantity,
      })),
      couponCode: appliedCouponCode,
    });
    const message = buildWhatsAppOrderMessage({
      storeName,
      greeting: whatsAppOrder.greeting,
      paymentMethods: whatsAppOrder.paymentMethods,
      orderNumber: registeredNumber,
      customer: identifiedCustomer,
      items,
      totals,
      couponCode: appliedCouponCode,
    });
    try {
      await Linking.openURL(buildWhatsAppUrl(channel.phoneNumber, message));
    } catch (error) {
      console.error('Failed to open WhatsApp chat.', error);
      toast.error(
        'Não foi possível abrir o WhatsApp. Verifique se ele está instalado e tente novamente.',
      );
    }
  };

  const confirmIdentification = (value: WhatsAppIdentificationForm) => {
    setCustomer(value);
    setIsEditingCustomer(false);
    // With a single sales number there is nothing to choose: the chat opens right away.
    const [onlyChannel] = activeChannels;
    if (!hasSeveralChannels && onlyChannel) void openChat(onlyChannel, value);
  };

  return (
    <StoreScreen testID="whatsapp-checkout-screen">
      <WhatsAppCheckoutSeo />
      <AppText variant="heading1" role="heading" aria-level={1}>
        Comprar pelo WhatsApp
      </AppText>
      <View style={[styles.layout, isDesktop && styles.layoutDesktop]}>
        <View style={styles.main}>
          {isEditingCustomer || !customer ? (
            <Surface title="Identificação">
              <IdentificationStep
                initialValue={customer}
                loginRedirect={SCREEN_PATH}
                channel="whatsapp"
                onSubmit={confirmIdentification}
              />
            </Surface>
          ) : (
            <Surface title="Enviar pedido">
              <View style={styles.customer}>
                <View style={styles.customerText}>
                  <AppText variant="label">Identificação</AppText>
                  <AppText variant="small">
                    {[customer.name, customer.email, customer.phone].filter(Boolean).join(' · ') ||
                      'Dados não informados'}
                  </AppText>
                </View>
                <IconButton
                  icon={Pencil}
                  size={16}
                  accessibilityLabel="Alterar identificação"
                  onPress={() => setIsEditingCustomer(true)}
                  testID="whatsapp-checkout-edit-identification"
                />
              </View>
              {orderNumber ? (
                <AppText variant="small" testID="whatsapp-checkout-order-number">
                  Pedido {orderNumber} registrado. Informe este número na conversa, se precisar.
                </AppText>
              ) : null}
              <AppText variant="small" color="textSecondary">
                {hasSeveralChannels
                  ? 'Escolha com quem falar. Enviamos seu pedido pronto na conversa.'
                  : 'Abrimos a conversa com seu pedido no WhatsApp. Se ela não abriu, toque no botão abaixo.'}
              </AppText>
              {activeChannels.map((channel) => (
                <Button
                  key={channel.id}
                  label={hasSeveralChannels ? channel.label : 'Abrir conversa no WhatsApp'}
                  accessibilityLabel={`Enviar pedido pelo WhatsApp para ${channel.label}`}
                  variant="whatsapp"
                  icon={MessageCircle}
                  fullWidth
                  isLoading={createWhatsAppOrder.isPending}
                  onPress={() => void openChat(channel, customer)}
                  testID={`whatsapp-order-${channel.id}`}
                />
              ))}
            </Surface>
          )}
        </View>
        <View style={[styles.aside, isDesktop && styles.asideDesktop]}>
          <Surface title="Resumo do pedido">
            {items.map((item) => (
              <CartItemRow key={item.id} item={item} isCompact />
            ))}
            <CouponInput channel="whatsapp" />
            <CartSummary totals={totals} hasShipping={false} />
            <AppText variant="caption" color="textSecondary">
              Frete, desconto do canal e forma de pagamento são confirmados na conversa.
            </AppText>
          </Surface>
        </View>
      </View>
    </StoreScreen>
  );
}

const styles = StyleSheet.create({
  layout: { gap: spacing.xl },
  layoutDesktop: { flexDirection: 'row', alignItems: 'flex-start' },
  main: { flex: 1, minWidth: 0 },
  aside: { gap: spacing.lg },
  asideDesktop: { width: 400 },
  customer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  customerText: { flex: 1, gap: spacing.xxs },
});
