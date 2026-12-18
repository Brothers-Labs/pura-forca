import { buildCartItem } from '../../../../tests/factories/domain.factories';

import type { NewCartItem } from '../models/cart.types';
import { useCartStore } from './cart.store';

const { id: _id, addedAt: _addedAt, quantity: _quantity, ...baseItem } = buildCartItem();
const newItem: NewCartItem = baseItem;

const shippingSelection = {
  postalCode: '01310100',
  option: {
    id: 'shipping_standard',
    provider: 'mock',
    carrier: 'Transportadora',
    serviceName: 'Econômica',
    serviceType: 'standard' as const,
    priceInCents: 1500,
    originalPriceInCents: 1500,
    isFreeShipping: false,
    estimatedBusinessDays: 5,
  },
};

describe('cart store', () => {
  beforeEach(() => {
    useCartStore.setState({ items: [], couponCode: null, shipping: null, ownerCustomerId: null });
  });

  it('adds new items and merges repeated additions', () => {
    useCartStore.getState().addItem(newItem, 1);
    const result = useCartStore.getState().addItem(newItem, 2);
    expect(result).toEqual({ status: 'added', quantity: 3 });
    expect(useCartStore.getState().items).toHaveLength(1);
  });

  it('limits quantity to the available stock', () => {
    const result = useCartStore.getState().addItem({ ...newItem, maxQuantity: 2 }, 5);
    expect(result).toEqual({ status: 'limited', quantity: 2 });
  });

  it('uses newly quoted stock when changing quantity instead of the persisted stock snapshot', () => {
    useCartStore.getState().addItem({ ...newItem, maxQuantity: 1 }, 1);
    useCartStore.getState().updateQuantity('prd_test', 4, 5);
    expect(useCartStore.getState().items[0]?.quantity).toBe(4);
    useCartStore.getState().updateQuantity('prd_test', 4, 2);
    expect(useCartStore.getState().items[0]?.quantity).toBe(2);
  });

  it('refuses unavailable products', () => {
    expect(useCartStore.getState().addItem({ ...newItem, maxQuantity: 0 }, 1)).toEqual({
      status: 'unavailable',
    });
    expect(useCartStore.getState().items).toHaveLength(0);
  });

  it('keeps variants as separate lines', () => {
    useCartStore.getState().addItem({ ...newItem, variantId: 'var_1' }, 1);
    useCartStore.getState().addItem({ ...newItem, variantId: 'var_2' }, 1);
    expect(useCartStore.getState().items.map((item) => item.id)).toEqual([
      'prd_test:var_1',
      'prd_test:var_2',
    ]);
  });

  it('invalidates the shipping quote whenever items change', () => {
    useCartStore.getState().addItem(newItem, 1);
    useCartStore.getState().selectShipping(shippingSelection);
    useCartStore.getState().updateQuantity('prd_test', 2);
    expect(useCartStore.getState().shipping).toBeNull();
  });

  it('normalizes coupon codes and drops the coupon when the cart empties', () => {
    useCartStore.getState().addItem(newItem, 1);
    useCartStore.getState().applyCoupon(' academia10 ');
    expect(useCartStore.getState().couponCode).toBe('ACADEMIA10');
    useCartStore.getState().removeItem('prd_test');
    expect(useCartStore.getState().couponCode).toBeNull();
  });
});
