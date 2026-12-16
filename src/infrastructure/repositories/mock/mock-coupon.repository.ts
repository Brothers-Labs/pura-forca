import type { CouponValidation } from '@/features/coupons/models/coupon.schema';
import type {
  CouponRepository,
  CouponValidationRequest,
} from '@/features/coupons/repositories/coupon.repository';
import { normalizeCouponCode, validateCoupon } from '@/features/coupons/utils/coupon-validation';

import type { MockDatabase } from './mock-database';
import type { MockRuntime } from './mock-runtime';
import type { CurrentUserReader } from './mock-session';

export async function validateCouponAgainstDatabase(
  database: MockDatabase,
  customerId: string | null,
  request: CouponValidationRequest,
): Promise<CouponValidation> {
  const [coupons, orders] = await Promise.all([database.read('coupons'), database.read('orders')]);
  const code = normalizeCouponCode(request.code);
  const coupon = coupons.find((item) => item.code === code) ?? null;
  const customerOrders = customerId
    ? orders.filter((order) => order.customerId === customerId && order.status !== 'cancelled')
    : null;

  return validateCoupon(coupon, {
    items: request.items,
    subtotalInCents: request.subtotalInCents,
    customerOrderCount: customerOrders?.length ?? null,
    customerCouponUsageCount:
      customerOrders?.filter((order) => order.coupon?.code === code).length ?? null,
    channel: request.channel,
    now: new Date(),
  });
}

export class MockCouponRepository implements CouponRepository {
  constructor(
    private readonly database: MockDatabase,
    private readonly runtime: MockRuntime,
    private readonly readCurrentUser: CurrentUserReader,
  ) {}

  async validate(request: CouponValidationRequest) {
    await this.runtime.delay();
    return validateCouponAgainstDatabase(
      this.database,
      this.readCurrentUser()?.id ?? null,
      request,
    );
  }
}
