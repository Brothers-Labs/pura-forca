import type {
  FaqItem,
  InstitutionalPage,
  Navigation,
  StoreSettings,
  WhatsAppChannel,
} from '../models/store-settings.schema';

export interface StoreRepository {
  getSettings(): Promise<StoreSettings>;
  getNavigation(): Promise<Navigation>;
  listFaq(): Promise<readonly FaqItem[]>;
  getInstitutionalPage(slug: string): Promise<InstitutionalPage>;
  /** Slugs of the published institutional pages, used to prerender one page per slug. */
  listInstitutionalPageSlugs(): Promise<readonly string[]>;
  subscribeNewsletter(email: string): Promise<void>;
  /** Public sales channels; implementations may return inactive ones, the service filters them. */
  listWhatsAppChannels(): Promise<readonly WhatsAppChannel[]>;
}
