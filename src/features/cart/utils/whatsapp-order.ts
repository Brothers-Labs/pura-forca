import { formatPostalCode, onlyDigits } from '@/shared/utils/document';
import { formatCurrency } from '@/shared/utils/money';

import type { CartItem, CartTotals } from '../models/cart.types';

const WHATSAPP_BASE_URL = 'https://wa.me';

export interface WhatsAppOrderDraft {
  readonly storeName: string;
  readonly items: readonly CartItem[];
  readonly totals: Pick<CartTotals, 'subtotalInCents' | 'discountInCents'>;
  readonly couponCode: string | null;
  /** Postal code already typed in the shipping calculator, if any. */
  readonly postalCode: string | null;
}

function describeItem(item: CartItem, index: number): string {
  const name = item.variantName ? `${item.name} (${item.variantName})` : item.name;
  const lineTotal = formatCurrency(item.unitPriceInCents * item.quantity);
  return [
    `${index + 1}. ${name}`,
    `   ${item.quantity} x ${formatCurrency(item.unitPriceInCents)} = ${lineTotal}`,
    `   Código: ${item.sku}`,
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

/** Blank address template: the customer completes it before sending the message. */
function describeDeliveryAddress(postalCode: string | null): string[] {
  const formattedPostalCode = postalCode ? formatPostalCode(postalCode) : '';
  return [
    '*Endereço de entrega* (por favor, complete antes de enviar)',
    'Nome de quem recebe: ',
    'Rua e número: ',
    'Complemento: ',
    'Bairro: ',
    'Cidade/UF: ',
    `CEP: ${formattedPostalCode}`,
  ];
}

/** Plain-text order summary in WhatsApp markup (*bold*). */
export function buildWhatsAppOrderMessage(draft: WhatsAppOrderDraft): string {
  if (draft.items.length === 0) {
    throw new Error('A WhatsApp order message needs at least one cart item.');
  }
  return [
    `Olá! Quero fazer este pedido na ${draft.storeName} pelo WhatsApp, com as condições especiais desse canal.`,
    '',
    '*Itens do pedido*',
    ...draft.items.map(describeItem),
    '',
    ...describeTotals(draft),
    '',
    ...describeDeliveryAddress(draft.postalCode),
    '',
    'Aguardo a confirmação do desconto, do frete e da forma de pagamento.',
  ].join('\n');
}

/** Click-to-chat link; wa.me requires the number as digits only, with country code. */
export function buildWhatsAppUrl(phoneNumber: string, message: string): string {
  const digits = onlyDigits(phoneNumber);
  if (digits.length === 0) throw new Error('A WhatsApp link needs a phone number.');
  return `${WHATSAPP_BASE_URL}/${digits}?text=${encodeURIComponent(message)}`;
}
