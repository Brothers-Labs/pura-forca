import { AppError } from '@/core/errors/app-error';
import type { StockAlertRequest } from '@/features/products/models/stock-alert.schema';
import type { StockAlertRepository } from '@/features/products/repositories/stock-alert.repository';
import { nowIso } from '@/shared/utils/date';

import type { MockDatabase } from './mock-database';
import type { MockRuntime } from './mock-runtime';

export class MockStockAlertRepository implements StockAlertRepository {
  constructor(
    private readonly database: MockDatabase,
    private readonly runtime: MockRuntime,
  ) {}

  async subscribe(request: StockAlertRequest) {
    await this.runtime.delay();
    await this.assertProductExists(request);
    await this.database.update('stockAlerts', (alerts) =>
      alerts.some(
        (alert) =>
          alert.productId === request.productId &&
          alert.variantId === request.variantId &&
          alert.email === request.email,
      )
        ? alerts
        : [...alerts, { ...request, createdAt: nowIso() }],
    );
  }

  private async assertProductExists({ productId, variantId }: StockAlertRequest) {
    const [products, variants] = await Promise.all([
      this.database.read('products'),
      this.database.read('productVariants'),
    ]);
    const hasProduct = products.some((product) => product.id === productId && product.flags.active);
    const hasVariant =
      variantId === null ||
      variants.some((variant) => variant.id === variantId && variant.productId === productId);
    if (!hasProduct || !hasVariant) throw new AppError('PRODUCT_NOT_FOUND');
  }
}
