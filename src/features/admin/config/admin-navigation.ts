import {
  Award,
  Boxes,
  Coins,
  Factory,
  FolderTree,
  Handshake,
  Image,
  LayoutDashboard,
  LayoutTemplate,
  MessageCircle,
  MessageSquareText,
  Package,
  Percent,
  Settings,
  ShoppingBag,
  Store,
  Tag,
  TicketPercent,
  Users,
} from 'lucide-react-native';

import { accountNavigationGroup } from '@/features/customers/components/account-navigation';
import type { SideNavigationGroup } from '@/shared/components/side-navigation';

/**
 * Single menu for administrators, shared by the admin area and the customer area: the
 * dashboard stays on its own, each area collapses, and the personal account comes last.
 */
export const adminNavigationGroups: readonly SideNavigationGroup[] = [
  {
    items: [{ href: '/admin', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    title: 'Catálogo',
    isCollapsible: true,
    items: [
      { href: '/admin/produtos', label: 'Produtos', icon: Package },
      { href: '/admin/estoque', label: 'Estoque', icon: Boxes },
      { href: '/admin/categorias', label: 'Categorias', icon: FolderTree },
      { href: '/admin/marcas', label: 'Marcas', icon: Tag },
      { href: '/admin/fabricantes', label: 'Fabricantes', icon: Factory },
    ],
  },
  {
    title: 'Vendas',
    isCollapsible: true,
    items: [
      { href: '/admin/pedidos', label: 'Pedidos', icon: ShoppingBag },
      { href: '/admin/pedidos-whatsapp', label: 'Pedidos WhatsApp', icon: MessageSquareText },
      { href: '/admin/clientes', label: 'Clientes', icon: Users },
      { href: '/admin/cupons', label: 'Cupons', icon: TicketPercent },
      { href: '/admin/promocoes', label: 'Promoções', icon: Percent },
      { href: '/admin/whatsapp', label: 'WhatsApp', icon: MessageCircle },
    ],
  },
  {
    title: 'Parceiros',
    isCollapsible: true,
    items: [
      { href: '/admin/parceiros', label: 'Parceiros', icon: Handshake },
      { href: '/admin/comissoes', label: 'Comissões', icon: Coins },
    ],
  },
  {
    title: 'Conteúdo da loja',
    isCollapsible: true,
    items: [
      { href: '/admin/banners', label: 'Banners', icon: Image },
      { href: '/admin/home', label: 'Seções da Home', icon: LayoutTemplate },
      { href: '/admin/beneficios', label: 'Benefícios', icon: Award },
    ],
  },
  {
    title: 'Sistema',
    isCollapsible: true,
    items: [
      { href: '/admin/configuracoes', label: 'Configurações', icon: Settings },
      { href: '/', label: 'Voltar à loja', icon: Store },
    ],
  },
  { ...accountNavigationGroup, isCollapsible: true },
];
