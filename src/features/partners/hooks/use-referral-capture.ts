import { useGlobalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { useCartStore } from '@/features/cart/store/cart.store';

import { useReferralStore } from '../store/referral.store';

const PARAMETER_PATTERN = /^[a-zA-Z0-9_-]{2,60}$/;

/** Captures ?parceiro= and ?cupom= from partner links, ignoring malformed values. */
export function useReferralCapture(): void {
  const { parceiro, cupom } = useGlobalSearchParams<{ parceiro?: string; cupom?: string }>();
  const capture = useReferralStore((state) => state.capture);
  const applyCoupon = useCartStore((state) => state.applyCoupon);

  useEffect(() => {
    if (typeof parceiro === 'string' && PARAMETER_PATTERN.test(parceiro)) capture(parceiro);
  }, [parceiro, capture]);

  useEffect(() => {
    if (typeof cupom === 'string' && PARAMETER_PATTERN.test(cupom)) applyCoupon(cupom);
  }, [cupom, applyCoupon]);
}
