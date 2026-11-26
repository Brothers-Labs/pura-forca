import { router } from 'expo-router';
import { Heart } from 'lucide-react-native';

import { ProductGrid } from '@/features/products/components/product-grid';
import { useProductList } from '@/features/products/hooks/use-products';
import { StoreScreen } from '@/features/store/components/store-screen';
import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { Seo } from '@/shared/components/seo';
import { EmptyState, ErrorState } from '@/shared/components/state-views';

import { useFavoritesStore } from '../store/favorites.store';

const MAX_FAVORITES_PAGE = 60;

export function FavoritesScreen() {
  const favorites = useFavoritesStore((state) => state.favorites);
  const ids = favorites.map((favorite) => favorite.productId);
  const { data, isPending, isError, error, refetch } = useProductList(
    { ids, pageSize: MAX_FAVORITES_PAGE },
    ids.length > 0,
  );

  return (
    <StoreScreen testID="favorites-screen">
      <Seo
        title="Favoritos | Pura Força"
        description="Seus produtos favoritos."
        path="/favoritos"
        noIndex
      />
      <AppText variant="heading1" role="heading" aria-level={1}>
        Favoritos
      </AppText>
      {ids.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Nenhum favorito ainda"
          description="Toque no coração dos produtos para salvá-los aqui."
          action={<Button label="Ver produtos" onPress={() => router.push('/produtos')} />}
        />
      ) : isError ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : (
        <ProductGrid products={data?.data ?? []} isLoading={isPending} skeletonCount={ids.length} />
      )}
    </StoreScreen>
  );
}
