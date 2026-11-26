import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { localPersistStorage, persistKeys } from '@/core/storage/persist-storage';
import { addDays, nowIso } from '@/shared/utils/date';

const REFERRAL_WINDOW_IN_DAYS = 30;

interface ReferralState {
  readonly partnerSlug: string | null;
  readonly expiresAt: string | null;
  capture(partnerSlug: string): void;
  getActiveReferral(): string | null;
}

/** Last-click attribution for partner links; the backend confirms it at checkout. */
export const useReferralStore = create<ReferralState>()(
  persist(
    (set, get) => ({
      partnerSlug: null,
      expiresAt: null,
      capture: (partnerSlug) =>
        set({ partnerSlug, expiresAt: addDays(nowIso(), REFERRAL_WINDOW_IN_DAYS) }),
      getActiveReferral: () => {
        const { partnerSlug, expiresAt } = get();
        if (!partnerSlug || !expiresAt || new Date(expiresAt) < new Date()) return null;
        return partnerSlug;
      },
    }),
    {
      name: persistKeys.referral,
      storage: localPersistStorage,
      partialize: ({ partnerSlug, expiresAt }) => ({ partnerSlug, expiresAt }),
    },
  ),
);
