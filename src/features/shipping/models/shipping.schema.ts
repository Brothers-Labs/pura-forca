import { z } from 'zod';

import { isoDateTimeSchema, moneyInCentsSchema } from '@/shared/models/common.schema';

export const postalCodeSchema = z
  .string()
  .trim()
  .transform((value) => value.replace(/\D/g, ''))
  .pipe(z.string().regex(/^\d{8}$/, 'Informe um CEP válido com 8 dígitos.'));

export const shippingServiceTypeSchema = z.enum([
  'standard',
  'express',
  'pickup',
  'local_delivery',
]);
export type ShippingServiceType = z.infer<typeof shippingServiceTypeSchema>;

export const shippingOptionSchema = z.object({
  id: z.string().min(1),
  provider: z.string().min(1),
  carrier: z.string().min(1),
  serviceName: z.string().min(1),
  serviceType: shippingServiceTypeSchema,
  priceInCents: moneyInCentsSchema,
  originalPriceInCents: moneyInCentsSchema,
  isFreeShipping: z.boolean(),
  estimatedBusinessDays: z.number().int().min(0),
  expiresAt: isoDateTimeSchema.optional(),
});
export type ShippingOption = z.infer<typeof shippingOptionSchema>;

export const shippingQuoteItemSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().optional(),
  quantity: z.number().int().positive(),
});

/** Carries only identifiers: prices, weights and dimensions are resolved server-side. */
export const shippingQuoteRequestSchema = z.object({
  postalCode: postalCodeSchema,
  items: z.array(shippingQuoteItemSchema).min(1),
});
export type ShippingQuoteRequest = z.input<typeof shippingQuoteRequestSchema>;

export const shippingQuoteSchema = z.object({
  postalCode: z.string(),
  options: z.array(shippingOptionSchema),
  quotedAt: isoDateTimeSchema,
});
export type ShippingQuote = z.infer<typeof shippingQuoteSchema>;

/** Seed for the mock provider: regional price/time rules per service. */
export const mockShippingRuleSchema = z.object({
  id: z.string().min(1),
  carrier: z.string().min(1),
  serviceName: z.string().min(1),
  serviceType: shippingServiceTypeSchema,
  basePriceInCents: moneyInCentsSchema,
  pricePerKilogramInCents: moneyInCentsSchema,
  baseBusinessDays: z.number().int().min(0),
  /** First digit of the CEP the rule serves; empty means nationwide. */
  postalCodeRegions: z.array(z.string().regex(/^\d$/)),
  regionSurcharges: z.record(z.string(), z.number().int().min(0)),
  eligibleForFreeShipping: z.boolean(),
  active: z.boolean(),
});
export type MockShippingRule = z.infer<typeof mockShippingRuleSchema>;

export const addressLookupSchema = z.object({
  postalCode: z.string(),
  street: z.string(),
  neighborhood: z.string(),
  city: z.string(),
  state: z.string(),
});
export type AddressLookup = z.infer<typeof addressLookupSchema>;

export const trackingEventSchema = z.object({
  description: z.string(),
  location: z.string().nullable(),
  occurredAt: isoDateTimeSchema,
});

export const shipmentTrackingSchema = z.object({
  orderId: z.string(),
  carrier: z.string(),
  trackingCode: z.string().nullable(),
  events: z.array(trackingEventSchema),
});
export type ShipmentTracking = z.infer<typeof shipmentTrackingSchema>;
