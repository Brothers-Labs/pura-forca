import { z } from 'zod';

import { AppError } from '@/core/errors/app-error';

import type { StoreRepository } from '../repositories/store.repository';

const newsletterEmailSchema = z.email('Informe um e-mail válido.');

export type StoreService = StoreRepository;

export function createStoreService(repository: StoreRepository): StoreService {
  return {
    getSettings: () => repository.getSettings(),
    getNavigation: () => repository.getNavigation(),
    listFaq: () => repository.listFaq(),
    getInstitutionalPage: (slug) => repository.getInstitutionalPage(slug),
    listInstitutionalPageSlugs: () => repository.listInstitutionalPageSlugs(),
    subscribeNewsletter: async (email) => {
      const parsed = newsletterEmailSchema.safeParse(email.trim());
      if (!parsed.success) throw new AppError('VALIDATION_FAILED', 'Informe um e-mail válido.');
      await repository.subscribeNewsletter(parsed.data.toLowerCase());
    },
    listWhatsAppChannels: async () => {
      const channels = await repository.listWhatsAppChannels();
      return channels
        .filter((channel) => channel.active)
        .sort((first, second) => first.position - second.position);
    },
  };
}
