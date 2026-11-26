import { Link, type Href } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { useSession } from '@/features/auth/hooks/use-auth';
import { useCategoryTree } from '@/features/catalog/hooks/use-catalog';
import { AppText } from '@/shared/components/app-text';
import { ModalDialog } from '@/shared/components/modal-dialog';
import { Divider } from '@/shared/components/surface';
import { colors, spacing } from '@/shared/theme';

function MenuEntry({
  href,
  label,
  onNavigate,
}: {
  href: Href;
  label: string;
  onNavigate: () => void;
}) {
  return (
    <Link href={href} onPress={onNavigate}>
      <View style={styles.entry}>
        <AppText variant="bodyStrong">{label}</AppText>
        <ChevronRight size={18} color={colors.textMuted} />
      </View>
    </Link>
  );
}

export function MobileMenu({ isVisible, onClose }: { isVisible: boolean; onClose: () => void }) {
  const { data: tree } = useCategoryTree();
  const { isAuthenticated, hasRole } = useSession();

  return (
    <ModalDialog isVisible={isVisible} title="Menu" onClose={onClose} placement="right">
      <View>
        <MenuEntry href="/produtos" label="Todos os produtos" onNavigate={onClose} />
        {(tree?.menu ?? []).map((category) => (
          <MenuEntry
            key={category.id}
            href={`/categorias/${category.slug}`}
            label={category.name}
            onNavigate={onClose}
          />
        ))}
        <MenuEntry href="/ofertas" label="Ofertas" onNavigate={onClose} />
      </View>
      <Divider />
      <View>
        <MenuEntry
          href={isAuthenticated ? '/minha-conta' : '/entrar'}
          label={isAuthenticated ? 'Minha conta' : 'Entrar ou cadastrar'}
          onNavigate={onClose}
        />
        <MenuEntry href="/favoritos" label="Favoritos" onNavigate={onClose} />
        <MenuEntry href="/atendimento" label="Atendimento" onNavigate={onClose} />
        {hasRole('partner') ? (
          <MenuEntry href="/parceiros/painel" label="Portal do parceiro" onNavigate={onClose} />
        ) : null}
        {hasRole('admin') ? (
          <MenuEntry href="/admin" label="Administração" onNavigate={onClose} />
        ) : null}
      </View>
    </ModalDialog>
  );
}

const styles = StyleSheet.create({
  entry: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    width: '100%',
    paddingVertical: spacing.sm,
  },
});
