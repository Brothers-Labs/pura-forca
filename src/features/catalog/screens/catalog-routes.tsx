import { useLocalSearchParams } from 'expo-router';

import { useBrands, useCategoryTree } from '@/features/catalog/hooks/use-catalog';
import { StoreScreen } from '@/features/store/components/store-screen';
import { Seo } from '@/shared/components/seo';
import { EmptyState, ErrorState, LoadingIndicator } from '@/shared/components/state-views';
import { useIsHydrated } from '@/shared/hooks/use-is-hydrated';

import { CatalogScreen } from './catalog-screen';

const home = { label: 'Início', href: '/' as const };

export function AllProductsScreen() {
  return (
    <CatalogScreen
      title="Todos os produtos"
      seoTitle="Todos os produtos | Pura Força Suplementos"
      seoDescription="Catálogo completo de suplementos e acessórios da Pura Força."
      path="/produtos"
      breadcrumb={[home, { label: 'Produtos' }]}
      scope={{}}
    />
  );
}

export function OffersScreen() {
  return (
    <CatalogScreen
      title="Ofertas"
      seoTitle="Ofertas | Pura Força Suplementos"
      seoDescription="Produtos com preço promocional na Pura Força."
      path="/ofertas"
      breadcrumb={[home, { label: 'Ofertas' }]}
      scope={{ onSale: true }}
      emptyMessage="Não há ofertas ativas no momento."
    />
  );
}

export function SearchScreen() {
  const { q } = useLocalSearchParams<{ q?: string }>();
  const isHydrated = useIsHydrated();
  // The static page is prerendered without a query, so the term is applied after hydration.
  const term = isHydrated && typeof q === 'string' ? q.trim() : '';
  return (
    <CatalogScreen
      title={term ? `Resultados para “${term}”` : 'Buscar produtos'}
      seoTitle={`Busca${term ? `: ${term}` : ''} | Pura Força Suplementos`}
      seoDescription="Resultados da busca de produtos na Pura Força."
      path="/busca"
      breadcrumb={[home, { label: 'Busca' }]}
      scope={term ? { search: term } : {}}
      emptyMessage="Tente outros termos ou navegue pelas categorias."
    />
  );
}

function MissingScope({ title }: { title: string }) {
  return (
    <StoreScreen>
      <Seo title={`${title} | Pura Força`} description={title} path="/404" noIndex />
      <EmptyState title={title} description="Verifique o endereço ou navegue pelas categorias." />
    </StoreScreen>
  );
}

export function CategoryScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { data: tree, isPending, isError, error, refetch } = useCategoryTree();

  if (isPending)
    return (
      <StoreScreen>
        <LoadingIndicator />
      </StoreScreen>
    );
  if (isError)
    return (
      <StoreScreen>
        <ErrorState error={error} onRetry={() => void refetch()} />
      </StoreScreen>
    );

  const category = tree.all.find((item) => item.slug === slug);
  if (!category) return <MissingScope title="Categoria não encontrada" />;
  const parent = category.parentId
    ? tree.all.find((item) => item.id === category.parentId)
    : undefined;

  return (
    <CatalogScreen
      title={category.name}
      description={category.description}
      seoTitle={category.seo.title}
      seoDescription={category.seo.description}
      path={`/categorias/${category.slug}`}
      breadcrumb={[
        home,
        { label: 'Produtos', href: '/produtos' },
        ...(parent ? [{ label: parent.name, href: `/categorias/${parent.slug}` as const }] : []),
        { label: category.name },
      ]}
      scope={
        parent
          ? { categorySlug: parent.slug, subcategorySlug: category.slug }
          : { categorySlug: category.slug }
      }
    />
  );
}

export function BrandScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { data: brands, isPending, isError, error, refetch } = useBrands();

  if (isPending)
    return (
      <StoreScreen>
        <LoadingIndicator />
      </StoreScreen>
    );
  if (isError)
    return (
      <StoreScreen>
        <ErrorState error={error} onRetry={() => void refetch()} />
      </StoreScreen>
    );

  const brand = brands.find((item) => item.slug === slug);
  if (!brand) return <MissingScope title="Marca não encontrada" />;

  return (
    <CatalogScreen
      title={brand.name}
      seoTitle={`${brand.name} | Pura Força Suplementos`}
      seoDescription={`Produtos ${brand.name} na Pura Força Suplementos.`}
      path={`/marcas/${brand.slug}`}
      breadcrumb={[home, { label: 'Marcas' }, { label: brand.name }]}
      scope={{ brandSlugs: [brand.slug] }}
    />
  );
}
