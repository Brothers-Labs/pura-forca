import type { CartItem, CartTotals } from '@/features/cart/models/cart.types';
import { formatCpf, formatPhone, onlyDigits } from '@/shared/utils/document';
import { formatCurrency } from '@/shared/utils/money';

import type { WhatsAppIdentificationForm } from '../models/checkout.schema';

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
  readonly items: readonly CartItem[];
  readonly totals: Pick<CartTotals, 'subtotalInCents' | 'discountInCents'>;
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

function describeItem(item: CartItem, index: number): string {
  const name = item.variantName ? `${item.name} (${item.variantName})` : item.name;
  const lineTotal = formatCurrency(item.unitPriceInCents * item.quantity);
  return [
    `${index + 1}. ${name}`,
    `   ${item.quantity} x ${formatCurrency(item.unitPriceInCents)} = ${lineTotal}`,
  ].join('\n');
}

function describeTotals({ totals, couponCode }: WhatsAppOrderDraft): string[] {
  const lines = [`*Subtotal:* ${formatCurrency(totals.subtotalInCents)}`];
  if (couponCode) {
    // A free-shipping coupon grants no item discount, but the team still needs to see it.
    const benefit =
      totals.discountInCents > 0 ? `- ${formatCurrency(totals.discountInCents)}` : 'aplicado';
    lines.push(`*Cupom ${couponCode}:* ${benefit}`);
  }
  // Shipping and the WhatsApp discount are confirmed by the sales team, so they stay out.
  const estimatedTotal = totals.subtotalInCents - totals.discountInCents;
  lines.push(`*Total estimado (sem frete):* ${formatCurrency(estimatedTotal)}`);
  return lines;
}

function describeGreeting({ greeting, storeName, orderNumber }: WhatsAppOrderDraft): string[] {
  const lines = [greeting ?? `Olá! Segue meu pedido na ${storeName}.`];
  if (orderNumber) lines.push('', `*Pedido:* ${orderNumber}`);
  return lines;
}

/** Plain-text order summary in WhatsApp markup (*bold*). */
export function buildWhatsAppOrderMessage(draft: WhatsAppOrderDraft): string {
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
    draft.items.map(describeItem).join('\n\n'),
    '',
    ...describeTotals(draft),
    '',
    'Aguarde, em breve você será atendido!',
  ].join('\n');
}

/** Click-to-chat link; wa.me requires the number as digits only, with country code. */
export function buildWhatsAppUrl(phoneNumber: string, message: string): string {
  const digits = onlyDigits(phoneNumber);
  if (digits.length === 0) throw new Error('A WhatsApp link needs a phone number.');
  return `${WHATSAPP_BASE_URL}/${digits}?text=${encodeURIComponent(message)}`;
}
