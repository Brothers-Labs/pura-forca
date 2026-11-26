import { z } from 'zod';

import { moneyInCentsSchema } from '@/shared/models/common.schema';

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
});
export type StoreSettings = z.infer<typeof storeSettingsSchema>;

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
