import { env } from '@/core/config/env';
import { createDependencies, type Dependencies } from '@/core/providers/dependencies';
import { createMemoryStorage } from '@/core/storage/memory-storage';
import { MockDatabase } from '@/infrastructure/repositories/mock/mock-database';
import { loadSeed } from '@/mocks/seeds';

const outOfStockVariant = loadSeed('productVariants').find(
  (variant) => variant.inventory.status === 'out_of_stock',
);

describe('stock alerts (mock data source)', () => {
  const storage = createMemoryStorage();
  let dependencies: Dependencies;

  beforeEach(() => {
    dependencies = createDependencies({ ...env, mockLatencyInMs: 0 }, storage);
  });

  it('registers an alert once per e-mail, product and variant', async () => {
    const request = {
      productId: outOfStockVariant?.productId ?? '',
      variantId: outOfStockVariant?.id ?? null,
      email: '  Cliente@Example.com ',
    };

    await dependencies.stockAlerts.subscribe(request);
    await dependencies.stockAlerts.subscribe({ ...request, email: 'cliente@example.com' });

    const alerts = await new MockDatabase(storage).read('stockAlerts');
    expect(alerts).toEqual([
      expect.objectContaining({
        productId: request.productId,
        variantId: request.variantId,
        email: 'cliente@example.com',
      }),
    ]);
  });

  it('rejects an invalid e-mail with a message for the shopper', async () => {
    await expect(
      dependencies.stockAlerts.subscribe({ productId: 'prd_001', variantId: null, email: 'x@' }),
    ).rejects.toThrow('Informe um e-mail válido.');
  });

  it('rejects a product or variant that does not exist', async () => {
    await expect(
      dependencies.stockAlerts.subscribe({
        productId: 'produto-inexistente',
        variantId: null,
        email: 'cliente@example.com',
      }),
    ).rejects.toMatchObject({ code: 'PRODUCT_NOT_FOUND' });
    await expect(
      dependencies.stockAlerts.subscribe({
        productId: outOfStockVariant?.productId ?? '',
        variantId: 'variante-inexistente',
        email: 'cliente@example.com',
      }),
    ).rejects.toMatchObject({ code: 'PRODUCT_NOT_FOUND' });
  });
});
