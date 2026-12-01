import type { StoreRepository } from '../repositories/store.repository';
import { whatsAppChannelSchema, type WhatsAppChannel } from '../models/store-settings.schema';
import { createStoreService } from './store.service';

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

function createServiceWith(channels: readonly WhatsAppChannel[]) {
  const unused = () => Promise.reject(new Error('Not used in this test.'));
  const repository: StoreRepository = {
    getSettings: unused,
    getNavigation: unused,
    listFaq: unused,
    getInstitutionalPage: unused,
    listInstitutionalPageSlugs: unused,
    subscribeNewsletter: unused,
    listWhatsAppChannels: async () => channels,
  };
  return createStoreService(repository);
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
