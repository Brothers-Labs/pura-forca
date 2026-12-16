import { Heart, MapPin, Package, ShieldCheck, User } from 'lucide-react-native';

import type { SideNavigationGroup } from '@/shared/components/side-navigation';

/** Customer area entries; also listed, last, in the administration menu. */
export const accountNavigationGroup: SideNavigationGroup = {
  title: 'Minha conta',
  items: [
    { href: '/minha-conta', label: 'Dados pessoais', icon: User },
    { href: '/minha-conta/enderecos', label: 'Endereços', icon: MapPin },
    { href: '/minha-conta/pedidos', label: 'Meus pedidos', icon: Package },
    { href: '/favoritos', label: 'Favoritos', icon: Heart },
    { href: '/minha-conta/seguranca', label: 'Segurança', icon: ShieldCheck },
  ],
};
