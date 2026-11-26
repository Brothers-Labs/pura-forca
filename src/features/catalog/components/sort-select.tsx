import { ArrowDownUp } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import type { ProductSort } from '@/features/products/models/product.schema';
import { Button } from '@/shared/components/button';
import { ModalDialog } from '@/shared/components/modal-dialog';
import { RadioOption } from '@/shared/components/selection-controls';

export const sortLabels: Readonly<Record<ProductSort, string>> = {
  relevance: 'Relevância',
  price_asc: 'Menor preço',
  price_desc: 'Maior preço',
  best_sellers: 'Mais vendidos',
  newest: 'Lançamentos',
  name_asc: 'Nome A-Z',
};

export function SortSelect({
  value,
  onChange,
}: {
  value: ProductSort;
  onChange: (sort: ProductSort) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <View>
      <Button
        label={`Ordenar: ${sortLabels[value]}`}
        icon={ArrowDownUp}
        variant="secondary"
        size="sm"
        onPress={() => setIsOpen(true)}
        testID="sort-select"
      />
      <ModalDialog isVisible={isOpen} title="Ordenar por" onClose={() => setIsOpen(false)}>
        <View role="radiogroup" style={{ gap: 8 }}>
          {(Object.keys(sortLabels) as ProductSort[]).map((sort) => (
            <RadioOption
              key={sort}
              label={sortLabels[sort]}
              isSelected={sort === value}
              testID={`sort-${sort}`}
              onToggle={() => {
                onChange(sort);
                setIsOpen(false);
              }}
            />
          ))}
        </View>
      </ModalDialog>
    </View>
  );
}
