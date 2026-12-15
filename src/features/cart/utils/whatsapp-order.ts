import { onlyDigits } from '@/shared/utils/document';
import { formatCurrency } from '@/shared/utils/money';

import type { CartItem, CartTotals } from '../models/cart.types';

const WHATSAPP_BASE_URL = 'https://wa.me';

const PAYMENT_METHODS: readonly string[] = ['Pix', 'Pix parcelado (até 3x)', 'Link de pagamento'];

export interface WhatsAppOrderDraft {
  readonly storeName: string;
  readonly items: readonly CartItem[];
  readonly totals: Pick<CartTotals, 'subtotalInCents' | 'discountInCents'>;
  readonly couponCode: string | null;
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
  if (couponCode && totals.discountInCents > 0) {
    lines.push(`*Cupom ${couponCode}:* - ${formatCurrency(totals.discountInCents)}`);
  }
  // Shipping and the WhatsApp discount are confirmed by the sales team, so they stay out.
  const estimatedTotal = totals.subtotalInCents - totals.discountInCents;
  lines.push(`*Total estimado (sem frete):* ${formatCurrency(estimatedTotal)}`);
  return lines;
}

function describePaymentMethods(): string[] {
  return [
    'Forma de pagamento:',
    ...PAYMENT_METHODS.map((method, index) => `${index + 1}. ${method}`),
  ];
}

/** Plain-text order summary in WhatsApp markup (*bold*). */
export function buildWhatsAppOrderMessage(draft: WhatsAppOrderDraft): string {
  if (draft.items.length === 0) {
    throw new Error('A WhatsApp order message needs at least one cart item.');
  }
  return [
    `Olá! Você está no canal exclusivo da ${draft.storeName}. Tabela de preço especial para amigos!`,
    '',
    '*Itens do pedido*',
    '',
    // A blank line between items keeps long orders readable in the chat bubble.
    draft.items.map(describeItem).join('\n\n'),
    '',
    ...describeTotals(draft),
    '',
    ...describePaymentMethods(),
  ].join('\n');
}

/** Click-to-chat link; wa.me requires the number as digits only, with country code. */
export function buildWhatsAppUrl(phoneNumber: string, message: string): string {
  const digits = onlyDigits(phoneNumber);
  if (digits.length === 0) throw new Error('A WhatsApp link needs a phone number.');
  return `${WHATSAPP_BASE_URL}/${digits}?text=${encodeURIComponent(message)}`;
}
