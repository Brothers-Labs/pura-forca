import type { ConfigContext, ExpoConfig } from 'expo/config';

const APP_NAME = process.env.EXPO_PUBLIC_APP_NAME ?? 'Pura Força';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: APP_NAME,
  slug: 'pura-forca',
  scheme: 'puraforca',
  version: '0.1.0',
  orientation: 'portrait',
  icon: './assets/brand/app-icon.png',
  userInterfaceStyle: 'light',
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'br.com.puraforca.app',
  },
  android: {
    package: 'br.com.puraforca.app',
    adaptiveIcon: {
      foregroundImage: './assets/brand/app-icon.png',
      backgroundColor: '#1A1A1A',
    },
  },
  web: {
    bundler: 'metro',
    output: 'static',
    favicon: './assets/brand/favicon.png',
    lang: 'pt-BR',
  },
  plugins: ['expo-router', 'expo-font', 'expo-secure-store'],
  experiments: {
    typedRoutes: false,
  },
});
