import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { useDependencies } from '@/core/providers/dependencies-context';
import { getErrorMessage } from '@/core/errors/app-error';
import {
  type WhatsAppOrder,
  type WhatsAppOrderStatus,
} from '@/features/checkout/models/whatsapp-order.schema';
import { buildWhatsAppUrl } from '@/features/checkout/utils/whatsapp-order';
import {
  getNextWhatsAppOrderStatuses,
  isWhatsAppOrderOpen,
  WHATSAPP_ORDER_EXPIRATION_IN_DAYS,
} from '@/features/checkout/utils/whatsapp-order-lifecycle';
import type { UserRole } from '@/features/customers/models/customer.schema';
import type { CustomerDirectoryEntry } from '@/features/customers/utils/customer-directory';
import type { HomeSection } from '@/features/home/models/home.schema';
import { OrderStatusBadge, orderStatusLabels } from '@/features/orders/components/order-status';
import { orderStatusSchema, type Order, type OrderStatus } from '@/features/orders/models/order.schema';
import { commissionStatusLabels, commissionStatusTones } from '@/features/partners/components/partner-labels';
import { commissionStatusSchema, type PartnerCommission } from '@/features/partners/models/partner.schema';
import { storeSettingsSchema } from '@/features/store/models/store-settings.schema';
import { ActionMenu } from '@/shared/components/action-menu';
import { AppText } from '@/shared/components/app-text';
import { Badge, type BadgeTone } from '@/shared/components/badge';
import { Button } from '@/shared/components/button';
import { ConfirmDialog } from '@/shared/components/modal-dialog';
import { Chip } from '@/shared/components/selection-controls';
import {
  ErrorState,
  FormSkeleton,
  ListSkeleton,
  MetricsSkeleton,
  TableSkeleton,
} from '@/shared/components/state-views';
import { Surface } from '@/shared/components/surface';
import { toast } from '@/shared/components/toast';
import { useBreakpoint } from '@/shared/hooks/use-breakpoint';
import { colors, radius, spacing } from '@/shared/theme';
import { formatDate } from '@/shared/utils/date';
import { formatPhone, maskCpf } from '@/shared/utils/document';
import { formatCurrency } from '@/shared/utils/money';

import { AdminShell } from '../components/admin-shell';
import { actionsColumn, DataTable } from '../components/data-table';
import { EntityForm, type FieldSection } from '../components/entity-form';
import {
  useAdminCommissions,
  useAdminCustomers,
  useAdminDashboard,
  useAdminOrders,
  useAdminResource,
  useAdminSave,
  useAdminSettings,
  useAdminWhatsAppOrders,
  useResetDemoData,
  useSaveSettings,
  useUpdateCommissionStatus,
  useUpdateOrderStatus,
  useUpdateWhatsAppOrderStatus,
} from '../hooks/use-admin';
import { useAdminPeriodComparison, useReportPeriod } from '../hooks/use-admin-period-report';
import {
  describeTrend,
  reportPeriods,
  type PeriodComparison,
  type Trend,
  type TrendDirection,
} from '../utils/period-report';
import type { QuickFilter } from '../utils/table-query';
import { customerChatActions } from '../utils/customer-chat';
import { AdminResourceScreen } from './admin-resource-screen';

const trendColors: Readonly<Record<TrendDirection, 'success' | 'danger' | 'textSecondary'>> = {
  up: 'success',
  down: 'danger',
  steady: 'textSecondary',
};

function Metric({ label, value, trend }: { label: string; value: string; trend?: Trend | null }) {
  const { isMobile } = useBreakpoint();
  return (
    <View style={[styles.metric, isMobile && styles.metricCompact]}>
      <AppText variant="caption" color="textSecondary">
        {label}
      </AppText>
      <AppText variant="price">{value}</AppText>
      {trend ? (
        <AppText variant="caption" color={trendColors[trend.direction]}>
          {trend.label}
        </AppText>
      ) : null}
    </View>
  );
}

function formatRate(percentage: number | null): string {
  return percentage === null ? '—' : `${percentage}%`;
}

function PeriodPerformance() {
  const { period, setPeriod } = useReportPeriod();
  const report = useAdminPeriodComparison(period);
  const selected = reportPeriods.find((option) => option.key === period) ?? reportPeriods[0];
  const comparison = report.comparison;

  return (
    <Surface title="Desempenho">
      <View role="group" aria-label="Período" style={styles.chips} testID="dashboard-periods">
        {reportPeriods.map((option) => (
          <Chip
            key={option.key}
            label={option.label}
            isSelected={option.key === period}
            onToggle={() => setPeriod(option.key)}
            testID={`dashboard-period-${option.key}`}
          />
        ))}
      </View>
      <AppText variant="caption" color="textSecondary">
        Comparado com {selected?.previousLabel}.
      </AppText>
      {report.isPending ? <MetricsSkeleton /> : null}
      {report.error ? <ErrorState error={report.error} onRetry={() => void report.refetch()} /> : null}
      {comparison ? (
        <View style={styles.metrics} testID="dashboard-period">
          <PeriodMetricsList
            current={comparison.current}
            previous={comparison.previous}
            hasOnlineOrders={report.hasOnlineOrders}
          />
        </View>
      ) : null}
    </Surface>
  );
}

function formatOptionalCurrency(valueInCents: number | null): string {
  return valueInCents === null ? '—' : formatCurrency(valueInCents);
}

/** Online sales appear only when the data source has online checkout; WhatsApp ones always. */
function PeriodMetricsList({ current, previous, hasOnlineOrders }: PeriodComparison & { hasOnlineOrders: boolean }) {
  return (
    <>
      {hasOnlineOrders ? (
        <>
          <Metric
            label="Receita confirmada"
            value={formatCurrency(current.revenueInCents)}
            trend={describeTrend(current.revenueInCents, previous.revenueInCents, 'percent')}
          />
          <Metric
            label="Pedidos"
            value={String(current.ordersCount)}
            trend={describeTrend(current.ordersCount, previous.ordersCount, 'percent')}
          />
          <Metric
            label="Ticket médio"
            value={formatOptionalCurrency(current.averageTicketInCents)}
            trend={describeTrend(current.averageTicketInCents, previous.averageTicketInCents, 'percent')}
          />
        </>
      ) : null}
      <Metric
        label="Pedidos WhatsApp"
        value={String(current.whatsApp.ordersCount)}
        trend={describeTrend(current.whatsApp.ordersCount, previous.whatsApp.ordersCount, 'percent')}
      />
      <Metric
        label="Conversão WhatsApp"
        value={formatRate(current.whatsApp.conversionRatePercentage)}
        trend={describeTrend(
          current.whatsApp.conversionRatePercentage,
          previous.whatsApp.conversionRatePercentage,
          'points',
        )}
      />
      <Metric
        label="Receita via WhatsApp"
        value={formatCurrency(current.whatsApp.convertedRevenueInCents)}
        trend={describeTrend(
          current.whatsApp.convertedRevenueInCents,
          previous.whatsApp.convertedRevenueInCents,
          'percent',
        )}
      />
      <Metric
        label="Ticket médio WhatsApp"
        value={formatOptionalCurrency(current.whatsApp.averageTicketInCents)}
        trend={describeTrend(
          current.whatsApp.averageTicketInCents,
          previous.whatsApp.averageTicketInCents,
          'percent',
        )}
      />
    </>
  );
}

export function AdminDashboardScreen() {
  const { isMockMode } = useDependencies();
  const dashboard = useAdminDashboard();
  const reset = useResetDemoData();
  const [isConfirmingReset, setIsConfirmingReset] = useState(false);
  const data = dashboard.data;

  return (
    <AdminShell title="Dashboard">
      <PeriodPerformance />
      {dashboard.isPending ? <MetricsSkeleton count={3} /> : null}
      {dashboard.isError ? <ErrorState error={dashboard.error} onRetry={() => void dashboard.refetch()} /> : null}
      {data ? (
        <Surface title="Situação atual">
          <View style={styles.metrics} testID="dashboard-current">
            {data.awaitingPaymentCount === null ? null : (
              <Metric label="Aguardando pagamento" value={String(data.awaitingPaymentCount)} />
            )}
            <Metric label="WhatsApp em aberto" value={String(data.whatsApp.openCount)} />
            <Metric label="Estoque baixo ou esgotado" value={String(data.lowStockCount)} />
            <Metric label="Produtos ativos" value={String(data.activeProductsCount)} />
            <Metric label="Clientes" value={String(data.customersCount)} />
            {data.pendingCommissionsInCents === null ? null : (
              <Metric label="Comissões a liberar" value={formatCurrency(data.pendingCommissionsInCents)} />
            )}
          </View>
        </Surface>
      ) : null}
      {isMockMode ? (
        <Surface title="Dados demonstrativos">
          <AppText variant="small" color="textSecondary">
            Restaura produtos, pedidos, cupons, parceiros e configurações para os arquivos JSON originais.
          </AppText>
          <Button label="Restaurar dados de demonstração" variant="danger" onPress={() => setIsConfirmingReset(true)} />
        </Surface>
      ) : null}
      <ConfirmDialog
        isVisible={isConfirmingReset}
        title="Restaurar dados"
        message="Todas as alterações feitas no modo demonstrativo serão perdidas."
        confirmLabel="Restaurar"
        isDestructive
        isLoading={reset.isPending}
        onCancel={() => setIsConfirmingReset(false)}
        onConfirm={() =>
          reset.mutate(undefined, {
            onSuccess: () => {
              setIsConfirmingReset(false);
              toast.success('Dados restaurados.');
            },
          })
        }
      />
    </AdminShell>
  );
}

const inventorySections: readonly FieldSection[] = [
  {
    title: 'Estoque',
    fields: [
      { kind: 'integer', path: 'inventory.availableQuantity', label: 'Quantidade disponível' },
      {
        kind: 'select',
        path: 'inventory.status',
        label: 'Situação',
        options: [
          { value: 'in_stock', label: 'Em estoque' },
          { value: 'low_stock', label: 'Baixo' },
          { value: 'out_of_stock', label: 'Esgotado' },
          { value: 'preorder', label: 'Pré-venda' },
        ],
      },
    ],
  },
];

export function AdminInventoryScreen() {
  return <AdminResourceScreen resource="products" title="Estoque" sections={inventorySections} allowCreate={false} />;
}

const inProgressOrderStatuses: ReadonlySet<OrderStatus> = new Set(['payment_approved', 'in_separation', 'shipped']);

const orderQuickFilters: readonly QuickFilter<Order>[] = [
  { key: 'aguardando-pagamento', label: 'Aguardando pagamento', matches: (order) => order.status === 'awaiting_payment' },
  { key: 'em-andamento', label: 'Em andamento', matches: (order) => inProgressOrderStatuses.has(order.status) },
  { key: 'entregues', label: 'Entregues', matches: (order) => order.status === 'delivered' },
  {
    key: 'cancelados',
    label: 'Cancelados ou estornados',
    matches: (order) => order.status === 'cancelled' || order.status === 'refunded',
  },
];

export function AdminOrdersScreen() {  const orders = useAdminOrders();
  const updateStatus = useUpdateOrderStatus();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = orders.data?.find((order) => order.id === selectedId) ?? null;

  const changeStatus = (status: OrderStatus) => {
    if (!selected) return;
    updateStatus.mutate(
      { orderId: selected.id, status },
      {
        onSuccess: () => toast.success(`Pedido ${selected.number}: ${orderStatusLabels[status]}.`),
        onError: (error) => toast.error(getErrorMessage(error)),
      },
    );
  };

  return (
    <AdminShell title="Pedidos" openPanelKey={selectedId}>
      {orders.isPending ? <TableSkeleton columns={5} /> : null}
      {orders.isError ? <ErrorState error={orders.error} onRetry={() => void orders.refetch()} /> : null}
      {selected ? (
        <Surface title={`Pedido ${selected.number}`}>
          <AppText variant="small">
            {selected.customer.name} · {formatCurrency(selected.totals.totalInCents)} · pagamento {selected.payment.status}
          </AppText>
          <AppText variant="label">Alterar situação</AppText>
          <View style={styles.chips}>
            {orderStatusSchema.options.map((status) => (
              <Chip key={status} label={orderStatusLabels[status]} isSelected={selected.status === status} onToggle={() => changeStatus(status)} />
            ))}
          </View>
          <Button label="Fechar" variant="ghost" onPress={() => setSelectedId(null)} />
        </Surface>
      ) : null}
      {orders.data ? (
        <DataTable
          rows={orders.data}
          getKey={(order) => order.id}
          quickFilters={orderQuickFilters}
          exportFileName="pedidos"
          columns={[
            { label: 'Pedido', render: (order) => order.number },
            { label: 'Data', render: (order) => formatDate(order.createdAt), sortValue: (order) => order.createdAt },
            { label: 'Cliente', render: (order) => order.customer.name },
            { label: 'Total', render: (order) => formatCurrency(order.totals.totalInCents), sortValue: (order) => order.totals.totalInCents },
            {
              label: 'Situação',
              width: 200,
              render: (order) => <OrderStatusBadge status={order.status} />,
              sortValue: (order) => orderStatusLabels[order.status],
            },
            actionsColumn((order: Order) => (
                <ActionMenu
                  accessibilityLabel={`pedido ${order.number}`}
                  items={[{ label: 'Gerenciar pedido', onPress: () => setSelectedId(order.id) }]}
                />
              )),
          ]}
        />
      ) : null}
    </AdminShell>
  );
}

const whatsAppOrderStatusLabels: Readonly<Record<WhatsAppOrderStatus, string>> = {
  awaiting_contact: 'Aguardando contato',
  in_negotiation: 'Em negociação',
  converted: 'Convertido',
  lost: 'Perdido',
  expired: 'Expirado',
};

const whatsAppOrderStatusTones: Readonly<Record<WhatsAppOrderStatus, BadgeTone>> = {
  awaiting_contact: 'warning',
  in_negotiation: 'info',
  converted: 'success',
  lost: 'neutral',
  expired: 'danger',
};

const whatsAppOrderQuickFilters: readonly QuickFilter<WhatsAppOrder>[] = [
  { key: 'em-aberto', label: 'Em aberto', matches: (order) => isWhatsAppOrderOpen(order.status) },
  { key: 'convertidos', label: 'Convertidos', matches: (order) => order.status === 'converted' },
  {
    key: 'sem-venda',
    label: 'Perdidos ou expirados',
    matches: (order) => order.status === 'lost' || order.status === 'expired',
  },
];

function openCustomerChat(phone: string) {
  // Customer phones are stored as Brazilian national digits; wa.me needs the country code.
  Linking.openURL(buildWhatsAppUrl(`55${phone}`, '')).catch((error: unknown) => {
    console.error('Failed to open WhatsApp chat with the customer.', error);
    toast.error('Não foi possível abrir o WhatsApp.');
  });
}

/** Orders sent through WhatsApp: sales leads the team follows up until the deal is closed. */
export function AdminWhatsAppOrdersScreen() {
  const orders = useAdminWhatsAppOrders();
  const updateStatus = useUpdateWhatsAppOrderStatus();
  const [orderToConvert, setOrderToConvert] = useState<WhatsAppOrder | null>(null);

  const changeStatus = (order: WhatsAppOrder, status: WhatsAppOrderStatus) => {
    updateStatus.mutate(
      { whatsAppOrderId: order.id, status },
      {
        onSuccess: () => {
          setOrderToConvert(null);
          toast.success(`Pedido ${order.number}: ${whatsAppOrderStatusLabels[status]}.`);
        },
        onError: (error) => toast.error(getErrorMessage(error)),
      },
    );
  };

  // Converting deducts the stock and cannot be undone, so it asks for confirmation first.
  const requestStatusChange = (order: WhatsAppOrder, status: WhatsAppOrderStatus) =>
    status === 'converted' ? setOrderToConvert(order) : changeStatus(order, status);

  return (
    <AdminShell title="Pedidos WhatsApp">
      <AppText variant="small" color="textSecondary">
        Pedidos enviados pelo WhatsApp não reservam estoque nem geram cobrança: o estoque é baixado quando o pedido é
        marcado como convertido. Pedidos em aberto sem atualização por {WHATSAPP_ORDER_EXPIRATION_IN_DAYS} dias expiram
        automaticamente.
      </AppText>
      {orders.isPending ? <TableSkeleton columns={5} /> : null}
      {orders.isError ? <ErrorState error={orders.error} onRetry={() => void orders.refetch()} /> : null}
      {orders.data?.length === 0 ? (
        <AppText variant="small" testID="admin-whatsapp-orders-empty">
          Nenhum pedido recebido pelo WhatsApp até o momento.
        </AppText>
      ) : null}
      {orders.data?.length ? (
        <DataTable
          rows={orders.data}
          getKey={(order) => order.id}
          quickFilters={whatsAppOrderQuickFilters}
          exportFileName="pedidos-whatsapp"
          columns={[
            { label: 'Pedido', render: (order) => order.number },
            { label: 'Data', render: (order) => formatDate(order.createdAt), sortValue: (order) => order.createdAt },
            { label: 'Cliente', width: 220, render: (order) => order.customer.name || 'Visitante' },
            { label: 'Telefone', render: (order) => order.customer.phone ? formatPhone(order.customer.phone) : 'Não informado' },
            { label: 'Cupom', render: (order) => order.coupon?.code ?? '—' },
            {
              label: 'Total estimado',
              render: (order) => formatCurrency(order.totals.estimatedTotalInCents),
              sortValue: (order) => order.totals.estimatedTotalInCents,
            },
            {
              label: 'Situação',
              width: 180,
              sortValue: (order) => whatsAppOrderStatusLabels[order.status],
              render: (order) => (
                <Badge label={whatsAppOrderStatusLabels[order.status]} tone={whatsAppOrderStatusTones[order.status]} />
              ),
            },
            actionsColumn((order: WhatsAppOrder) => {
              const items = [
                ...customerChatActions(order.customer.phone, openCustomerChat),
                ...getNextWhatsAppOrderStatuses(order.status).map((status) => ({
                  label: `Marcar como ${whatsAppOrderStatusLabels[status].toLowerCase()}`,
                  onPress: () => requestStatusChange(order, status),
                })),
              ];
              return items.length > 0 ? (
                <ActionMenu
                  accessibilityLabel={`pedido ${order.number}`}
                  testID={`whatsapp-order-actions-${order.number}`}
                  items={items}
                />
              ) : null;
            }),
          ]}
        />
      ) : null}
      <ConfirmDialog
        isVisible={orderToConvert !== null}
        title={`Converter o pedido ${orderToConvert?.number ?? ''}`}
        message="Os itens do pedido serão baixados do estoque. Um pedido convertido não pode mudar de situação."
        confirmLabel="Converter"
        isLoading={updateStatus.isPending}
        onCancel={() => setOrderToConvert(null)}
        onConfirm={() => {
          if (orderToConvert) changeStatus(orderToConvert, 'converted');
        }}
      />
    </AdminShell>
  );
}

const userRoleLabels: Readonly<Record<UserRole, string>> = {
  customer: 'Cliente',
  partner: 'Parceiro',
  admin: 'Administrador',
};

const customerQuickFilters: readonly QuickFilter<CustomerDirectoryEntry>[] = [
  { key: 'com-pedido-whatsapp', label: 'Com pedido WhatsApp', matches: (customer) => customer.whatsAppOrdersCount > 0 },
  { key: 'somente-whatsapp', label: 'Sem conta no site', matches: (customer) => customer.accountId === null },
  { key: 'com-conta', label: 'Com conta no site', matches: (customer) => customer.accountId !== null },
];

/**
 * Storefront accounts and the people registered by their WhatsApp orders, merged when the
 * contact belongs to the account.
 */
export function AdminCustomersScreen() {
  const customers = useAdminCustomers();
  return (
    <AdminShell title="Clientes">
      <AppText variant="small" color="textSecondary">
        Quem informa dados de contato ao comprar pelo WhatsApp pode ser cadastrado mesmo sem conta no site.
        Pedidos sem identificação continuam na lista de pedidos, sem criar um contato fictício.
      </AppText>
      {customers.isPending ? <TableSkeleton columns={5} /> : null}
      {customers.isError ? <ErrorState error={customers.error} onRetry={() => void customers.refetch()} /> : null}
      {customers.data ? (
        <DataTable
          rows={customers.data}
          getKey={(customer) => customer.id}
          exportFileName="clientes"
          quickFilters={customerQuickFilters}
          columns={[
            { label: 'Nome', width: 220, render: (customer) => customer.name || 'Não informado' },
            { label: 'E-mail', width: 260, render: (customer) => customer.email || 'Não informado' },
            { label: 'Telefone', render: (customer) => (customer.phone ? formatPhone(customer.phone) : '—') },
            { label: 'CPF', render: (customer) => (customer.cpf ? maskCpf(customer.cpf) : '—') },
            {
              label: 'Conta',
              render: (customer) => (customer.role ? userRoleLabels[customer.role] : 'Sem conta'),
            },
            {
              label: 'Pedidos WhatsApp',
              render: (customer) => String(customer.whatsAppOrdersCount),
              sortValue: (customer) => customer.whatsAppOrdersCount,
            },
            {
              label: 'Último pedido',
              render: (customer) => (customer.lastWhatsAppOrderAt ? formatDate(customer.lastWhatsAppOrderAt) : '—'),
              sortValue: (customer) => customer.lastWhatsAppOrderAt ?? '',
            },
            { label: 'Desde', render: (customer) => formatDate(customer.createdAt), sortValue: (customer) => customer.createdAt },
          ]}
        />
      ) : null}
    </AdminShell>
  );
}

const commissionQuickFilters: readonly QuickFilter<PartnerCommission>[] = [
  // Same rule as the dashboard's "Comissões a liberar", so the counts match.
  {
    key: 'a-liberar',
    label: 'A liberar',
    matches: (commission) => commission.status === 'pending' || commission.status === 'approved',
  },
  { key: 'disponiveis', label: 'Disponíveis', matches: (commission) => commission.status === 'available' },
  { key: 'pagas', label: 'Pagas', matches: (commission) => commission.status === 'paid' },
  { key: 'estornadas', label: 'Estornadas', matches: (commission) => commission.status === 'reversed' },
];

export function AdminCommissionsScreen() {  const commissions = useAdminCommissions();
  const update = useUpdateCommissionStatus();
  return (
    <AdminShell title="Comissões">
      <AppText variant="small" color="textSecondary">
        Comissões devem ser aprovadas apenas após a confirmação do pagamento do pedido. Ao torná-las disponíveis, o
        valor é creditado na carteira do parceiro.
      </AppText>
      {commissions.isPending ? <TableSkeleton columns={5} /> : null}
      {commissions.isError ? <ErrorState error={commissions.error} onRetry={() => void commissions.refetch()} /> : null}
      {commissions.data ? (
        <DataTable
          rows={commissions.data}
          getKey={(commission) => commission.id}
          exportFileName="comissoes"
          quickFilters={commissionQuickFilters}
          columns={[
            { label: 'Pedido', render: (commission) => commission.orderNumber },
            { label: 'Parceiro', render: (commission) => commission.partnerId },
            {
              label: 'Comissão',
              render: (commission) => formatCurrency(commission.commissionInCents),
              sortValue: (commission) => commission.commissionInCents,
            },
            {
              label: 'Situação',
              sortValue: (commission) => commissionStatusLabels[commission.status],
              render: (commission) => (
                <Badge label={commissionStatusLabels[commission.status]} tone={commissionStatusTones[commission.status]} />
              ),
            },
            actionsColumn((commission: PartnerCommission) => (
                <ActionMenu
                  accessibilityLabel={`comissão do pedido ${commission.orderNumber}`}
                  items={commissionStatusSchema.options
                    .filter((status) => status !== commission.status)
                    .map((status) => ({
                      label: `Marcar como ${commissionStatusLabels[status].toLowerCase()}`,
                      onPress: () => update.mutate({ commissionId: commission.id, status }),
                    }))}
                />
              )),
          ]}
        />
      ) : null}
    </AdminShell>
  );
}

const sectionLabels: Readonly<Record<HomeSection['type'], string>> = {
  hero: 'Carrossel principal',
  benefits: 'Barra de benefícios',
  secondary_banners: 'Banners secundários',
  product_shelf: 'Vitrine de produtos',
  brands: 'Principais marcas',
  partners_cta: 'Programa de parceiros',
};

/** Reorders and toggles Home sections; changes flow to the storefront through the data layer. */
export function AdminHomeScreen() {
  const sections = useAdminResource('homeSections');
  const save = useAdminSave('homeSections');
  const ordered = [...(sections.data ?? [])].sort((a, b) => a.position - b.position);

  // Sequential saves: each write is read-modify-write, so parallel calls could overwrite each other.
  const move = async (index: number, direction: -1 | 1) => {
    const current = ordered[index];
    const target = ordered[index + direction];
    if (!current || !target) return;
    try {
      await save.mutateAsync({ ...current, position: target.position });
      await save.mutateAsync({ ...target, position: current.position });
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <AdminShell title="Seções da Home">
      {sections.isPending ? <ListSkeleton rows={5} /> : null}
      {sections.isError ? <ErrorState error={sections.error} onRetry={() => void sections.refetch()} /> : null}
      <Surface title="Seções da Home">
        {ordered.map((section, index) => (
          <View key={section.id} style={styles.sectionRow}>
            <View style={styles.sectionInfo}>
              <AppText variant="bodyStrong">{'title' in section ? section.title : sectionLabels[section.type]}</AppText>
              <AppText variant="caption" color="textSecondary">
                {sectionLabels[section.type]} · posição {section.position}
              </AppText>
            </View>
            <Badge label={section.enabled ? 'Visível' : 'Oculta'} tone={section.enabled ? 'success' : 'neutral'} />
            <Button label="Subir" size="sm" variant="ghost" disabled={index === 0} onPress={() => void move(index, -1)} />
            <Button label="Descer" size="sm" variant="ghost" disabled={index === ordered.length - 1} onPress={() => void move(index, 1)} />
            <Button
              label={section.enabled ? 'Ocultar' : 'Exibir'}
              size="sm"
              variant="secondary"
              onPress={() => save.mutate({ ...section, enabled: !section.enabled })}
              testID={`toggle-${section.id}`}
            />
          </View>
        ))}
      </Surface>
    </AdminShell>
  );
}

const settingsSections: readonly FieldSection[] = [
  {
    title: 'Loja',
    fields: [
      { kind: 'text', path: 'name', label: 'Nome' },
      { kind: 'text', path: 'slogan', label: 'Slogan' },
      { kind: 'nullableText', path: 'demoNotice', label: 'Aviso de ambiente demonstrativo' },
      { kind: 'list', path: 'paymentBadges', label: 'Formas de pagamento exibidas no rodapé' },
      { kind: 'boolean', path: 'newsletterEnabled', label: 'Exibir newsletter' },
    ],
  },
  {
    title: 'Condições comerciais',
    fields: [
      { kind: 'integer', path: 'installments.maxInstallments', label: 'Máximo de parcelas' },
      { kind: 'money', path: 'installments.minInstallmentInCents', label: 'Parcela mínima' },
      { kind: 'integer', path: 'pixDiscountPercentage', label: 'Desconto no Pix (%)' },
      { kind: 'boolean', path: 'freeShipping.enabled', label: 'Frete grátis habilitado' },
      { kind: 'money', path: 'freeShipping.minimumOrderInCents', label: 'Valor mínimo para frete grátis' },
    ],
  },
  {
    title: 'Compra pelo WhatsApp (números em “WhatsApp”)',
    fields: [
      { kind: 'boolean', path: 'whatsAppOrder.enabled', label: 'Exibir compra pelo WhatsApp no carrinho' },
      { kind: 'nullableText', path: 'whatsAppOrder.greeting', label: 'Saudação no início da mensagem' },
      {
        kind: 'list',
        path: 'whatsAppOrder.paymentMethods',
        label: 'Formas de pagamento listadas na mensagem',
        helper: 'Separe por vírgula, na ordem em que devem aparecer.',
      },
    ],
  },
  {
    title: 'Dados legais e contato (preencher somente com dados oficiais)',
    fields: [
      { kind: 'nullableText', path: 'legal.companyName', label: 'Razão social' },
      { kind: 'nullableText', path: 'legal.cnpj', label: 'CNPJ' },
      { kind: 'nullableText', path: 'legal.address', label: 'Endereço' },
      { kind: 'nullableText', path: 'contact.email', label: 'E-mail' },
      { kind: 'nullableText', path: 'contact.phone', label: 'Telefone' },
      { kind: 'nullableText', path: 'contact.whatsapp', label: 'WhatsApp de atendimento' },
      { kind: 'nullableText', path: 'contact.businessHours', label: 'Horário de atendimento' },
    ],
  },
];

export function AdminSettingsScreen() {
  const settings = useAdminSettings();
  const save = useSaveSettings();
  return (
    <AdminShell title="Configurações">
      {settings.isPending ? <FormSkeleton fields={6} /> : null}
      {settings.isError ? <ErrorState error={settings.error} onRetry={() => void settings.refetch()} /> : null}
      {settings.data ? (
        <Surface>
          <EntityForm
            initialValue={settings.data}
            sections={settingsSections}
            schema={storeSettingsSchema}
            isSaving={save.isPending}
            error={save.error}
            onCancel={() => save.reset()}
            onSave={(value) => save.mutate(value, { onSuccess: () => toast.success('Configurações salvas.') })}
          />
        </Surface>
      ) : null}
      <AppText variant="caption" color="textSecondary">
        Benefícios são editados em “Benefícios”. As mensagens da barra superior vêm dos dados da loja
        (store-settings); a edição pelo painel está no roadmap.
      </AppText>
    </AdminShell>
  );
}

const styles = StyleSheet.create({
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  metric: {
    flexGrow: 1,
    flexBasis: 200,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.xs,
  },
  // Two metrics per row on phones instead of a long single column.
  metricCompact: { flexBasis: 140, padding: spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  sectionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sectionInfo: { flex: 1, minWidth: 200 },
});
