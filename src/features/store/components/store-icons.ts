import { BadgeCheck, CreditCard, Headset, ShieldCheck, Truck } from 'lucide-react-native';

import type { BenefitIcon } from '@/features/home/models/home.schema';
import type { IconComponentProps } from '@/shared/components/button';
import type { ComponentType } from 'react';

import type { TopBarIcon } from '../models/store-settings.schema';

/** Maps data-driven icon identifiers to the discreet line icon set. */
export const commerceIcons: Readonly<
  Record<BenefitIcon | TopBarIcon, ComponentType<IconComponentProps>>
> = {
  original: BadgeCheck,
  delivery: Truck,
  installments: CreditCard,
  secure: ShieldCheck,
  support: Headset,
};
