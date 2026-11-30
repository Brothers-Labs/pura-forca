import { AppError } from '@/core/errors/app-error';
import type { StoreRepository } from '@/features/store/repositories/store.repository';
import { nowIso } from '@/shared/utils/date';

import type { MockDatabase } from './mock-database';
import type { MockRuntime } from './mock-runtime';

export class MockStoreRepository implements StoreRepository {
  constructor(
    private readonly database: MockDatabase,
    private readonly runtime: MockRuntime,
  ) {}

  async getSettings() {
    await this.runtime.delay();
    return this.database.read('storeSettings');
  }

  async getNavigation() {
    await this.runtime.delay();
    return this.database.read('navigation');
  }

  async listFaq() {
    await this.runtime.delay();
    const faq = await this.database.read('faq');
    return [...faq].sort((a, b) => a.position - b.position);
  }

  async getInstitutionalPage(slug: string) {
    await this.runtime.delay();
    const pages = await this.database.read('institutionalPages');
    const page = pages.find((item) => item.slug === slug);
    if (!page) throw new AppError('NOT_FOUND', 'Página não encontrada.');
    return page;
  }

  async listInstitutionalPageSlugs() {
    await this.runtime.delay();
    const pages = await this.database.read('institutionalPages');
    return pages.map((page) => page.slug);
  }

  async subscribeNewsletter(email: string) {
    await this.runtime.delay();
    const normalizedEmail = email.trim().toLowerCase();
    await this.database.update('newsletterSubscriptions', (subscriptions) =>
      subscriptions.some((subscription) => subscription.email === normalizedEmail)
        ? subscriptions
        : [...subscriptions, { email: normalizedEmail, consent: true, subscribedAt: nowIso() }],
    );
  }

  async listWhatsAppChannels() {
    await this.runtime.delay();
    return this.database.read('whatsAppChannels');
  }
}
