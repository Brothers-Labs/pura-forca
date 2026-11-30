import { AppError } from '@/core/errors/app-error';
import type { HomeContent, HomeRepository } from '@/features/home/repositories/home.repository';
import { composeHomeContent } from '@/features/home/utils/home-content';
import type { StoreRepository } from '@/features/store/repositories/store.repository';
import { toBrand } from '@/infrastructure/supabase/mappers/catalog.mapper';
import {
  MissingStoreSettingError,
  toBanner,
  toBenefits,
  toFaq,
  toHomeSection,
  toInstitutionalPage,
  toNavigation,
  toSettingsMap,
  toStoreSettings,
  toWhatsAppChannel,
  type SettingsMap,
} from '@/infrastructure/supabase/mappers/content.mapper';
import type { PuraForcaSupabaseClient } from '@/infrastructure/supabase/supabase-client';
import { toAppErrorFromPostgrest, unwrap } from '@/infrastructure/supabase/supabase-errors';

import type { SupabaseProductRepository } from './supabase-catalog.repositories';

async function loadPublicSettings(client: PuraForcaSupabaseClient): Promise<SettingsMap> {
  const rows = unwrap(await client.from('store_settings').select('*').eq('is_public', true));
  return toSettingsMap(rows);
}

/** Misconfiguration is reported explicitly: there is no silent fallback to demo data. */
function withSettingsError<TResult>(read: () => TResult): TResult {
  try {
    return read();
  } catch (error) {
    if (error instanceof MissingStoreSettingError) {
      throw new AppError('INVALID_RESPONSE', 'Configuração da loja incompleta. Contate o suporte.', {
        details: { missingKey: error.key },
      });
    }
    throw error;
  }
}

export class SupabaseStoreRepository implements StoreRepository {
  constructor(private readonly client: PuraForcaSupabaseClient) {}

  async getSettings() {
    const settings = await loadPublicSettings(this.client);
    return withSettingsError(() => toStoreSettings(settings));
  }

  async getNavigation() {
    const settings = await loadPublicSettings(this.client);
    return withSettingsError(() => toNavigation(settings));
  }

  async listFaq() {
    const settings = await loadPublicSettings(this.client);
    return withSettingsError(() => toFaq(settings)).sort((a, b) => a.position - b.position);
  }

  async getInstitutionalPage(slug: string) {
    const row = unwrap(
      await this.client.from('institutional_pages').select('*').eq('slug', slug).eq('active', true).maybeSingle(),
    );
    return toInstitutionalPage(row);
  }

  async listInstitutionalPageSlugs() {
    const rows = unwrap(
      await this.client.from('institutional_pages').select('slug').eq('active', true).order('slug'),
    );
    return rows.map((row) => row.slug);
  }

  async subscribeNewsletter(email: string) {
    const { error } = await this.client.from('newsletter_subscriptions').insert({ email });
    // A repeated subscription is not an error for the customer.
    if (error && error.code !== '23505') throw toAppErrorFromPostgrest(error);
  }

  async listWhatsAppChannels() {
    const rows = unwrap(
      await this.client.from('whatsapp_channels').select('*').eq('active', true).order('position'),
    );
    return rows.flatMap((row) => toWhatsAppChannel(row) ?? []);
  }
}

export class SupabaseHomeRepository implements HomeRepository {
  constructor(
    private readonly client: PuraForcaSupabaseClient,
    private readonly products: SupabaseProductRepository,
  ) {}

  async getHomeContent(): Promise<HomeContent> {
    const [sectionRows, bannerRows, brandRows, settings, products] = await Promise.all([
      this.client.from('home_sections').select('*').order('position').then(unwrap),
      this.client.from('banners').select('*').order('position').then(unwrap),
      this.client.from('brands').select('*').eq('active', true).order('name').then(unwrap),
      loadPublicSettings(this.client),
      this.products.loadActiveProducts(),
    ]);
    return composeHomeContent({
      sections: sectionRows.flatMap((row) => toHomeSection(row) ?? []),
      banners: bannerRows.flatMap((row) => toBanner(row) ?? []),
      benefits: withSettingsError(() => toBenefits(settings)),
      brands: brandRows.map((row, index) => toBrand(row, index + 1)),
      products,
      now: new Date(),
    });
  }
}
