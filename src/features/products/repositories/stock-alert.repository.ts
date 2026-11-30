import type { StockAlertRequest } from '../models/stock-alert.schema';

export interface StockAlertRepository {
  /** Registers a back-in-stock e-mail; repeating the same request is not an error. */
  subscribe(request: StockAlertRequest): Promise<void>;
}
