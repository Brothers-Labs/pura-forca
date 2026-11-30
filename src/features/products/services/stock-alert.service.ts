import { z } from 'zod';

import { AppError } from '@/core/errors/app-error';

import { stockAlertRequestSchema } from '../models/stock-alert.schema';
import type { StockAlertRepository } from '../repositories/stock-alert.repository';

export interface StockAlertService {
  subscribe(input: unknown): Promise<void>;
}

export function createStockAlertService(repository: StockAlertRepository): StockAlertService {
  return {
    subscribe: async (input) => {
      const parsed = stockAlertRequestSchema.safeParse(input);
      if (!parsed.success) {
        throw new AppError(
          'VALIDATION_FAILED',
          z.flattenError(parsed.error).fieldErrors.email?.[0] ?? 'Dados inválidos.',
        );
      }
      await repository.subscribe(parsed.data);
    },
  };
}
