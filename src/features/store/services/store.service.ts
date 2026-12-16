import { z } from 'zod';

import type { BackendCapabilities } from '@/core/config/backend-capabilities';
import { AppError } from '@/core/errors/app-error';

import type { StoreSettings, TopBarIcon } from '../models/store-settings.schema';
import type { StoreRepository } from '../repositories/store.repository';

const newsletterEmailSchema = z.email('Informe um e-mail válido.');

export type StoreService = StoreRepository;

type OfferCapability = 'onlineCheckout' | 'shippingQuotes';
export type OfferCapabilities = Pick<BackendCapabilities, OfferCapability>;

/** Top bar messages that announce a checkout condition: free shipping and card installments. */
const TOP_BAR_OFFER_REQUIREMENTS: Readonly<Partial<Record<TopBarIcon, OfferCapability>>> = {
  delivery: 'shippingQuotes',
  installments: 'onlineCheckout',
};

/**
 * Hides the offers the store cannot honour yet instead of deleting them, so they come back with
 * their capability: installments, the Pix discount and the payment badges need the online
 * checkout, and the free shipping message needs shipping quotes.
 */
export function hideUnavailableOffers(
  settings: StoreSettings,
  capabilities: OfferCapabilities,
): StoreSettings {
  if (capabilities.onlineCheckout && capabilities.shippingQuotes) return settings;
  const { onlineCheckout } = capabilities;
  return {
    ...settings,
    topBarMessages: settings.topBarMessages.filter((message) => {
      const requirement = TOP_BAR_OFFER_REQUIREMENTS[message.icon];
      return requirement === undefined || capabilities[requirement];
    }),
    installments: onlineCheckout
      ? settings.installments
      : { ...settings.installments, maxInstallments: 1 },
    pixDiscountPercentage: onlineCheckout ? settings.pixDiscountPercentage : 0,
    paymentBadges: onlineCheckout ? settings.paymentBadges : [],
  };
}

export function createStoreService(
  repository: StoreRepository,
  capabilities: OfferCapabilities,
): StoreService {
  return {
    getSettings: async () => hideUnavailableOffers(await repository.getSettings(), capabilities),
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
