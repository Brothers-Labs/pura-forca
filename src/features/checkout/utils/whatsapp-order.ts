import type { CartItem, CartTotals } from '@/features/cart/models/cart.types';
import { formatCpf, formatPhone, onlyDigits } from '@/shared/utils/document';
import { formatCurrency } from '@/shared/utils/money';

import type { WhatsAppIdentificationForm } from '../models/checkout.schema';
import type { WhatsAppOrder, WhatsAppOrderItem } from '../models/whatsapp-order.schema';
import { AppError } from '@/core/errors/app-error';

const WHATSAPP_BASE_URL = 'https://wa.me';

export interface WhatsAppOrderDraft {
  readonly storeName: string;
  /** Opening line configured in the admin; a neutral one is used when it is not set. */
  readonly greeting: string | null;
  /** Retained for compatibility with configured store data; never sent in the message. */
  readonly paymentMethods: readonly string[];
  /** Number of the order registered in the store; null when registration was not possible. */
  readonly orderNumber: string | null;
  readonly customer: WhatsAppIdentificationForm;
  readonly items: readonly (Pick<
    CartItem,
    'name' | 'variantName' | 'unitPriceInCents' | 'quantity'
  > &
    Partial<Pick<WhatsAppOrderItem, 'totalInCents'>>)[];
  readonly totals: Pick<CartTotals, 'subtotalInCents' | 'discountInCents'> & {
    readonly estimatedTotalInCents?: number;
  };
  /** Only a coupon the store already validated; an invalid code must not reach the message. */
  readonly couponCode: string | null;
}

function describeCustomer(customer: WhatsAppIdentificationForm): string[] {
  const lines = [
    ...(customer.name ? [`Nome: ${customer.name}`] : []),
    ...(customer.email ? [`E-mail: ${customer.email}`] : []),
    ...(customer.phone ? [`Telefone: ${formatPhone(customer.phone)}`] : []),
    ...(customer.cpf ? [`CPF: ${formatCpf(customer.cpf)}`] : []),
  ];
  return lines.length > 0 ? ['*Dados do cliente*', ...lines, ''] : [];
}

function describeItem(
  item: WhatsAppOrderDraft['items'][number],
  index: number,
  totalInCents: number,
): string {
  const name = item.variantName ? `${item.name} (${item.variantName})` : item.name;
  const lineTotal = formatCurrency(totalInCents);
  return [
    `${index + 1}. ${name}`,
    `   ${item.quantity} x ${formatCurrency(item.unitPriceInCents)} = ${lineTotal}`,
  ].join('\n');
}

function describeTotals(
  { totals, couponCode }: WhatsAppOrderDraft,
  estimatedTotalInCents: number,
): string[] {
  const lines = [`*Subtotal:* ${formatCurrency(totals.subtotalInCents)}`];
  if (couponCode) {
    // A free-shipping coupon grants no item discount, but the team still needs to see it.
    const benefit =
      totals.discountInCents > 0 ? `- ${formatCurrency(totals.discountInCents)}` : 'aplicado';
    lines.push(`*Cupom ${couponCode}:* ${benefit}`);
  }
  // Shipping and the WhatsApp discount are confirmed by the sales team, so they stay out.
  lines.push(`*Total estimado (sem frete):* ${formatCurrency(estimatedTotalInCents)}`);
  return lines;
}

function describeGreeting({ greeting, storeName, orderNumber }: WhatsAppOrderDraft): string[] {
  const lines = [greeting ?? `Olá! Segue meu pedido na ${storeName}.`];
  if (orderNumber) lines.push('', `*Pedido:* ${orderNumber}`);
  return lines;
}

function renderMessage(
  draft: WhatsAppOrderDraft,
  itemDescriptions: readonly string[],
  totalDescriptions: readonly string[],
): string {
  if (draft.items.length === 0) {
    throw new Error('A WhatsApp order message needs at least one cart item.');
  }
  return [
    ...describeGreeting(draft),
    '',
    ...describeCustomer(draft.customer),
    '*Itens do pedido*',
    '',
    // A blank line between items keeps long orders readable in the chat bubble.
    itemDescriptions.join('\n\n'),
    '',
    ...totalDescriptions,
    '',
    'Aguarde, em breve você será atendido!',
  ].join('\n');
}

/** Generic formatter retained for previews and isolated formatting tests. Checkout uses the server-only entry point below. */
export function buildWhatsAppOrderMessage(draft: WhatsAppOrderDraft): string {
  return renderMessage(
    draft,
    draft.items.map((item, index) =>
      describeItem(item, index, item.totalInCents ?? item.unitPriceInCents * item.quantity),
    ),
    describeTotals(
      draft,
      draft.totals.estimatedTotalInCents ??
        draft.totals.subtotalInCents - draft.totals.discountInCents,
    ),
  );
}

/** Outbound order messages have exactly one business-data source: the registered server snapshot. */
export function buildRegisteredWhatsAppOrderMessage(order: WhatsAppOrder): string {
  if (!order.messageContext) {
    throw new AppError(
      'INVALID_RESPONSE',
      'Não foi possível confirmar os dados de envio do pedido. Tente novamente.',
    );
  }
  const draft: WhatsAppOrderDraft = {
    storeName: order.messageContext.storeName,
    greeting: order.messageContext.greeting,
    paymentMethods: [],
    orderNumber: order.number,
    customer: order.customer,
    items: order.items,
    totals: order.totals,
    couponCode: order.coupon?.code ?? null,
  };
  return renderMessage(
    draft,
    order.items.map((item, index) => describeItem(item, index, item.totalInCents)),
    describeTotals(draft, order.totals.estimatedTotalInCents),
  );
}

/** Click-to-chat link; wa.me requires the number as digits only, with country code. */
export function buildWhatsAppUrl(phoneNumber: string, message: string): string {
  const digits = onlyDigits(phoneNumber);
  if (digits.length === 0) throw new Error('A WhatsApp link needs a phone number.');
  return `${WHATSAPP_BASE_URL}/${digits}?text=${encodeURIComponent(message)}`;
}
