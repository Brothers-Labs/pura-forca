import { Minus, Plus } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { colors, radius } from '@/shared/theme';

import { AppText } from './app-text';
import { IconButton } from './icon-button';

export interface QuantitySelectorProps {
  readonly value: number;
  readonly min?: number;
  readonly max: number;
  readonly onChange: (value: number) => void;
  readonly itemLabel?: string;
  readonly isDisabled?: boolean;
}

export function QuantitySelector({
  value,
  min = 1,
  max,
  onChange,
  itemLabel = 'produto',
  isDisabled = false,
}: QuantitySelectorProps) {
  return (
    <View style={styles.container} accessibilityLabel={`Quantidade de ${itemLabel}: ${value}`}>
      <IconButton
        icon={Minus}
        size={16}
        accessibilityLabel={`Diminuir quantidade de ${itemLabel}`}
        disabled={isDisabled || value <= min}
        onPress={() => onChange(value - 1)}
      />
      <AppText variant="bodyStrong" style={styles.value} accessibilityLiveRegion="polite">
        {value}
      </AppText>
      <IconButton
        icon={Plus}
        size={16}
        accessibilityLabel={`Aumentar quantidade de ${itemLabel}`}
        disabled={isDisabled || value >= max}
        onPress={() => onChange(value + 1)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
    backgroundColor: colors.background,
  },
  value: { minWidth: 28, textAlign: 'center' },
});
