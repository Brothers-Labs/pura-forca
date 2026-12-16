import type { CartItem } from '@/features/cart/models/cart.types';
import { calculateSubtotal, toCouponLineItems } from '@/features/cart/utils/cart-pricing';

import type { CouponValidation, SalesChannel } from '../models/coupon.schema';
import type { CouponRepository } from '../repositories/coupon.repository';
import { normalizeCouponCode } from '../utils/coupon-validation';

const COUPON_CODE_PATTERN = /^[A-Z0-9_-]{3,30}$/;

export interface CouponService {
  validate(
    code: string,
    items: readonly CartItem[],
    channel: SalesChannel,
  ): Promise<CouponValidation>;
}

export function createCouponService(repository: CouponRepository): CouponService {
  return {
    validate: async (code, items, channel) => {
      const normalizedCode = normalizeCouponCode(code);
      if (!COUPON_CODE_PATTERN.test(normalizedCode)) {
        return { valid: false, reason: 'not_found', message: 'Código de cupom inválido.' };
      }
      return repository.validate({
        code: normalizedCode,
        items: toCouponLineItems(items),
        subtotalInCents: calculateSubtotal(items),
        channel,
      });
    },
  };
}
