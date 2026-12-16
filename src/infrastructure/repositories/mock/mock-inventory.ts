import { AppError } from '@/core/errors/app-error';
import type { Inventory } from '@/features/products/models/product.schema';

import type { MockDatabase } from './mock-database';

const LOW_STOCK_THRESHOLD = 10;

/** A sold quantity; stock lives on the variant when there is one, otherwise on the product. */
export interface StockDeduction {
  readonly productId: string;
  readonly variantId: string | null;
  readonly name: string;
  readonly quantity: number;
}

function decrementInventory<TEntity extends { inventory: Inventory }>(
  entity: TEntity,
  quantity: number,
): TEntity {
  const availableQuantity = Math.max(0, entity.inventory.availableQuantity - quantity);
  const status =
    availableQuantity === 0
      ? 'out_of_stock'
      : availableQuantity < LOW_STOCK_THRESHOLD
        ? 'low_stock'
        : 'in_stock';
  return { ...entity, inventory: { availableQuantity, status } };
}

function sumQuantities(
  deductions: readonly StockDeduction[],
  keyOf: (deduction: StockDeduction) => string | null,
): Map<string, { readonly name: string; readonly quantity: number }> {
  const totals = new Map<string, { name: string; quantity: number }>();
  for (const deduction of deductions) {
    const key = keyOf(deduction);
    if (key === null) continue;
    const current = totals.get(key);
    totals.set(key, {
      name: deduction.name,
      quantity: (current?.quantity ?? 0) + deduction.quantity,
    });
  }
  return totals;
}

function assertAvailable(
  entities: readonly { id: string; inventory: Inventory }[],
  totals: ReadonlyMap<string, { readonly name: string; readonly quantity: number }>,
): void {
  for (const [id, { name, quantity }] of totals) {
    const available = entities.find((entity) => entity.id === id)?.inventory.availableQuantity ?? 0;
    if (available < quantity) {
      throw new AppError(
        'INSUFFICIENT_STOCK',
        `Estoque insuficiente para ${name}. Disponível: ${available}.`,
      );
    }
  }
}

/**
 * Deducts sold quantities, all or nothing: every line is checked against the current stock
 * before anything is written. A real backend does this inside one transaction.
 */
export async function deductStock(
  database: MockDatabase,
  deductions: readonly StockDeduction[],
): Promise<void> {
  const byVariant = sumQuantities(deductions, (deduction) => deduction.variantId);
  const byProduct = sumQuantities(deductions, (deduction) =>
    deduction.variantId === null ? deduction.productId : null,
  );
  const [products, variants] = await Promise.all([
    database.read('products'),
    database.read('productVariants'),
  ]);
  assertAvailable(variants, byVariant);
  assertAvailable(products, byProduct);

  await database.update('products', (current) =>
    current.map((product) => {
      const total = byProduct.get(product.id);
      return total ? decrementInventory(product, total.quantity) : product;
    }),
  );
  await database.update('productVariants', (current) =>
    current.map((variant) => {
      const total = byVariant.get(variant.id);
      return total ? decrementInventory(variant, total.quantity) : variant;
    }),
  );
}
