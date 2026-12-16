import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type {
  ProductFacetOption,
  ProductFacets,
  ProductFormat,
} from '@/features/products/models/product.schema';
import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { Checkbox } from '@/shared/components/selection-controls';
import { Divider } from '@/shared/components/surface';
import { TextField } from '@/shared/components/text-field';
import { spacing } from '@/shared/theme';
import { onlyDigits } from '@/shared/utils/document';

import type { CatalogFilters } from '../utils/catalog-url-state';

type ListFilterKey = 'brandSlugs' | 'manufacturerIds' | 'flavors' | 'netWeights' | 'formats';

interface FilterPanelProps {
  readonly filters: CatalogFilters;
  readonly facets: ProductFacets | null;
  readonly hideBrandFilter?: boolean;
  readonly hideOnSaleFilter?: boolean;
  readonly onChange: (filters: CatalogFilters) => void;
  readonly onClear: () => void;
}

function toggleValue<TValue>(values: readonly TValue[], value: TValue): TValue[] {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}

function FacetGroup({
  title,
  options,
  selected,
  onToggle,
}: {
  title: string;
  options: readonly ProductFacetOption[];
  selected: readonly string[];
  onToggle: (value: string) => void;
}) {
  if (options.length === 0) return null;
  return (
    <View style={styles.group} role="group" aria-label={title}>
      <AppText variant="label">{title}</AppText>
      {options.map((option) => (
        <Checkbox
          key={option.value}
          label={`${option.label} (${option.count})`}
          isSelected={selected.includes(option.value)}
          onToggle={() => onToggle(option.value)}
        />
      ))}
    </View>
  );
}

export function FilterPanel({
  filters,
  facets,
  hideBrandFilter = false,
  hideOnSaleFilter = false,
  onChange,
  onClear,
}: FilterPanelProps) {
  const priceKey = `${filters.minPriceInReais ?? ''}-${filters.maxPriceInReais ?? ''}`;
  const [minPrice, setMinPrice] = useState(filters.minPriceInReais?.toString() ?? '');
  const [maxPrice, setMaxPrice] = useState(filters.maxPriceInReais?.toString() ?? '');
  const [syncedPriceKey, setSyncedPriceKey] = useState(priceKey);

  // Resets the inputs when the URL price filter changes (e.g. "Limpar filtros").
  if (priceKey !== syncedPriceKey) {
    setSyncedPriceKey(priceKey);
    setMinPrice(filters.minPriceInReais?.toString() ?? '');
    setMaxPrice(filters.maxPriceInReais?.toString() ?? '');
  }

  const update = (patch: Partial<CatalogFilters>) => onChange({ ...filters, ...patch, page: 1 });
  const toggleList = (key: ListFilterKey, value: string) =>
    update({
      [key]: toggleValue(filters[key] as readonly string[], value),
    } as Partial<CatalogFilters>);

  const applyPrice = () =>
    update({
      minPriceInReais: minPrice ? Number(minPrice) : null,
      maxPriceInReais: maxPrice ? Number(maxPrice) : null,
    });

  return (
    <View style={styles.panel}>
      <View style={styles.group}>
        <Checkbox
          label="Somente disponíveis"
          isSelected={filters.onlyAvailable}
          onToggle={() => update({ onlyAvailable: !filters.onlyAvailable })}
        />
        {!hideOnSaleFilter ? (
          <Checkbox
            label="Somente promoções"
            isSelected={filters.onlyOnSale}
            onToggle={() => update({ onlyOnSale: !filters.onlyOnSale })}
          />
        ) : null}
      </View>
      <Divider />
      <FacetGroup
        title="Subcategoria"
        options={facets?.subcategories ?? []}
        selected={filters.subcategorySlug ? [filters.subcategorySlug] : []}
        onToggle={(value) =>
          update({ subcategorySlug: filters.subcategorySlug === value ? null : value })
        }
      />
      {!hideBrandFilter ? (
        <FacetGroup
          title="Marca"
          options={facets?.brands ?? []}
          selected={filters.brandSlugs}
          onToggle={(value) => toggleList('brandSlugs', value)}
        />
      ) : null}
      <FacetGroup
        title="Fabricante"
        options={facets?.manufacturers ?? []}
        selected={filters.manufacturerIds}
        onToggle={(value) => toggleList('manufacturerIds', value)}
      />
      <View style={styles.group} role="group" aria-label="Faixa de preço">
        <AppText variant="label">Faixa de preço (R$)</AppText>
        <View style={styles.priceRow}>
          <TextField
            label="Mínimo"
            value={minPrice}
            onChangeText={setMinPrice}
            formatValue={onlyDigits}
            keyboardType="number-pad"
          />
          <TextField
            label="Máximo"
            value={maxPrice}
            onChangeText={setMaxPrice}
            formatValue={onlyDigits}
            keyboardType="number-pad"
          />
        </View>
        <Button label="Aplicar preço" size="sm" variant="secondary" onPress={applyPrice} />
      </View>
      <FacetGroup
        title="Sabor"
        options={facets?.flavors ?? []}
        selected={filters.flavors}
        onToggle={(value) => toggleList('flavors', value)}
      />
      <FacetGroup
        title="Peso / quantidade"
        options={facets?.netWeights ?? []}
        selected={filters.netWeights}
        onToggle={(value) => toggleList('netWeights', value)}
      />
      <FacetGroup
        title="Formato"
        options={facets?.formats ?? []}
        selected={filters.formats}
        onToggle={(value) =>
          update({ formats: toggleValue<ProductFormat>(filters.formats, value as ProductFormat) })
        }
      />
      <Button label="Limpar filtros" variant="ghost" size="sm" onPress={onClear} />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { gap: spacing.lg },
  group: { gap: spacing.xs },
  // Wraps when the panel is narrower than two fields (e.g. the 250px catalog sidebar).
  priceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
