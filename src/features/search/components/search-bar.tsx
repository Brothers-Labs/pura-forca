import { router, useLocalSearchParams } from 'expo-router';
import { Search } from 'lucide-react-native';
import { useId, useRef, useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputKeyPressEvent } from 'react-native';

import type { Product } from '@/features/products/models/product.schema';
import { IconButton } from '@/shared/components/icon-button';
import { colors, fontFamilies, layout, radius, spacing } from '@/shared/theme';

import { MIN_SUGGESTION_QUERY_LENGTH, useSearchSuggestions } from '../hooks/use-search-suggestions';
import { SearchSuggestions, suggestionOptionId } from './search-suggestions';

const MAX_QUERY_LENGTH = 120;
const NO_ACTIVE_OPTION = -1;

export function SearchBar() {
  const params = useLocalSearchParams<{ q?: string }>();
  const urlQuery = typeof params.q === 'string' ? params.q : '';
  const [query, setQuery] = useState(urlQuery);
  const [syncedUrlQuery, setSyncedUrlQuery] = useState(urlQuery);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(NO_ACTIVE_OPTION);
  const isPressingSuggestion = useRef(false);
  const listId = useId();
  const suggestions = useSearchSuggestions(query);

  // Keeps the input in sync when navigation changes ?q= (derived state, no effect needed).
  if (urlQuery !== syncedUrlQuery) {
    setSyncedUrlQuery(urlQuery);
    setQuery(urlQuery);
  }

  const isExpanded = isOpen && suggestions.term.length >= MIN_SUGGESTION_QUERY_LENGTH;
  const activeProduct = isExpanded ? (suggestions.products[activeIndex] ?? null) : null;

  const close = () => {
    setIsOpen(false);
    setActiveIndex(NO_ACTIVE_OPTION);
  };

  const openProduct = (product: Product) => {
    close();
    router.push(`/produto/${product.slug}`);
  };

  const searchAll = () => {
    const trimmed = query.trim().slice(0, MAX_QUERY_LENGTH);
    if (!trimmed) return;
    close();
    router.push({ pathname: '/busca', params: { q: trimmed } });
  };

  const submit = () => (activeProduct ? openProduct(activeProduct) : searchAll());

  /** Cycles through the options and back to the input itself (no active option). */
  const moveActiveOption = (step: 1 | -1) => {
    const positions = suggestions.products.length + 1;
    if (positions === 1) return;
    setIsOpen(true);
    setActiveIndex((current) => ((current + 1 + step + positions) % positions) - 1);
  };

  const handleKeyPress = (event: TextInputKeyPressEvent) => {
    const { key } = event.nativeEvent;
    if (key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault();
      moveActiveOption(key === 'ArrowDown' ? 1 : -1);
    } else if (key === 'Escape') {
      close();
    }
  };

  const handleBlur = () => {
    if (isPressingSuggestion.current) return;
    close();
  };

  return (
    <View style={styles.wrapper}>
      <View style={styles.container} accessibilityRole="search">
        <TextInput
          value={query}
          onChangeText={(value) => {
            setQuery(value);
            setIsOpen(true);
            setActiveIndex(NO_ACTIVE_OPTION);
          }}
          onSubmitEditing={submit}
          onKeyPress={handleKeyPress}
          onFocus={() => {
            isPressingSuggestion.current = false;
            setIsOpen(true);
          }}
          onBlur={handleBlur}
          placeholder="O que você procura?"
          placeholderTextColor={colors.textMuted}
          accessibilityLabel="Buscar produtos"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isExpanded}
          aria-controls={isExpanded ? listId : undefined}
          aria-activedescendant={
            activeProduct ? suggestionOptionId(listId, activeIndex) : undefined
          }
          returnKeyType="search"
          maxLength={MAX_QUERY_LENGTH}
          style={styles.input}
          testID="search-input"
        />
        <IconButton
          icon={Search}
          accessibilityLabel="Buscar"
          onPress={submit}
          testID="search-submit"
        />
      </View>
      {isExpanded ? (
        <SearchSuggestions
          listId={listId}
          term={suggestions.term}
          products={suggestions.products}
          activeIndex={activeIndex}
          isLoading={suggestions.isLoading}
          onPressStart={() => {
            isPressingSuggestion.current = true;
          }}
          onHighlight={setActiveIndex}
          onSelectProduct={(product) => {
            isPressingSuggestion.current = false;
            openProduct(product);
          }}
          onSeeAll={() => {
            isPressingSuggestion.current = false;
            searchAll();
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1, position: 'relative', zIndex: 10 },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    paddingLeft: spacing.lg,
    minHeight: layout.minTouchTarget,
  },
  input: {
    flex: 1,
    minHeight: layout.minTouchTarget,
    fontFamily: fontFamilies.regular,
    fontSize: 15,
    color: colors.textPrimary,
  },
});
