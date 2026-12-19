import { Link, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { getErrorMessage } from '@/core/errors/app-error';
import { useDependencies } from '@/core/providers/dependencies-context';
import { useCartStore } from '@/features/cart/store/cart.store';
import { WhatsAppOrderSummary } from '@/features/checkout/components/whatsapp-order-summary';
import { useMyWhatsAppOrders } from '@/features/checkout/hooks/use-whatsapp-orders';
import { AccountShell } from '@/features/customers/components/account-shell';
import { StoreScreen } from '@/features/store/components/store-screen';
import { withBackendCapability } from '@/features/store/components/with-backend-capability';
import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { Seo } from '@/shared/components/seo';
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
  PageSkeleton,
} from '@/shared/components/state-views';
import { Surface, SummaryRow } from '@/shared/components/surface';
import { TextField } from '@/shared/components/text-field';
import { toast } from '@/shared/components/toast';
import { spacing } from '@/shared/theme';
import { formatDate } from '@/shared/utils/date';
import { formatPostalCode } from '@/shared/utils/document';
import { formatCurrency } from '@/shared/utils/money';

import { OrderStatusBadge, OrderTimeline } from '../components/order-status';
import {
  useMyOrders,
  useOrder,
  useReorder,
  useSimulatePaymentConfirmation,
  useTrackOrder,
} from '../hooks/use-orders';
import type { Order } from '../models/order.schema';

/**
 * Orders placed through WhatsApp while signed in and, where the store sells online, the online
 * checkout orders.
 */
function OrdersListPage() {
  const { capabilities } = useDependencies();
  const onlineOrders = useMyOrders();
  const whatsAppOrders = useMyWhatsAppOrders();
  const queries = capabilities.onlineCheckout ? [onlineOrders, whatsAppOrders] : [whatsAppOrders];
  const isPending = queries.some((query) => query.isPending);
  const failed = queries.find((query) => query.isError);
  const orders = capabilities.onlineCheckout ? (onlineOrders.data ?? []) : [];
  const whatsApp = whatsAppOrders.data ?? [];
  const isEmpty = !isPending && !failed && orders.length === 0 && whatsApp.length === 0;

  return (
    <AccountShell title="Meus pedidos" path="/minha-conta/pedidos">
      {isPending ? <ListSkeleton /> : null}
      {failed ? (
        <ErrorState
          error={failed.error}
          onRetry={() => queries.forEach((query) => void query.refetch())}
        />
      ) : null}
      {isEmpty ? (
        <EmptyState
          title="Você ainda não fez pedidos"
          action={<Button label="Ver produtos" onPress={() => router.push('/produtos')} />}
        />
      ) : null}
      {whatsApp.length > 0 ? (
        <View style={styles.section}>
          <AppText variant="heading3" role="heading" aria-level={2}>
            Pedidos pelo WhatsApp
          </AppText>
          <AppText variant="small" color="textSecondary">
            Valores estimados: frete e forma de pagamento são combinados na conversa.
          </AppText>
          {whatsApp.map((order) => (
            <WhatsAppOrderSummary key={order.id} order={order} />
          ))}
        </View>
      ) : null}
      {whatsApp.length > 0 && orders.length > 0 ? (
        <AppText variant="heading3" role="heading" aria-level={2}>
          Pedidos pelo site
        </AppText>
      ) : null}
      {orders.map((order) => (
        <Link key={order.id} href={`/pedidos/${order.id}`} testID={`order-${order.number}`}>
          <Surface style={styles.orderCard}>
            <View style={styles.orderHeader}>
              <AppText variant="bodyStrong">Pedido {order.number}</AppText>
              <OrderStatusBadge status={order.status} />
            </View>
            <AppText variant="small" color="textSecondary">
              {formatDate(order.createdAt)} · {order.items.length}{' '}
              {order.items.length === 1 ? 'item' : 'itens'} ·{' '}
              {formatCurrency(order.totals.totalInCents)}
            </AppText>
          </Surface>
        </Link>
      ))}
    </AccountShell>
  );
}

function OrderDetails({ order }: { order: Order }) {
  const { isMockMode } = useDependencies();
  const reorder = useReorder();
  const openDrawer = useCartStore((state) => state.openDrawer);
  const confirmPayment = useSimulatePaymentConfirmation();
  const { address, option } = order.shipping;

  return (
    <View style={styles.details}>
      <View style={styles.orderHeader}>
        <AppText variant="heading2">Pedido {order.number}</AppText>
        <OrderStatusBadge status={order.status} />
      </View>
      <Surface title="Acompanhamento">
        <OrderTimeline order={order} />
        {order.shipping.trackingCode ? (
          <AppText variant="small">Código de rastreio: {order.shipping.trackingCode}</AppText>
        ) : null}
      </Surface>
      <Surface title="Itens">
        {order.items.map((item) => (
          <SummaryRow
            key={item.id}
            label={`${item.quantity}x ${item.name}${item.variantName ? ` (${item.variantName})` : ''}`}
            value={formatCurrency(item.totalInCents)}
          />
        ))}
        <SummaryRow label="Subtotal" value={formatCurrency(order.totals.subtotalInCents)} />
        {order.coupon ? (
          <SummaryRow
            label={`Cupom ${order.coupon.code}`}
            value={`- ${formatCurrency(order.totals.discountInCents)}`}
          />
        ) : null}
        {order.totals.paymentDiscountInCents > 0 ? (
          <SummaryRow
            label="Desconto do pagamento"
            value={`- ${formatCurrency(order.totals.paymentDiscountInCents)}`}
          />
        ) : null}
        <SummaryRow
          label="Frete"
          value={
            order.totals.shippingInCents === 0
              ? 'Grátis'
              : formatCurrency(order.totals.shippingInCents)
          }
        />
        <SummaryRow label="Total" value={formatCurrency(order.totals.totalInCents)} isEmphasized />
      </Surface>
      <Surface title="Entrega">
        <AppText variant="small">
          {address.recipientName} · {address.street}, {address.number}
          {address.complement ? ` - ${address.complement}` : ''} · {address.neighborhood} ·{' '}
          {address.city}/{address.state} · CEP {formatPostalCode(address.postalCode)}
        </AppText>
        <AppText variant="small" color="textSecondary">
          {option.carrier} · {option.serviceName}
        </AppText>
      </Surface>
      <View style={styles.actions}>
        <Button
          label="Comprar novamente"
          isLoading={reorder.isPending}
          onPress={() =>
            reorder.mutate(order, {
              onSuccess: (plan) => {
                if (plan.available.length > 0) openDrawer();
                if (plan.unavailableNames.length > 0) {
                  toast.info(`Indisponíveis no momento: ${plan.unavailableNames.join(', ')}.`);
                }
              },
              onError: (error) => toast.error(getErrorMessage(error)),
            })
          }
          testID="reorder"
        />
        {isMockMode && order.status === 'awaiting_payment' ? (
          <Button
            label="Simular confirmação do pagamento (demonstração)"
            variant="secondary"
            isLoading={confirmPayment.isPending}
            onPress={() => confirmPayment.mutate(order.id)}
          />
        ) : null}
      </View>
    </View>
  );
}

function OrderDetailPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, isPending, isError, error, refetch } = useOrder(typeof id === 'string' ? id : '');
  return (
    <AccountShell title="Detalhes do pedido" path="/minha-conta/pedidos">
      {isPending ? <PageSkeleton paragraphs={2} /> : null}
      {isError ? <ErrorState error={error} onRetry={() => void refetch()} /> : null}
      {data ? <OrderDetails order={data} /> : null}
    </AccountShell>
  );
}

function TrackOrderPage() {
  const { numero } = useLocalSearchParams<{ numero?: string }>();
  const [orderNumber, setOrderNumber] = useState(typeof numero === 'string' ? numero : '');
  const [email, setEmail] = useState('');
  const track = useTrackOrder();
  const order = track.data;

  return (
    <StoreScreen>
      <Seo
        title="Rastrear pedido | Pura Força"
        description="Acompanhe o seu pedido."
        path="/pedidos/rastrear"
        noIndex
      />
      <AppText variant="heading1" role="heading" aria-level={1}>
        Rastrear pedido
      </AppText>
      <Surface>
        <View style={styles.trackForm}>
          <TextField
            label="Número do pedido"
            value={orderNumber}
            onChangeText={setOrderNumber}
            autoCapitalize="characters"
            placeholder="PF-000000"
            testID="track-number"
          />
          <TextField
            label="E-mail usado na compra"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            testID="track-email"
          />
        </View>
        {track.isError ? (
          <AppText color="danger" role="alert">
            {getErrorMessage(track.error)}
          </AppText>
        ) : null}
        <Button
          label="Rastrear"
          isLoading={track.isPending}
          onPress={() => track.mutate({ orderNumber, email })}
          testID="track-submit"
        />
      </Surface>
      {order ? (
        <Surface title={`Pedido ${order.number}`}>
          <OrderStatusBadge status={order.status} />
          <OrderTimeline order={order} />
        </Surface>
      ) : null}
    </StoreScreen>
  );
}

export const OrdersListScreen = OrdersListPage;
export const OrderDetailScreen = withBackendCapability('onlineCheckout', OrderDetailPage);
export const TrackOrderScreen = withBackendCapability('onlineCheckout', TrackOrderPage);

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  orderCard: { gap: spacing.xs },
  orderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  details: { gap: spacing.lg },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  trackForm: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
});
