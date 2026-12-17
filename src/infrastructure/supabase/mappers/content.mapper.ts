import { z } from 'zod';

import {
  bannerActionSchema,
  benefitSchema,
  homeSectionSchema,
  productSourceSchema,
  type Banner,
  type HomeSection,
  type ProductSource,
} from '@/features/home/models/home.schema';
import {
  faqItemSchema,
  navigationSchema,
  storeSettingsSchema,
  whatsAppChannelSchema,
  type InstitutionalPage,
  type StoreSettings,
  type WhatsAppChannel,
} from '@/features/store/models/store-settings.schema';
import type { Json, Tables } from '@/shared/types/database.types';

/**
 * Contract for the key/value `store_settings` table (rows with is_public = true), using the
 * snake_case keys already present in the database. Documented in docs/SUPABASE_INTEGRATION.md.
 * Required keys fail loudly; optional keys default to neutral values (null or empty) so the UI
 * omits the block instead of showing invented commercial or legal data.
 */
export const storeSettingKeys = {
  storeName: 'store_name',
  slogan: 'slogan',
  domain: 'domain',
  legal: 'legal',
  contact: 'contact',
  socialLinks: 'social_links',
  topBarMessages: 'top_bar_messages',
  maximumInstallments: 'maximum_installments',
  minimumInstallmentCents: 'minimum_installment_cents',
  pixDiscountPercentage: 'pix_discount_percentage',
  freeShippingEnabled: 'free_shipping_enabled',
  freeShippingMinimumCents: 'free_shipping_minimum_cents',
  paymentBadges: 'payment_badges',
  demoNotice: 'demo_notice',
  newsletterEnabled: 'newsletter_enabled',
  whatsAppOrder: 'whatsapp_order',
  navigation: 'navigation',
  faq: 'faq',
  benefits: 'home_benefits',
} as const;

export class MissingStoreSettingError extends Error {
  constructor(readonly key: string) {
    super(`Missing or invalid public store setting "${key}".`);
    this.name = 'MissingStoreSettingError';
  }
}

export type SettingsMap = ReadonlyMap<string, Json>;

export function toSettingsMap(rows: readonly Tables<'store_settings'>[]): SettingsMap {
  return new Map(rows.filter((row) => row.is_public).map((row) => [row.key, row.value]));
}

function readSetting<TSchema extends z.ZodType>(
  settings: SettingsMap,
  key: string,
  schema: TSchema,
): z.infer<TSchema> {
  const parsed = schema.safeParse(settings.get(key));
  if (!parsed.success) throw new MissingStoreSettingError(key);
  return parsed.data;
}

/** An absent optional key takes the fallback; a present but malformed one is still an error. */
function readOptionalSetting<TSchema extends z.ZodType>(
  settings: SettingsMap,
  key: string,
  schema: TSchema,
  fallback: z.infer<TSchema>,
): z.infer<TSchema> {
  return settings.has(key) ? readSetting(settings, key, schema) : fallback;
}

const storeFields = storeSettingsSchema.shape;

export function toStoreSettings(settings: SettingsMap): StoreSettings {
  const keys = storeSettingKeys;
  return {
    name: readSetting(settings, keys.storeName, storeFields.name),
    slogan: readSetting(settings, keys.slogan, storeFields.slogan),
    domain: readSetting(settings, keys.domain, storeFields.domain),
    legal: readOptionalSetting(settings, keys.legal, storeFields.legal, {
      companyName: null,
      cnpj: null,
      address: null,
    }),
    contact: readOptionalSetting(settings, keys.contact, storeFields.contact, {
      email: null,
      phone: null,
      whatsapp: null,
      businessHours: null,
    }),
    socialLinks: readOptionalSetting(settings, keys.socialLinks, storeFields.socialLinks, []),
    topBarMessages: readOptionalSetting(
      settings,
      keys.topBarMessages,
      storeFields.topBarMessages,
      [],
    ),
    installments: {
      maxInstallments: readOptionalSetting(
        settings,
        keys.maximumInstallments,
        storeFields.installments.shape.maxInstallments,
        1,
      ),
      minInstallmentInCents: readOptionalSetting(
        settings,
        keys.minimumInstallmentCents,
        storeFields.installments.shape.minInstallmentInCents,
        0,
      ),
    },
    pixDiscountPercentage: readOptionalSetting(
      settings,
      keys.pixDiscountPercentage,
      storeFields.pixDiscountPercentage,
      0,
    ),
    freeShipping: {
      enabled: readOptionalSetting(
        settings,
        keys.freeShippingEnabled,
        storeFields.freeShipping.shape.enabled,
        false,
      ),
      minimumOrderInCents: readOptionalSetting(
        settings,
        keys.freeShippingMinimumCents,
        storeFields.freeShipping.shape.minimumOrderInCents,
        0,
      ),
    },
    paymentBadges: readOptionalSetting(settings, keys.paymentBadges, storeFields.paymentBadges, []),
    demoNotice: readOptionalSetting(settings, keys.demoNotice, storeFields.demoNotice, null),
    newsletterEnabled: readOptionalSetting(
      settings,
      keys.newsletterEnabled,
      storeFields.newsletterEnabled,
      false,
    ),
    whatsAppOrder: readOptionalSetting(settings, keys.whatsAppOrder, storeFields.whatsAppOrder, {
      enabled: false,
      greeting: null,
      paymentMethods: [],
    }),
  };
}

export const toNavigation = (settings: SettingsMap) =>
  readSetting(settings, storeSettingKeys.navigation, navigationSchema);

export const toFaq = (settings: SettingsMap) =>
  readOptionalSetting(settings, storeSettingKeys.faq, z.array(faqItemSchema), []);

export const toBenefits = (settings: SettingsMap) =>
  readOptionalSetting(settings, storeSettingKeys.benefits, z.array(benefitSchema), []);

const bannerSettingsSchema = z
  .object({ productImage: z.string().nullable().optional(), imageAlt: z.string().optional() })
  .catch({});

export function toBanner(row: Tables<'banners'>): Banner | null {
  const action = bannerActionSchema.safeParse({ type: row.action_type, target: row.action_target ?? '' });
  const placement = z.enum(['hero', 'secondary']).safeParse(row.placement);
  if (!action.success || !placement.success) return null;
  const settings = bannerSettingsSchema.parse(row.settings);
  return {
    id: row.id,
    placement: placement.data,
    title: row.title ?? row.name,
    subtitle: row.subtitle,
    desktopImage: row.desktop_image_url,
    mobileImage: row.mobile_image_url,
    productImage: settings.productImage ?? null,
    imageAlt: settings.imageAlt ?? row.title ?? row.name,
    buttonLabel: row.button_label ?? 'CONFIRA',
    action: action.data,
    position: Math.max(1, row.position),
    active: row.active,
    startsAt: row.starts_at,
    endsAt: row.expires_at,
  };
}

const sectionSettingsSchema = z
  .object({
    productSource: productSourceSchema.optional().catch(undefined),
    filter: z.enum(['featured', 'new_release', 'best_seller', 'on_sale']).optional().catch(undefined),
    limit: z.number().int().optional().catch(undefined),
    viewAllHref: z.string().nullable().optional().catch(undefined),
    description: z.string().optional().catch(undefined),
    buttonLabel: z.string().optional().catch(undefined),
    href: z.string().optional().catch(undefined),
  })
  .catch({});

type SectionSettings = z.infer<typeof sectionSettingsSchema>;

/** Database section types (as stored by the admin) mapped to the domain union. */
const sectionTypeAliases: Readonly<Record<string, HomeSection['type']>> = {
  hero: 'hero',
  benefits: 'benefits',
  banners: 'secondary_banners',
  secondary_banners: 'secondary_banners',
  product_carousel: 'product_shelf',
  product_shelf: 'product_shelf',
  brands: 'brands',
  partners_cta: 'partners_cta',
};

function toProductSource(settings: SectionSettings): ProductSource | undefined {
  if (settings.productSource) return settings.productSource;
  switch (settings.filter) {
    case 'featured':
      return { type: 'flag', flag: 'featured' };
    case 'new_release':
      return { type: 'flag', flag: 'newRelease' };
    case 'best_seller':
      return { type: 'flag', flag: 'bestSeller' };
    case 'on_sale':
      return { type: 'on_sale' };
    default:
      return undefined;
  }
}

/**
 * Builds the discriminated union from columns + settings jsonb. Rows with a type the storefront
 * does not render (e.g. "newsletter", which lives in the footer) or invalid settings are skipped.
 */
export function toHomeSection(row: Tables<'home_sections'>): HomeSection | null {
  const type = sectionTypeAliases[row.section_type];
  if (!type) return null;
  const settings = sectionSettingsSchema.parse(row.settings);
  const parsed = homeSectionSchema.safeParse({
    id: row.id,
    type,
    position: Math.max(1, row.position),
    enabled: row.active,
    title: row.title ?? undefined,
    productSource: toProductSource(settings),
    limit: settings.limit ?? 10,
    viewAllHref: settings.viewAllHref ?? null,
    description: settings.description ?? row.subtitle ?? undefined,
    buttonLabel: settings.buttonLabel,
    href: settings.href,
  });
  return parsed.success ? parsed.data : null;
}

/** Rows are guarded by CHECK constraints; a row that still fails is skipped, never shown broken. */
export function toWhatsAppChannel(row: Tables<'whatsapp_channels'>): WhatsAppChannel | null {
  const parsed = whatsAppChannelSchema.safeParse({
    id: row.id,
    label: row.label,
    phoneNumber: row.phone_number,
    active: row.active,
    position: Math.max(1, row.position),
  });
  return parsed.success ? parsed.data : null;
}

const SECTION_HEADING_PREFIX = '## ';

type InstitutionalSection = InstitutionalPage['sections'][number];

/**
 * Reads the markdown the institutional seed writes: a `## ` line opens a section and blank lines
 * separate paragraphs. Text before the first heading forms an untitled opening section.
 */
function toInstitutionalSections(content: string): InstitutionalSection[] {
  const sections: InstitutionalSection[] = [];
  const blocks = content
    .split(/\r?\n\s*\r?\n/)
    .map((block) => block.trim())
    .filter(Boolean);
  for (const block of blocks) {
    if (block.startsWith(SECTION_HEADING_PREFIX)) {
      const [headingLine = '', ...rest] = block.split(/\r?\n/);
      const paragraph = rest.join('\n').trim();
      sections.push({
        heading: headingLine.slice(SECTION_HEADING_PREFIX.length).trim(),
        paragraphs: paragraph ? [paragraph] : [],
      });
      continue;
    }
    const current = sections.at(-1);
    if (current) current.paragraphs.push(block);
    else sections.push({ heading: null, paragraphs: [block] });
  }
  return sections;
}

export function toInstitutionalPage(row: Tables<'institutional_pages'>): InstitutionalPage {
  return {
    slug: row.slug,
    title: row.title,
    summary: row.seo_description ?? row.title,
    sections: toInstitutionalSections(row.content),
    requiresLegalReview: row.published_at === null,
    updatedAt: row.updated_at,
  };
}
