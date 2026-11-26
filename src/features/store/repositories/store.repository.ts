import type {
  FaqItem,
  InstitutionalPage,
  Navigation,
  StoreSettings,
} from '../models/store-settings.schema';

export interface StoreRepository {
  getSettings(): Promise<StoreSettings>;
  getNavigation(): Promise<Navigation>;
  listFaq(): Promise<readonly FaqItem[]>;
  getInstitutionalPage(slug: string): Promise<InstitutionalPage>;
  /** Slugs of the published institutional pages, used to prerender one page per slug. */
  listInstitutionalPageSlugs(): Promise<readonly string[]>;
  subscribeNewsletter(email: string): Promise<void>;
}
