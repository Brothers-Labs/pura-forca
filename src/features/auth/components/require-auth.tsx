import { Redirect, usePathname } from 'expo-router';
import { ShieldAlert } from 'lucide-react-native';
import type { PropsWithChildren } from 'react';

import type { UserRole } from '@/features/customers/models/customer.schema';
import { EmptyState, PageSkeleton } from '@/shared/components/state-views';

import { useSession } from '../hooks/use-auth';

/**
 * Client-side route guard for UX only. Authorization is enforced by the backend
 * (and emulated by the mock repositories), never by hiding screens.
 */
export function RequireAuth({
  roles,
  children,
}: PropsWithChildren<{ roles?: readonly UserRole[] }>) {
  const { user, hasHydrated } = useSession();
  const pathname = usePathname();

  if (!hasHydrated) return <PageSkeleton label="Verificando sessão…" paragraphs={2} />;
  if (!user) return <Redirect href={{ pathname: '/entrar', params: { redirect: pathname } }} />;
  if (roles && !roles.includes(user.role)) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="Acesso não autorizado"
        description="Sua conta não tem permissão para acessar esta área."
      />
    );
  }
  return children;
}
