import storeSettingsSeed from '@/mocks/data/store-settings.json';

import type { StoreRepository } from '../repositories/store.repository';
import {
  storeSettingsSchema,
  whatsAppChannelSchema,
  type StoreSettings,
  type WhatsAppChannel,
} from '../models/store-settings.schema';
import { createStoreService, hideUnavailableOffers, type OfferCapabilities } from './store.service';

const ALL_OFFERS: OfferCapabilities = { onlineCheckout: true, shippingQuotes: true };
const WHATSAPP_ONLY: OfferCapabilities = { onlineCheckout: false, shippingQuotes: false };

const settings: StoreSettings = storeSettingsSchema.parse(storeSettingsSeed);

function buildChannel(overrides: Partial<WhatsAppChannel>): WhatsAppChannel {
  return {
    id: 'channel',
    label: 'Equipe de vendas',
    phoneNumber: '5547999658995',
    active: true,
    position: 1,
    ...overrides,
  };
}

function createServiceWith(
  channels: readonly WhatsAppChannel[],
  capabilities: OfferCapabilities = ALL_OFFERS,
) {
  const unused = () => Promise.reject(new Error('Not used in this test.'));
  const repository: StoreRepository = {
    getSettings: async () => settings,
    getNavigation: unused,
    listFaq: unused,
    getInstitutionalPage: unused,
    listInstitutionalPageSlugs: unused,
    subscribeNewsletter: unused,
    listWhatsAppChannels: async () => channels,
  };
  return createStoreService(repository, capabilities);
}

describe('listWhatsAppChannels', () => {
  it('returns only active channels ordered by position', async () => {
    const service = createServiceWith([
      buildChannel({ id: 'second', position: 2 }),
      buildChannel({ id: 'inactive', position: 1, active: false }),
      buildChannel({ id: 'first', position: 1 }),
    ]);

    const channels = await service.listWhatsAppChannels();

    expect(channels.map((channel) => channel.id)).toEqual(['first', 'second']);
  });
});

describe('whatsAppChannelSchema', () => {
  it('normalizes a formatted number to the digits wa.me expects', () => {
    const channel = whatsAppChannelSchema.parse(
      buildChannel({ phoneNumber: '+55 (47) 99965-8995' }),
    );

    expect(channel.phoneNumber).toBe('5547999658995');
  });

  it.each(['47999658995', '0047999658995', '', '5547'])(
    'rejects "%s" without country code',
    (phoneNumber) => {
      expect(whatsAppChannelSchema.safeParse(buildChannel({ phoneNumber })).success).toBe(false);
    },
  );

  it('rejects an empty label', () => {
    expect(whatsAppChannelSchema.safeParse(buildChannel({ label: '   ' })).success).toBe(false);
  });
});

describe('hideUnavailableOffers', () => {
  it('keeps every offer while the store sells online', () => {
    expect(hideUnavailableOffers(settings, ALL_OFFERS)).toBe(settings);
  });

  it('hides installments, the Pix discount and payment badges without online checkout', () => {
    const visible = hideUnavailableOffers(settings, {
      onlineCheckout: false,
      shippingQuotes: true,
    });

    expect(visible.installments).toEqual({ ...settings.installments, maxInstallments: 1 });
    expect(visible.pixDiscountPercentage).toBe(0);
    expect(visible.paymentBadges).toEqual([]);
    expect(visible.topBarMessages.map((message) => message.icon)).toEqual(['original', 'delivery']);
  });

  it('hides the free shipping message without shipping quotes', () => {
    const visible = hideUnavailableOffers(settings, {
      onlineCheckout: true,
      shippingQuotes: false,
    });

    expect(visible.topBarMessages.map((message) => message.icon)).toEqual([
      'original',
      'installments',
    ]);
    expect(visible.paymentBadges).toEqual(settings.paymentBadges);
  });

  it('keeps the settings that do not promise a checkout condition', () => {
    const visible = hideUnavailableOffers(settings, WHATSAPP_ONLY);

    expect(visible.topBarMessages.map((message) => message.id)).toEqual(['topbar_original']);
    expect(visible.whatsAppOrder).toEqual(settings.whatsAppOrder);
    expect(visible.freeShipping).toEqual(settings.freeShipping);
    expect(visible.installments.minInstallmentInCents).toBe(
      settings.installments.minInstallmentInCents,
    );
  });
});

describe('getSettings', () => {
  it('serves the settings without the offers the store cannot honour', async () => {
    const service = createServiceWith([], WHATSAPP_ONLY);

    const visible = await service.getSettings();

    expect(visible.paymentBadges).toEqual([]);
    expect(visible.installments.maxInstallments).toBe(1);
  });
});
