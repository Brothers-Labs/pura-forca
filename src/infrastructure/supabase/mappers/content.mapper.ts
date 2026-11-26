import { z } from 'zod';

import {
  bannerActionSchema,
  benefitSchema,
  homeSectionSchema,
  productSourceSchema,
  type Banner,
  type HomeSection,
} from '@/features/home/models/home.schema';
import {
  faqItemSchema,
  navigationSchema,
  storeSettingsSchema,
  type InstitutionalPage,
  type StoreSettings,
} from '@/features/store/models/store-settings.schema';
import type { Json, Tables } from '@/shared/types/database.types';

/**
 * Contract for the key/value `store_settings` table (rows with is_public = true).
 * Documented in docs/SUPABASE_INTEGRATION.md; missing keys surface as configuration errors.
 */
export const storeSettingKeys = {
  storefront: 'storefront',
  navigation: 'navigation',
  faq: 'faq',
  benefits: 'home.benefits',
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

function readSetting<TSchema extends z.ZodType>(settings: SettingsMap, key: string, schema: TSchema): z.infer<TSchema> {
  const parsed = schema.safeParse(settings.get(key));
  if (!parsed.success) throw new MissingStoreSettingError(key);
  return parsed.data;
}

export const toStoreSettings = (settings: SettingsMap): StoreSettings =>
  readSetting(settings, storeSettingKeys.storefront, storeSettingsSchema);

export const toNavigation = (settings: SettingsMap) =>
  readSetting(settings, storeSettingKeys.navigation, navigationSchema);

export const toFaq = (settings: SettingsMap) =>
  settings.has(storeSettingKeys.faq) ? readSetting(settings, storeSettingKeys.faq, z.array(faqItemSchema)) : [];

export const toBenefits = (settings: SettingsMap) =>
  settings.has(storeSettingKeys.benefits) ? readSetting(settings, storeSettingKeys.benefits, z.array(benefitSchema)) : [];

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
    productSource: productSourceSchema.optional(),
    limit: z.number().int().optional(),
    viewAllHref: z.string().nullable().optional(),
    description: z.string().optional(),
    buttonLabel: z.string().optional(),
    href: z.string().optional(),
  })
  .catch({});

/** Builds the discriminated union from columns + settings jsonb; invalid rows are skipped. */
export function toHomeSection(row: Tables<'home_sections'>): HomeSection | null {
  const settings = sectionSettingsSchema.parse(row.settings);
  const parsed = homeSectionSchema.safeParse({
    id: row.id,
    type: row.section_type,
    position: Math.max(1, row.position),
    enabled: row.active,
    title: row.title ?? undefined,
    productSource: settings.productSource,
    limit: settings.limit ?? 10,
    viewAllHref: settings.viewAllHref ?? null,
    description: settings.description ?? row.subtitle ?? undefined,
    buttonLabel: settings.buttonLabel,
    href: settings.href,
  });
  return parsed.success ? parsed.data : null;
}

export function toInstitutionalPage(row: Tables<'institutional_pages'>): InstitutionalPage {
  const paragraphs = row.content
    .split(/\r?\n\s*\r?\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  return {
    slug: row.slug,
    title: row.title,
    summary: row.seo_description ?? row.title,
    sections: [{ heading: null, paragraphs }],
    requiresLegalReview: row.published_at === null,
    updatedAt: row.updated_at,
  };
}
