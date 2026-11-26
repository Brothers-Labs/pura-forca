import type { TextStyle } from 'react-native';

export const fontFamilies = {
  regular: 'Roboto_400Regular',
  medium: 'Roboto_500Medium',
  bold: 'Roboto_700Bold',
  condensedRegular: 'RobotoCondensed_400Regular',
  condensedMedium: 'RobotoCondensed_500Medium',
  condensedBold: 'RobotoCondensed_700Bold',
} as const;

type TypographyVariant =
  | 'display'
  | 'heading1'
  | 'heading2'
  | 'heading3'
  | 'body'
  | 'bodyStrong'
  | 'small'
  | 'caption'
  | 'label'
  | 'price'
  | 'priceLarge'
  | 'button'
  | 'nav';

export const typography: Readonly<Record<TypographyVariant, TextStyle>> = {
  display: { fontFamily: fontFamilies.condensedRegular, fontSize: 44, lineHeight: 50 },
  heading1: { fontFamily: fontFamilies.condensedMedium, fontSize: 30, lineHeight: 36 },
  heading2: { fontFamily: fontFamilies.condensedMedium, fontSize: 24, lineHeight: 30 },
  heading3: { fontFamily: fontFamilies.condensedMedium, fontSize: 18, lineHeight: 24 },
  body: { fontFamily: fontFamilies.regular, fontSize: 15, lineHeight: 22 },
  bodyStrong: { fontFamily: fontFamilies.medium, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: fontFamilies.regular, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: fontFamilies.regular, fontSize: 12, lineHeight: 16 },
  label: { fontFamily: fontFamilies.medium, fontSize: 13, lineHeight: 18 },
  price: { fontFamily: fontFamilies.condensedBold, fontSize: 21, lineHeight: 26 },
  priceLarge: { fontFamily: fontFamilies.condensedBold, fontSize: 32, lineHeight: 38 },
  button: {
    fontFamily: fontFamilies.condensedMedium,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: 0.4,
  },
  nav: { fontFamily: fontFamilies.condensedMedium, fontSize: 16, lineHeight: 22 },
};
