import { env } from '@/core/config/env';
import { createDependencies, type Dependencies } from '@/core/providers/dependencies';
import { useAuthStore } from '@/features/auth/store/auth.store';
import type { CartItem } from '@/features/cart/models/cart.types';
import type { CheckoutRequestInput } from '@/features/checkout/models/checkout.schema';
import type { Product } from '@/features/products/models/product.schema';
import { mockScenarios } from '@/infrastructure/repositories/mock/mock-runtime';

import { createMemoryStorage } from '@/core/storage/memory-storage';

const DEMO_PASSWORD = 'Demo@1234';

function toCartItem(product: Product, quantity: number): CartItem {
  return {
    id: product.id,
    productId: product.id,
    variantId: null,
    slug: product.slug,
    sku: product.sku,
    name: product.name,
    variantName: null,
    brandName: product.brandName,
    imageUrl: null,
    categoryId: product.categoryId,
    manufacturerId: product.manufacturerId,
    unitPriceInCents: product.pricing.priceInCents,
    compareAtPriceInCents: product.pricing.compareAtPriceInCents,
    quantity,
    maxQuantity: product.inventory.availableQuantity,
    addedAt: new Date().toISOString(),
  };
}

function buildCheckoutRequest(overrides: Partial<CheckoutRequestInput> = {}): CheckoutRequestInput {
  return {
    customer: {
      name: 'Cliente Teste',
      email: 'cliente.teste@example.com',
      phone: '(11) 99999-0000',
      cpf: '529.982.247-25',
    },
    customerId: null,
    shippingAddress: {
      recipientName: 'Cliente Teste',
      postalCode: '01310-100',
      street: 'Avenida Paulista',
      number: '1000',
      complement: '',
      neighborhood: 'Bela Vista',
      city: 'São Paulo',
      state: 'SP',
    },
    shippingOptionId: 'shipping_standard',
    items: [{ productId: 'prd_001', variantId: null, quantity: 2 }],
    couponCode: null,
    payment: { method: 'pix', installments: 1, card: null },
    partnerReferral: null,
    idempotencyKey: `test-${Math.random().toString(36).slice(2, 12)}`,
    ...overrides,
  };
}

describe('mock commerce flows', () => {
  let dependencies: Dependencies;

  beforeEach(() => {
    useAuthStore.setState({ session: null });
    dependencies = createDependencies({ ...env, mockLatencyInMs: 0 }, createMemoryStorage());
  });

  it('searches and filters the catalog through the repository', async () => {
    const search = await dependencies.products.list({ search: 'creatina' });
    expect(search.data.length).toBeGreaterThan(0);
    expect(search.data.every((product) => /creatina/i.test(product.name))).toBe(true);

    const category = await dependencies.products.list({
      categorySlug: 'whey-protein',
      pageSize: 2,
    });
    expect(category.data).toHaveLength(2);
    expect(category.pagination.totalItems).toBeGreaterThan(2);
  });

  it('simulates network failures on demand', async () => {
    await expect(
      dependencies.products.list({ search: mockScenarios.networkFailureSearchTerm }),
    ).rejects.toMatchObject({ code: 'NETWORK_UNAVAILABLE' });
  });

  it('loads product details with variants and related products', async () => {
    const product = await dependencies.products.getBySlug(
      'creatine-action-gummy-creatina-em-gomas-60-unidades',
    );
    expect(product.variants.length).toBeGreaterThan(0);
    expect(product.brandName).toBe('Essential Nutrition');
    const related = await dependencies.products.listRelated(product.id);
    expect(related.some((item) => item.id === product.id)).toBe(false);
    await expect(dependencies.products.getBySlug('inexistente')).rejects.toMatchObject({
      code: 'PRODUCT_NOT_FOUND',
    });
  });

  it('validates coupons against the cart', async () => {
    const creatine = await dependencies.products.getBySlug('crealift-creatina-creapure-300g');
    const cart = [toCartItem(creatine, 1)];
    const valid = await dependencies.coupons.validate('creatina20', cart, 'site');
    expect(valid).toMatchObject({ valid: true, discountInCents: 2000 });

    // The WhatsApp channel coupon is shared in lowercase; codes are normalized before lookup.
    const whatsApp = await dependencies.coupons.validate('whatsapp-amigos', cart, 'whatsapp');
    expect(whatsApp).toMatchObject({ valid: true, discountInCents: 3200 });

    const whatsAppOnSite = await dependencies.coupons.validate('WHATSAPP-AMIGOS', cart, 'site');
    expect(whatsAppOnSite).toMatchObject({
      valid: false,
      reason: 'sales_channel_not_allowed',
      message: 'Este cupom é válido somente para compras pelo WhatsApp.',
    });

    const invalid = await dependencies.coupons.validate('NAOEXISTE', cart, 'site');
    expect(invalid).toMatchObject({ valid: false, reason: 'not_found' });

    const expired = await dependencies.coupons.validate('BLACK2025', cart, 'site');
    expect(expired).toMatchObject({ valid: false, reason: 'expired' });
  });

  it('registers a WhatsApp order priced by the store, idempotently, for the admin', async () => {
    const creatine = await dependencies.products.getBySlug('crealift-creatina-creapure-300g');
    const request = {
      customer: {
        name: 'Cliente Teste',
        email: 'cliente.teste@example.com',
        phone: '(11) 99999-0000',
        cpf: '529.982.247-25',
      },
      channelId: 'whatsapp_sales_main',
      items: [{ productId: creatine.id, variantId: null, quantity: 2 }],
      couponCode: 'whatsapp-amigos',
      idempotencyKey: 'whatsapp-order-test-1',
    };

    const order = await dependencies.whatsAppOrders.create(request);
    expect(order).toMatchObject({
      number: 'WA-1001',
      status: 'awaiting_contact',
      coupon: { code: 'WHATSAPP-AMIGOS', discountInCents: 6400 },
      totals: {
        subtotalInCents: creatine.pricing.priceInCents * 2,
        discountInCents: 6400,
        estimatedTotalInCents: creatine.pricing.priceInCents * 2 - 6400,
      },
    });
    expect(order.customer.phone).toBe('11999990000');

    // A retried submission returns the same order instead of registering a duplicate.
    await expect(dependencies.whatsAppOrders.create(request)).resolves.toMatchObject({
      id: order.id,
    });
    const next = await dependencies.whatsAppOrders.create({
      ...request,
      couponCode: null,
      idempotencyKey: 'whatsapp-order-test-2',
    });
    expect(next).toMatchObject({ number: 'WA-1002', coupon: null });

    // A site-only coupon is refused on the WhatsApp channel.
    await expect(
      dependencies.whatsAppOrders.create({
        ...request,
        couponCode: 'NAOEXISTE',
        idempotencyKey: 'whatsapp-order-test-3',
      }),
    ).rejects.toMatchObject({ code: 'COUPON_INVALID' });

    await expect(dependencies.admin.listWhatsAppOrders()).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
    });
    await dependencies.auth.login({
      email: 'admin@demo.puraforca.com.br',
      password: DEMO_PASSWORD,
    });
    const listed = await dependencies.admin.listWhatsAppOrders();
    expect(listed.map((item) => item.number)).toEqual(['WA-1002', 'WA-1001']);

    const updated = await dependencies.admin.updateWhatsAppOrderStatus(order.id, 'converted');
    expect(updated).toMatchObject({ id: order.id, status: 'converted' });
  });

  it('follows the WhatsApp order lifecycle: conversion, stock, expiration and dashboard', async () => {
    const creatine = await dependencies.products.getBySlug('crealift-creatina-creapure-300g');
    const baseRequest = {
      customer: {
        name: 'Cliente Teste',
        email: 'cliente.teste@example.com',
        phone: '(11) 99999-0000',
        cpf: '529.982.247-25',
      },
      channelId: 'whatsapp_sales_main',
      items: [{ productId: creatine.id, variantId: null, quantity: 2 }],
      couponCode: null,
    };
    const converted = await dependencies.whatsAppOrders.create({
      ...baseRequest,
      idempotencyKey: 'whatsapp-lifecycle-1',
    });
    const stale = await dependencies.whatsAppOrders.create({
      ...baseRequest,
      idempotencyKey: 'whatsapp-lifecycle-2',
    });
    await dependencies.auth.login({
      email: 'admin@demo.puraforca.com.br',
      password: DEMO_PASSWORD,
    });

    // Converting closes the sale: the items leave the stock, and the order cannot change again.
    await dependencies.admin.updateWhatsAppOrderStatus(converted.id, 'converted');
    const afterConversion = await dependencies.products.getBySlug(creatine.slug);
    expect(afterConversion.inventory.availableQuantity).toBe(
      creatine.inventory.availableQuantity - 2,
    );
    await expect(
      dependencies.admin.updateWhatsAppOrderStatus(converted.id, 'lost'),
    ).rejects.toMatchObject({ code: 'CONFLICT' });

    // An open order idle past the expiration window expires when the admin lists the orders.
    jest.useFakeTimers({ doNotFake: ['setTimeout', 'clearTimeout', 'setImmediate', 'nextTick'] });
    try {
      jest.setSystemTime(Date.now() + 8 * 24 * 60 * 60 * 1000);
      // The admin session expires within the jump, so sign in again.
      await dependencies.auth.login({
        email: 'admin@demo.puraforca.com.br',
        password: DEMO_PASSWORD,
      });
      const listed = await dependencies.admin.listWhatsAppOrders();
      expect(listed.find((order) => order.id === stale.id)?.status).toBe('expired');
      expect(listed.find((order) => order.id === converted.id)?.status).toBe('converted');
    } finally {
      jest.useRealTimers();
    }
    await expect(
      dependencies.admin.updateWhatsAppOrderStatus(stale.id, 'converted'),
    ).rejects.toMatchObject({ code: 'CONFLICT' });

    const dashboard = await dependencies.admin.getDashboard();
    expect(dashboard.whatsApp).toEqual({
      ordersCount: 2,
      openCount: 0,
      convertedCount: 1,
      conversionRatePercentage: 50,
      convertedRevenueInCents: converted.totals.estimatedTotalInCents,
      averageTicketInCents: converted.totals.estimatedTotalInCents,
    });

    // Both orders share the CPF: one contact with two orders, listed as a customer without account.
    const directory = await dependencies.admin.listCustomerDirectory();
    expect(directory.find((entry) => entry.email === 'cliente.teste@example.com')).toMatchObject({
      accountId: null,
      role: null,
      cpf: '52998224725',
      phone: '11999990000',
      whatsAppOrdersCount: 2,
    });
  });

  it('lists to a customer only the WhatsApp orders placed while signed in', async () => {
    const creatine = await dependencies.products.getBySlug('crealift-creatina-creapure-300g');
    const request = {
      customer: {
        name: 'Cliente Demonstração',
        email: 'cliente@demo.puraforca.com.br',
        phone: '(11) 99999-0000',
        cpf: '529.982.247-25',
      },
      channelId: 'whatsapp_sales_main',
      items: [{ productId: creatine.id, variantId: null, quantity: 1 }],
      couponCode: null,
    };
    // A visitor order with the account e-mail proves nothing about who placed it.
    const visitorOrder = await dependencies.whatsAppOrders.create({
      ...request,
      idempotencyKey: 'whatsapp-mine-visitor',
    });
    await expect(dependencies.whatsAppOrders.listMine()).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
    });

    await dependencies.auth.login({
      email: 'cliente@demo.puraforca.com.br',
      password: DEMO_PASSWORD,
    });
    const ownOrder = await dependencies.whatsAppOrders.create({
      ...request,
      idempotencyKey: 'whatsapp-mine-signed-in',
    });
    const mine = await dependencies.whatsAppOrders.listMine();
    expect(mine.map((order) => order.id)).toEqual([ownOrder.id]);
    expect(mine.map((order) => order.id)).not.toContain(visitorOrder.id);

    // The contact is linked to the account, which the admin sees as one customer.
    await dependencies.auth.login({
      email: 'admin@demo.puraforca.com.br',
      password: DEMO_PASSWORD,
    });
    const directory = await dependencies.admin.listCustomerDirectory();
    const account = directory.find((entry) => entry.email === 'cliente@demo.puraforca.com.br');
    expect(account).toMatchObject({ role: 'customer', whatsAppOrdersCount: 2 });
    expect(directory.filter((entry) => entry.cpf === '52998224725')).toHaveLength(1);
  });

  it('refuses to convert a WhatsApp order without stock and leaves it open', async () => {
    const creatine = await dependencies.products.getBySlug('crealift-creatina-creapure-300g');
    const order = await dependencies.whatsAppOrders.create({
      customer: {
        name: 'Cliente Teste',
        email: 'cliente.teste@example.com',
        phone: '(11) 99999-0000',
        cpf: '529.982.247-25',
      },
      channelId: 'whatsapp_sales_main',
      items: [{ productId: creatine.id, variantId: null, quantity: 1 }],
      couponCode: null,
      idempotencyKey: 'whatsapp-no-stock-1',
    });
    await dependencies.auth.login({
      email: 'admin@demo.puraforca.com.br',
      password: DEMO_PASSWORD,
    });
    const [record] = (await dependencies.admin.list('products')).filter(
      (product) => product.id === creatine.id,
    );
    if (!record) throw new Error('Creatine seed product not found.');
    await dependencies.admin.save('products', {
      ...record,
      inventory: { availableQuantity: 0, status: 'out_of_stock' },
    });

    await expect(
      dependencies.admin.updateWhatsAppOrderStatus(order.id, 'converted'),
    ).rejects.toMatchObject({ code: 'INSUFFICIENT_STOCK' });
    const listed = await dependencies.admin.listWhatsAppOrders();
    expect(listed.find((item) => item.id === order.id)?.status).toBe('awaiting_contact');
  });

  it('quotes shipping with free shipping above the store threshold', async () => {
    const small = await dependencies.shipping.quote('01310100', [
      { productId: 'prd_017', variantId: null, quantity: 1 },
    ]);
    expect(small.options.length).toBeGreaterThan(0);
    expect(small.options.some((option) => option.isFreeShipping)).toBe(false);

    const large = await dependencies.shipping.quote('01310100', [
      { productId: 'prd_006', variantId: null, quantity: 2 },
    ]);
    expect(large.options.find((option) => option.isFreeShipping)?.priceInCents).toBe(0);

    await expect(
      dependencies.shipping.quote(mockScenarios.shippingUnavailablePostalCode, [
        { productId: 'prd_017', variantId: null, quantity: 1 },
      ]),
    ).rejects.toMatchObject({ code: 'SHIPPING_UNAVAILABLE' });
  });

  it('creates an order, recomputes totals and decrements stock', async () => {
    const before = await dependencies.products.getBySlug('crealift-creatina-creapure-300g');
    const order = await dependencies.checkout.confirm(
      buildCheckoutRequest({ couponCode: 'CREATINA20' }),
    );

    expect(order.status).toBe('awaiting_payment');
    expect(order.payment.instructions).toMatchObject({ type: 'pix', isDemonstration: true });
    expect(order.totals.subtotalInCents).toBe(before.pricing.priceInCents * 2);
    expect(order.totals.discountInCents).toBe(2000);
    expect(order.totals.paymentDiscountInCents).toBeGreaterThan(0);

    const after = await dependencies.products.getBySlug('crealift-creatina-creapure-300g');
    expect(after.inventory.availableQuantity).toBe(before.inventory.availableQuantity - 2);
  });

  it('ignores prices, discounts and totals injected by the client', async () => {
    const product = await dependencies.products.getBySlug('crealift-creatina-creapure-300g');
    const tamperedItem = {
      productId: product.id,
      variantId: null,
      quantity: 1,
      unitPriceInCents: 1,
      totalInCents: 1,
    };
    const tamperedRequest = {
      ...buildCheckoutRequest({ items: [tamperedItem] }),
      totals: { totalInCents: 1, discountInCents: 999999 },
    };

    const order = await dependencies.checkout.confirm(tamperedRequest);

    expect(order.totals.subtotalInCents).toBe(product.pricing.priceInCents);
    expect(order.totals.discountInCents).toBe(0);
    expect(order.totals.totalInCents).toBeGreaterThan(1);
  });

  it('rejects quantities above stock, invalid coupons and excessive installments', async () => {
    await expect(
      dependencies.checkout.confirm(
        buildCheckoutRequest({
          items: [{ productId: 'prd_001', variantId: null, quantity: 100000 }],
        }),
      ),
    ).rejects.toMatchObject({ code: 'INSUFFICIENT_STOCK' });

    await expect(
      dependencies.checkout.confirm(
        buildCheckoutRequest({ payment: { method: 'pix', installments: 24, card: null } }),
      ),
    ).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });

    await expect(
      dependencies.checkout.confirm(buildCheckoutRequest({ couponCode: 'NAO-EXISTE-100' })),
    ).rejects.toMatchObject({ code: 'COUPON_INVALID' });
  });

  it('is idempotent for repeated submissions', async () => {
    const request = buildCheckoutRequest();
    const [first, second] = await Promise.all([
      dependencies.checkout.confirm(request),
      dependencies.checkout.confirm(request),
    ]);
    const third = await dependencies.checkout.confirm(request);
    expect(second.id).toBe(first.id);
    expect(third.id).toBe(first.id);
  });

  it('rejects declined cards without creating an order', async () => {
    const card = {
      token: 'tok_demo',
      holderName: mockScenarios.declinedCardHolderName,
      lastFourDigits: '1111',
      brand: 'Visa',
    };
    await expect(
      dependencies.checkout.confirm(
        buildCheckoutRequest({ payment: { method: 'credit_card', installments: 1, card } }),
      ),
    ).rejects.toMatchObject({ code: 'PAYMENT_DECLINED' });
  });

  it('approves demo cards immediately', async () => {
    const card = {
      token: 'tok_demo',
      holderName: 'Cliente Teste',
      lastFourDigits: '1111',
      brand: 'Visa',
    };
    const order = await dependencies.checkout.confirm(
      buildCheckoutRequest({ payment: { method: 'credit_card', installments: 2, card } }),
    );
    expect(order.status).toBe('payment_approved');
  });

  it('refuses unavailable products and stale shipping options', async () => {
    await expect(
      dependencies.checkout.confirm(
        buildCheckoutRequest({ items: [{ productId: 'prd_014', variantId: null, quantity: 1 }] }),
      ),
    ).rejects.toMatchObject({ code: 'INSUFFICIENT_STOCK' });

    await expect(
      dependencies.checkout.confirm(
        buildCheckoutRequest({ shippingOptionId: 'shipping_inexistente' }),
      ),
    ).rejects.toMatchObject({ code: 'SHIPPING_UNAVAILABLE' });
  });

  it('authenticates demo accounts and protects customer resources', async () => {
    await expect(dependencies.orders.listMine()).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    await expect(
      dependencies.auth.login({ email: 'cliente@demo.puraforca.com.br', password: 'errada' }),
    ).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });

    await dependencies.auth.login({
      email: 'cliente@demo.puraforca.com.br',
      password: DEMO_PASSWORD,
    });
    const orders = await dependencies.orders.listMine();
    expect(orders.length).toBeGreaterThanOrEqual(2);

    await expect(dependencies.partners.getDashboard()).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(dependencies.admin.getDashboard()).rejects.toMatchObject({ code: 'FORBIDDEN' });

    await dependencies.auth.logout();
    expect(useAuthStore.getState().session).toBeNull();
  });

  it('registers new customers and rejects duplicate e-mails', async () => {
    const input = {
      name: 'Nova Cliente',
      email: 'nova@example.com',
      phone: '11988887777',
      password: 'Senha1234',
      passwordConfirmation: 'Senha1234',
      acceptsTerms: true as const,
      acceptsMarketing: false,
    };
    const session = await dependencies.auth.register(input);
    expect(session.user.role).toBe('customer');
    await expect(dependencies.auth.register(input)).rejects.toMatchObject({
      code: 'EMAIL_ALREADY_REGISTERED',
    });
  });

  it('lets partners see their dashboard and request withdrawals within the balance', async () => {
    await dependencies.auth.login({
      email: 'parceiro@demo.puraforca.com.br',
      password: DEMO_PASSWORD,
    });
    const dashboard = await dependencies.partners.getDashboard();
    expect(dashboard.wallet.availableInCents).toBe(3837);

    await expect(
      dependencies.partners.requestWithdrawal({ amountInCents: 999999 }),
    ).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
    await dependencies.partners.requestWithdrawal({ amountInCents: 1000 });
    expect((await dependencies.partners.getWallet()).availableInCents).toBe(2837);
  });

  it('reflects admin product changes in the storefront', async () => {
    await dependencies.auth.login({
      email: 'admin@demo.puraforca.com.br',
      password: DEMO_PASSWORD,
    });
    const products = await dependencies.admin.list('products');
    const target = products.find((product) => product.id === 'prd_001');
    if (!target) throw new Error('Seed product prd_001 missing');

    await dependencies.admin.save('products', {
      ...target,
      name: 'Crealift Creatina Creapure 300g (editada)',
      pricing: { ...target.pricing, priceInCents: 29990 },
    });
    const storefront = await dependencies.products.getBySlug(target.slug);
    expect(storefront.name).toBe('Crealift Creatina Creapure 300g (editada)');
    expect(storefront.pricing.priceInCents).toBe(29990);

    await expect(
      dependencies.admin.save('products', {
        ...target,
        pricing: { ...target.pricing, priceInCents: -1 },
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
  });

  it('serves the home content in a single call with populated shelves', async () => {
    const home = await dependencies.home.getHomeContent();
    expect(home.heroBanners).toHaveLength(3);
    const shelves = home.sections.filter((section) => section.type === 'product_shelf');
    expect(shelves.length).toBeGreaterThanOrEqual(2);
    shelves.forEach((section) => expect(home.shelves[section.id]?.length).toBeGreaterThan(0));
  });
});
