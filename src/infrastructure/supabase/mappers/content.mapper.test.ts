import type { Json, Tables } from '@/shared/types/database.types';

import {
  MissingStoreSettingError,
  toHomeSection,
  toInstitutionalPage,
  toNavigation,
  toSettingsMap,
  toStoreSettings,
  toWhatsAppChannel,
} from './content.mapper';

const timestamp = '2026-11-26T12:00:00+00:00';

function setting(key: string, value: Json, isPublic = true): Tables<'store_settings'> {
  return { key, value, is_public: isPublic, description: null, updated_at: timestamp };
}

/** Mirrors the public rows currently stored in the remote project. */
const remoteSettings = [
  setting('store_name', 'Pura Força Suplementos'),
  setting('slogan', 'Produtos originais direto de fábrica'),
  setting('domain', 'puraforca.com.br'),
  setting('currency', 'BRL'),
  setting('checkout_enabled', false),
  setting('free_shipping_enabled', false),
  setting('free_shipping_minimum_cents', 29900),
  setting('maximum_installments', 12),
];

function section(overrides: Partial<Tables<'home_sections'>>): Tables<'home_sections'> {
  return {
    id: 'section-1',
    section_key: 'key',
    section_type: 'hero',
    title: null,
    subtitle: null,
    position: 1,
    active: true,
    settings: {},
    created_at: timestamp,
    updated_at: timestamp,
    ...overrides,
  };
}

describe('toStoreSettings', () => {
  it('maps the flat keys stored in the database', () => {
    const settings = toStoreSettings(toSettingsMap(remoteSettings));

    expect(settings).toMatchObject({
      name: 'Pura Força Suplementos',
      slogan: 'Produtos originais direto de fábrica',
      domain: 'puraforca.com.br',
      installments: { maxInstallments: 12, minInstallmentInCents: 0 },
      freeShipping: { enabled: false, minimumOrderInCents: 29900 },
    });
  });

  it('uses neutral values for absent optional keys instead of inventing data', () => {
    const settings = toStoreSettings(toSettingsMap(remoteSettings));

    expect(settings.legal).toEqual({ companyName: null, cnpj: null, address: null });
    expect(settings.contact.email).toBeNull();
    expect(settings.socialLinks).toEqual([]);
    expect(settings.topBarMessages).toEqual([]);
    expect(settings.pixDiscountPercentage).toBe(0);
    expect(settings.newsletterEnabled).toBe(false);
    expect(settings.whatsAppOrder).toEqual({ enabled: false, greeting: null, paymentMethods: [] });
  });

  it('maps the WhatsApp order key', () => {
    const whatsAppOrder = {
      enabled: true,
      greeting: 'Olá! Você está no canal exclusivo da loja.',
      paymentMethods: ['Pix', 'Link de pagamento'],
    };
    const rows = [...remoteSettings, setting('whatsapp_order', whatsAppOrder)];

    expect(toStoreSettings(toSettingsMap(rows)).whatsAppOrder).toEqual(whatsAppOrder);
  });

  it('accepts a WhatsApp order key saved before the greeting and payment methods existed', () => {
    const legacy = {
      enabled: true,
      highlights: { discount: 'Desconto exclusivo', delivery: null, specialConditions: null },
    };
    const rows = [...remoteSettings, setting('whatsapp_order', legacy)];

    expect(toStoreSettings(toSettingsMap(rows)).whatsAppOrder).toEqual({
      enabled: true,
      greeting: null,
      paymentMethods: [],
    });
  });

  it('ignores rows that are not public', () => {
    const rows = [
      ...remoteSettings.filter((row) => row.key !== 'slogan'),
      setting('slogan', 'Interno', false),
    ];

    expect(() => toStoreSettings(toSettingsMap(rows))).toThrow(MissingStoreSettingError);
  });

  it('rejects a present but malformed optional key', () => {
    const rows = [...remoteSettings, setting('pix_discount_percentage', 'cinco')];

    expect(() => toStoreSettings(toSettingsMap(rows))).toThrow(
      new MissingStoreSettingError('pix_discount_percentage'),
    );
  });
});

describe('toWhatsAppChannel', () => {
  const row: Tables<'whatsapp_channels'> = {
    id: 'channel-1',
    label: 'Equipe de vendas',
    phone_number: '5547999658995',
    active: true,
    position: 1,
    created_at: timestamp,
    updated_at: timestamp,
  };

  it('maps a database row to the domain channel', () => {
    expect(toWhatsAppChannel(row)).toEqual({
      id: 'channel-1',
      label: 'Equipe de vendas',
      phoneNumber: '5547999658995',
      active: true,
      position: 1,
    });
  });

  it('skips a row with an invalid phone number', () => {
    expect(toWhatsAppChannel({ ...row, phone_number: '99965-8995' })).toBeNull();
  });
});

describe('toNavigation', () => {
  it('requires the navigation key', () => {
    expect(() => toNavigation(toSettingsMap(remoteSettings))).toThrow(
      new MissingStoreSettingError('navigation'),
    );
  });
});

describe('toHomeSection', () => {
  it('maps a product carousel filter to a product shelf source', () => {
    const shelf = toHomeSection(
      section({
        section_type: 'product_carousel',
        title: 'Lançamentos',
        position: 4,
        settings: { limit: 10, filter: 'new_release' },
      }),
    );

    expect(shelf).toEqual({
      id: 'section-1',
      type: 'product_shelf',
      position: 4,
      enabled: true,
      title: 'Lançamentos',
      productSource: { type: 'flag', flag: 'newRelease' },
      limit: 10,
      viewAllHref: null,
    });
  });

  it('maps the banners section to secondary banners', () => {
    expect(toHomeSection(section({ section_type: 'banners', settings: { columns: 2 } }))?.type).toBe(
      'secondary_banners',
    );
  });

  it('skips section types the storefront does not render', () => {
    expect(toHomeSection(section({ section_type: 'newsletter', title: 'Receba' }))).toBeNull();
  });

  it('skips a product shelf without a product source', () => {
    expect(
      toHomeSection(section({ section_type: 'product_carousel', title: 'Vitrine', settings: {} })),
    ).toBeNull();
  });
});

describe('toInstitutionalPage', () => {
  function page(content: string, publishedAt: string | null = timestamp): Tables<'institutional_pages'> {
    return {
      id: 'page_1',
      slug: 'trocas-e-devolucoes',
      title: 'Trocas e devoluções',
      content,
      content_format: 'markdown',
      seo_title: null,
      seo_description: 'Como trocar.',
      active: true,
      published_at: publishedAt,
      created_at: timestamp,
      updated_at: timestamp,
    };
  }

  it('reads "## " lines as section headings and blank lines as paragraph breaks', () => {
    const result = toInstitutionalPage(
      page('Abertura.\n\n## 1. Arrependimento\n\nSete dias.\n\nLacre intacto.\n\n## 2. Defeito\nTrinta dias.'),
    );
    expect(result.sections).toEqual([
      { heading: null, paragraphs: ['Abertura.'] },
      { heading: '1. Arrependimento', paragraphs: ['Sete dias.', 'Lacre intacto.'] },
      { heading: '2. Defeito', paragraphs: ['Trinta dias.'] },
    ]);
    expect(result.summary).toBe('Como trocar.');
    expect(result.requiresLegalReview).toBe(false);
  });

  it('keeps plain text as a single untitled section', () => {
    expect(toInstitutionalPage(page('Um.\r\n\r\nDois.', null))).toMatchObject({
      sections: [{ heading: null, paragraphs: ['Um.', 'Dois.'] }],
      requiresLegalReview: true,
    });
  });
});
