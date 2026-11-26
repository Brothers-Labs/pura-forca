import { Text, type TextProps } from 'react-native';

import { colors, typography, type ColorToken } from '@/shared/theme';

type Variant = keyof typeof typography;

export interface AppTextProps extends TextProps {
  readonly variant?: Variant;
  readonly color?: ColorToken;
  readonly align?: 'left' | 'center' | 'right';
  readonly uppercase?: boolean;
}

/** Single text primitive so typography always comes from the design tokens. */
export function AppText({
  variant = 'body',
  color = 'textPrimary',
  align,
  uppercase = false,
  style,
  ...props
}: AppTextProps) {
  return (
    <Text
      {...props}
      style={[
        typography[variant],
        { color: colors[color] },
        align ? { textAlign: align } : null,
        uppercase ? { textTransform: 'uppercase' } : null,
        style,
      ]}
    />
  );
}
