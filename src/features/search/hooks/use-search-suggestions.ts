import type { Product, ProductQuery } from '@/features/products/models/product.schema';
import { useProductList } from '@/features/products/hooks/use-products';
import { useDebouncedValue } from '@/shared/hooks/use-debounced-value';

export const MIN_SUGGESTION_QUERY_LENGTH = 2;
const SUGGESTION_LIMIT = 5;
const TYPING_DEBOUNCE_IN_MS = 250;

export interface SearchSuggestions {
  /** The term the suggestions belong to; it lags the input while the shopper types. */
  readonly term: string;
  readonly products: readonly Product[];
  readonly isLoading: boolean;
}

/** Best-matching products for what is being typed, queried only after a short pause. */
export function useSearchSuggestions(query: string): SearchSuggestions {
  const term = useDebouncedValue(query.trim(), TYPING_DEBOUNCE_IN_MS);
  const isEnabled = term.length >= MIN_SUGGESTION_QUERY_LENGTH;
  const productQuery: ProductQuery = { search: term, pageSize: SUGGESTION_LIMIT };
  const { data, isFetching } = useProductList(productQuery, isEnabled);

  return {
    term,
    products: isEnabled ? (data?.data ?? []) : [],
    isLoading: isEnabled && isFetching,
  };
}
