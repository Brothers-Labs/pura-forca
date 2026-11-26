import { AppError } from '@/core/errors/app-error';
import type {
  MockShippingRule,
  ShippingOption,
  ShippingQuoteRequest,
} from '@/features/shipping/models/shipping.schema';
import { shippingQuoteRequestSchema } from '@/features/shipping/models/shipping.schema';
import type { ShippingProvider } from '@/features/shipping/repositories/shipping-provider';
import type { MockDatabase } from '@/infrastructure/repositories/mock/mock-database';
import { mockScenarios, type MockRuntime } from '@/infrastructure/repositories/mock/mock-runtime';
import { addDays, nowIso } from '@/shared/utils/date';

const QUOTE_VALIDITY_IN_DAYS = 1;

interface PackageSummary {
  readonly weightInGrams: number;
  readonly subtotalInCents: number;
}

function servesRegion(rule: MockShippingRule, region: string): boolean {
  return rule.postalCodeRegions.length === 0 || rule.postalCodeRegions.includes(region);
}

function buildOption(
  rule: MockShippingRule,
  region: string,
  summary: PackageSummary,
  quotedAt: string,
): ShippingOption {
  const billableKilograms = Math.max(1, Math.ceil(summary.weightInGrams / 1000));
  const regionSurcharge = rule.regionSurcharges[region] ?? 0;
  const price =
    rule.basePriceInCents + rule.pricePerKilogramInCents * billableKilograms + regionSurcharge;
  return {
    id: rule.id,
    provider: 'mock',
    carrier: rule.carrier,
    serviceName: rule.serviceName,
    serviceType: rule.serviceType,
    priceInCents: price,
    originalPriceInCents: price,
    isFreeShipping: false,
    estimatedBusinessDays: rule.baseBusinessDays + Math.round(regionSurcharge / 500),
    expiresAt: addDays(quotedAt, QUOTE_VALIDITY_IN_DAYS),
  };
}

/** Grants free shipping on the cheapest eligible service when the store rule applies. */
function applyFreeShipping(
  options: ShippingOption[],
  rules: readonly MockShippingRule[],
  isEligible: boolean,
): ShippingOption[] {
  if (!isEligible) return options;
  const eligibleIds = new Set(
    rules.filter((rule) => rule.eligibleForFreeShipping).map((rule) => rule.id),
  );
  const cheapest = options
    .filter((option) => eligibleIds.has(option.id))
    .sort((a, b) => a.priceInCents - b.priceInCents)[0];
  return options.map((option) =>
    option.id === cheapest?.id ? { ...option, priceInCents: 0, isFreeShipping: true } : option,
  );
}

export class MockShippingProvider implements ShippingProvider {
  readonly name = 'mock';

  constructor(
    private readonly database: MockDatabase,
    private readonly runtime: MockRuntime,
  ) {}

  async quote(request: ShippingQuoteRequest) {
    await this.runtime.delay();
    const { postalCode, items } = shippingQuoteRequestSchema.parse(request);
    if (postalCode === mockScenarios.shippingUnavailablePostalCode) {
      throw new AppError('SHIPPING_UNAVAILABLE');
    }

    const [rules, products, variants, settings] = await Promise.all([
      this.database.read('shippingRules'),
      this.database.read('products'),
      this.database.read('productVariants'),
      this.database.read('storeSettings'),
    ]);

    // Server-side resolution: weights and prices come from the catalog, never the client.
    const summary = items.reduce<PackageSummary>(
      (accumulator, item) => {
        const product = products.find((candidate) => candidate.id === item.productId);
        if (!product) throw new AppError('PRODUCT_NOT_FOUND');
        const variant = variants.find((candidate) => candidate.id === item.variantId);
        const unitPrice = variant?.priceInCents ?? product.pricing.priceInCents;
        return {
          weightInGrams:
            accumulator.weightInGrams + product.dimensions.weightInGrams * item.quantity,
          subtotalInCents: accumulator.subtotalInCents + unitPrice * item.quantity,
        };
      },
      { weightInGrams: 0, subtotalInCents: 0 },
    );

    const region = postalCode.charAt(0);
    const quotedAt = nowIso();
    const activeRules = rules.filter((rule) => rule.active && servesRegion(rule, region));
    const options = activeRules.map((rule) => buildOption(rule, region, summary, quotedAt));
    const isFreeShippingEligible =
      settings.freeShipping.enabled &&
      summary.subtotalInCents >= settings.freeShipping.minimumOrderInCents;

    return {
      postalCode,
      quotedAt,
      options: applyFreeShipping(options, activeRules, isFreeShippingEligible).sort(
        (a, b) => a.priceInCents - b.priceInCents,
      ),
    };
  }

  async track(orderId: string) {
    await this.runtime.delay();
    const orders = await this.database.read('orders');
    const order = orders.find((candidate) => candidate.id === orderId);
    if (!order) throw new AppError('NOT_FOUND', 'Pedido não encontrado.');
    return {
      orderId,
      carrier: order.shipping.option.carrier,
      trackingCode: order.shipping.trackingCode,
      events: order.statusHistory.map((entry) => ({
        description: entry.status,
        location: null,
        occurredAt: entry.occurredAt,
      })),
    };
  }
}
