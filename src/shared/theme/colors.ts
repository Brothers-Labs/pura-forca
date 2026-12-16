export const colors = {
  background: '#FFFFFF',
  backgroundSecondary: '#F2F2F2',
  surface: '#E9E9E9',
  productCard: '#E6E6E6',
  border: '#DADADA',
  borderStrong: '#BDBDBD',
  textPrimary: '#171A1D',
  textSecondary: '#5C5C5C',
  textMuted: '#6E6E6E',
  textInverse: '#FFFFFF',
  textInverseMuted: '#B9BDC1',
  dark: '#202529',
  darkSurface: '#2B3035',
  darkBorder: '#3A4046',
  /** Edge color of the original logo artwork, so the logo blends into the surface behind it. */
  brandBackground: '#0B090B',
  brandRed: '#C8102E',
  /** WhatsApp brand green, reserved for the actions that open a WhatsApp chat. */
  whatsapp: '#25D366',
  whatsappHover: '#1EBE5A',
  success: '#1E7B3A',
  successSurface: '#E6F2E9',
  warning: '#8A5A00',
  warningSurface: '#FBF1DC',
  danger: '#B3261E',
  dangerSurface: '#F9E5E4',
  info: '#24506E',
  infoSurface: '#E4EEF5',
  focus: '#1F5FBF',
  overlay: 'rgba(23, 26, 29, 0.48)',
} as const;

export type ColorToken = keyof typeof colors;
