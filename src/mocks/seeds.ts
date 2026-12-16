import { z } from 'zod';

import {
  brandSchema,
  categorySchema,
  manufacturerSchema,
} from '@/features/catalog/models/catalog.schema';
import { whatsAppOrderSchema } from '@/features/checkout/models/whatsapp-order.schema';
import { couponSchema } from '@/features/coupons/models/coupon.schema';
import {
  addressSchema,
  customerContactSchema,
  customerSchema,
} from '@/features/customers/models/customer.schema';
import { bannerSchema, benefitSchema, homeSectionSchema } from '@/features/home/models/home.schema';
import { orderSchema } from '@/features/orders/models/order.schema';
import {
  partnerBenefitRequestSchema,
  partnerCommissionSchema,
  partnerSchema,
  partnerTransactionSchema,
} from '@/features/partners/models/partner.schema';
import { paymentMethodSchema } from '@/features/payments/models/payment.schema';
import {
  productRecordSchema,
  productVariantSchema,
} from '@/features/products/models/product.schema';
import { promotionSchema } from '@/features/products/models/promotion.schema';
import { reviewSchema } from '@/features/products/models/review.schema';
import { stockAlertSchema } from '@/features/products/models/stock-alert.schema';
import { mockShippingRuleSchema } from '@/features/shipping/models/shipping.schema';
import {
  faqItemSchema,
  institutionalPageSchema,
  navigationSchema,
  newsletterSubscriptionSchema,
  storeSettingsSchema,
  whatsAppChannelSchema,
} from '@/features/store/models/store-settings.schema';

import addressesSeed from './data/addresses.json';
import bannersSeed from './data/banners.json';
import benefitsSeed from './data/benefits.json';
import brandsSeed from './data/brands.json';
import categoriesSeed from './data/categories.json';
import couponsSeed from './data/coupons.json';
import customersSeed from './data/customers.json';
import faqSeed from './data/faq.json';
import homeSectionsSeed from './data/home-sections.json';
import institutionalPagesSeed from './data/institutional-pages.json';
import manufacturersSeed from './data/manufacturers.json';
import navigationSeed from './data/navigation.json';
import ordersSeed from './data/orders.json';
import partnerCommissionsSeed from './data/partner-commissions.json';
import partnerTransactionsSeed from './data/partner-transactions.json';
import partnersSeed from './data/partners.json';
import paymentMethodsSeed from './data/payment-methods.json';
import productVariantsSeed from './data/product-variants.json';
import productsSeed from './data/products.json';
import promotionsSeed from './data/promotions.json';
import reviewsSeed from './data/reviews.json';
import shippingOptionsSeed from './data/shipping-options.json';
import storeSettingsSeed from './data/store-settings.json';
import whatsAppChannelsSeed from './data/whatsapp-channels.json';

/** Mock-only account record: a customer plus a demo password digest. */
export const mockAccountSchema = customerSchema.extend({
  mockPasswordDigest: z.string().min(1),
});
export type MockAccount = z.infer<typeof mockAccountSchema>;

export const mockPasswordResetSchema = z.object({
  token: z.string().min(1),
  email: z.email(),
  expiresAt: z.iso.datetime({ offset: true }),
});

/**
 * Every collection the mock backend serves, with the schema used to validate both
 * the bundled seed and whatever was persisted locally by previous sessions.
 */
export const mockCollectionSchemas = {
  products: z.array(productRecordSchema),
  productVariants: z.array(productVariantSchema),
  categories: z.array(categorySchema),
  brands: z.array(brandSchema),
  manufacturers: z.array(manufacturerSchema),
  banners: z.array(bannerSchema),
  homeSections: z.array(homeSectionSchema),
  benefits: z.array(benefitSchema),
  promotions: z.array(promotionSchema),
  coupons: z.array(couponSchema),
  shippingRules: z.array(mockShippingRuleSchema),
  paymentMethods: z.array(paymentMethodSchema),
  accounts: z.array(mockAccountSchema),
  addresses: z.array(addressSchema),
  orders: z.array(orderSchema),
  partners: z.array(partnerSchema),
  partnerCommissions: z.array(partnerCommissionSchema),
  partnerTransactions: z.array(partnerTransactionSchema),
  partnerBenefitRequests: z.array(partnerBenefitRequestSchema),
  reviews: z.array(reviewSchema),
  faq: z.array(faqItemSchema),
  institutionalPages: z.array(institutionalPageSchema),
  newsletterSubscriptions: z.array(newsletterSubscriptionSchema),
  stockAlerts: z.array(stockAlertSchema),
  passwordResets: z.array(mockPasswordResetSchema),
  checkoutIdempotency: z.array(z.object({ key: z.string(), orderId: z.string() })),
  whatsAppOrders: z.array(whatsAppOrderSchema),
  whatsAppOrderIdempotency: z.array(z.object({ key: z.string(), whatsAppOrderId: z.string() })),
  customerContacts: z.array(customerContactSchema),
  storeSettings: storeSettingsSchema,
  navigation: navigationSchema,
  whatsAppChannels: z.array(whatsAppChannelSchema),
} as const;

export type MockCollections = {
  [Key in keyof typeof mockCollectionSchemas]: z.infer<(typeof mockCollectionSchemas)[Key]>;
};

export type MockCollectionName = keyof MockCollections;

const rawSeeds: Readonly<Record<MockCollectionName, unknown>> = {
  products: productsSeed,
  productVariants: productVariantsSeed,
  categories: categoriesSeed,
  brands: brandsSeed,
  manufacturers: manufacturersSeed,
  banners: bannersSeed,
  homeSections: homeSectionsSeed,
  benefits: benefitsSeed,
  promotions: promotionsSeed,
  coupons: couponsSeed,
  shippingRules: shippingOptionsSeed,
  paymentMethods: paymentMethodsSeed,
  accounts: customersSeed,
  addresses: addressesSeed,
  orders: ordersSeed,
  partners: partnersSeed,
  partnerCommissions: partnerCommissionsSeed,
  partnerTransactions: partnerTransactionsSeed,
  partnerBenefitRequests: [],
  reviews: reviewsSeed,
  faq: faqSeed,
  institutionalPages: institutionalPagesSeed,
  newsletterSubscriptions: [],
  stockAlerts: [],
  passwordResets: [],
  checkoutIdempotency: [],
  whatsAppOrders: [],
  whatsAppOrderIdempotency: [],
  customerContacts: [],
  storeSettings: storeSettingsSeed,
  navigation: navigationSeed,
  whatsAppChannels: whatsAppChannelsSeed,
};

export function parseCollection<Name extends MockCollectionName>(
  name: Name,
  value: unknown,
): MockCollections[Name] | null {
  const result = mockCollectionSchemas[name].safeParse(value);
  return result.success ? (result.data as MockCollections[Name]) : null;
}

/** Seeds are validated eagerly so a malformed JSON edit fails loudly during development. */
export function loadSeed<Name extends MockCollectionName>(name: Name): MockCollections[Name] {
  const result = mockCollectionSchemas[name].safeParse(rawSeeds[name]);
  if (!result.success) {
    throw new Error(`Invalid mock seed "${name}": ${z.prettifyError(result.error)}`);
  }
  return result.data as MockCollections[Name];
}
