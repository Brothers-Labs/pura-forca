import type { ReactNode } from 'react';
import { View } from 'react-native';

export interface ListboxProps {
  readonly id: string;
  readonly label: string;
  readonly children: ReactNode;
}

/** Native apps have no listbox role; the options inside still announce themselves. */
export function Listbox({ label, children }: ListboxProps) {
  return <View accessibilityLabel={label}>{children}</View>;
}
