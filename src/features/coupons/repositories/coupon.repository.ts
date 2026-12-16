import type { CouponValidation, SalesChannel } from '../models/coupon.schema';
import type { CouponLineItem } from '../utils/coupon-validation';

export interface CouponValidationRequest {
  readonly code: string;
  readonly items: readonly CouponLineItem[];
  readonly subtotalInCents: number;
  readonly channel: SalesChannel;
}

export interface CouponRepository {
  /** Mirrors POST /cart/coupon: the server answers with the authoritative validation. */
  validate(request: CouponValidationRequest): Promise<CouponValidation>;
}
