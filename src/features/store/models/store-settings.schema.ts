import { z } from 'zod';

import { moneyInCentsSchema } from '@/shared/models/common.schema';
import { onlyDigits } from '@/shared/utils/document';

export const topBarIconSchema = z.enum(['original', 'delivery', 'installments']);
export type TopBarIcon = z.infer<typeof topBarIconSchema>;

export const socialNetworkSchema = z.enum(['instagram', 'facebook', 'youtube', 'tiktok']);
export type SocialNetwork = z.infer<typeof socialNetworkSchema>;

export const storeSettingsSchema = z.object({
  name: z.string().min(1),
  slogan: z.string().min(1),
  domain: z.string().min(1),
  /** Legal data must come from the client; null renders nothing instead of invented values. */
  legal: z.object({
    companyName: z.string().nullable(),
    cnpj: z.string().nullable(),
    address: z.string().nullable(),
  }),
  contact: z.object({
    email: z.email().nullable(),
    phone: z.string().nullable(),
    whatsapp: z.string().nullable(),
    businessHours: z.string().nullable(),
  }),
  socialLinks: z.array(z.object({ network: socialNetworkSchema, url: z.url() })),
  topBarMessages: z.array(
    z.object({ id: z.string().min(1), icon: topBarIconSchema, text: z.string().min(1) }),
  ),
  installments: z.object({
    maxInstallments: z.number().int().min(1).max(24),
    minInstallmentInCents: moneyInCentsSchema,
  }),
  pixDiscountPercentage: z.number().int().min(0).max(100),
  freeShipping: z.object({
    enabled: z.boolean(),
    minimumOrderInCents: moneyInCentsSchema,
  }),
  paymentBadges: z.array(z.string().min(1)),
  demoNotice: z.string().nullable(),
  newsletterEnabled: z.boolean(),
  /**
   * Ordering through WhatsApp. Greeting and payment methods are commercial content, so they come
   * from the admin; the defaults (no greeting, no methods) keep the message neutral and accept
   * settings saved before these fields existed.
   */
  whatsAppOrder: z.object({
    enabled: z.boolean(),
    greeting: z.string().trim().min(1).max(300).nullable().default(null),
    paymentMethods: z.array(z.string().trim().min(1).max(80)).max(10).default([]),
  }),
});
export type StoreSettings = z.infer<typeof storeSettingsSchema>;
export type WhatsAppOrderSettings = StoreSettings['whatsAppOrder'];

/**
 * International number in the format wa.me expects: country code + area code + subscriber,
 * digits only (e.g. 5547999658995). Formatting typed by the admin is stripped before checking.
 */
export const whatsAppPhoneNumberSchema = z
  .string()
  .transform(onlyDigits)
  .pipe(
    z
      .string()
      .regex(/^[1-9]\d{11,14}$/, 'Informe o número com DDI e DDD, por exemplo 55 47 99965-8995.'),
  );

/** A sales number customers can send their order to. Several can be active at once. */
export const whatsAppChannelSchema = z.object({
  id: z.string().min(1),
  label: z.string().trim().min(1).max(60),
  phoneNumber: whatsAppPhoneNumberSchema,
  active: z.boolean(),
  position: z.number().int().min(1),
});
export type WhatsAppChannel = z.infer<typeof whatsAppChannelSchema>;

export const navigationLinkSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  href: z.string().min(1),
});
export type NavigationLink = z.infer<typeof navigationLinkSchema>;

export const navigationSchema = z.object({
  headerShortcuts: z.object({
    support: z.string().min(1),
    account: z.string().min(1),
    favorites: z.string().min(1),
    cart: z.string().min(1),
  }),
  footerColumns: z.array(
    z.object({
      id: z.string().min(1),
      title: z.string().min(1),
      links: z.array(navigationLinkSchema),
    }),
  ),
});
export type Navigation = z.infer<typeof navigationSchema>;

export const faqItemSchema = z.object({
  id: z.string().min(1),
  topic: z.string().min(1),
  question: z.string().min(1),
  answer: z.string().min(1),
  position: z.number().int().min(1),
});
export type FaqItem = z.infer<typeof faqItemSchema>;

export const institutionalPageSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  summary: z.string().min(1),
  sections: z.array(z.object({ heading: z.string().nullable(), paragraphs: z.array(z.string()) })),
  requiresLegalReview: z.boolean(),
  updatedAt: z.iso.datetime({ offset: true }),
});
export type InstitutionalPage = z.infer<typeof institutionalPageSchema>;

export const newsletterSubscriptionSchema = z.object({
  email: z.email(),
  consent: z.literal(true),
  subscribedAt: z.iso.datetime({ offset: true }),
});
export type NewsletterSubscription = z.infer<typeof newsletterSubscriptionSchema>;
