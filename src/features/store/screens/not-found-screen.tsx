import { router } from 'expo-router';
import { SearchX } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { BrandLogo } from '@/features/store/components/brand-logo';
import { Button } from '@/shared/components/button';
import { Seo } from '@/shared/components/seo';
import { EmptyState } from '@/shared/components/state-views';
import { colors, spacing } from '@/shared/theme';

export function NotFoundScreen() {
  return (
    <View style={styles.container}>
      <Seo
        title="Página não encontrada | Pura Força"
        description="A página procurada não existe."
        path="/404"
        noIndex
      />
      <BrandLogo height={56} />
      <EmptyState
        icon={SearchX}
        title="Página não encontrada"
        description="O endereço pode ter mudado ou não existir mais."
        action={<Button label="Ir para a página inicial" onPress={() => router.replace('/')} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    backgroundColor: colors.backgroundSecondary,
  },
});
