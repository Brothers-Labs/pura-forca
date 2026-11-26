import { Heart } from 'lucide-react-native';

import type { IconComponentProps } from '@/shared/components/button';
import { IconButton } from '@/shared/components/icon-button';
import { toast } from '@/shared/components/toast';
import { colors } from '@/shared/theme';

import { useFavoritesStore, useIsFavorite } from '../store/favorites.store';

function FilledHeart(props: IconComponentProps) {
  return <Heart {...props} color={colors.brandRed} fill={colors.brandRed} />;
}

export function FavoriteButton({
  productId,
  productName,
}: {
  productId: string;
  productName: string;
}) {
  const isFavorite = useIsFavorite(productId);
  const toggle = useFavoritesStore((state) => state.toggle);

  return (
    <IconButton
      icon={isFavorite ? FilledHeart : Heart}
      accessibilityLabel={
        isFavorite
          ? `Remover ${productName} dos favoritos`
          : `Adicionar ${productName} aos favoritos`
      }
      accessibilityState={{ selected: isFavorite }}
      onPress={() => {
        const added = toggle(productId);
        toast.info(added ? 'Adicionado aos favoritos.' : 'Removido dos favoritos.');
      }}
    />
  );
}
