import { Roboto_400Regular, Roboto_500Medium, Roboto_700Bold } from '@expo-google-fonts/roboto';
import {
  RobotoCondensed_400Regular,
  RobotoCondensed_500Medium,
  RobotoCondensed_700Bold,
} from '@expo-google-fonts/roboto-condensed';
import { useFonts } from 'expo-font';
import { Slot } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Platform } from 'react-native';

import { AppProviders } from '@/core/providers/app-providers';
import { HydrationMarker } from '@/core/providers/hydration-marker';
import { UnsavedChangesDialogHost } from '@/shared/components/unsaved-changes-dialog';

export default function RootLayout() {
  const [areFontsLoaded] = useFonts({
    Roboto_400Regular,
    Roboto_500Medium,
    Roboto_700Bold,
    RobotoCondensed_400Regular,
    RobotoCondensed_500Medium,
    RobotoCondensed_700Bold,
  });

  // Web renders immediately with system fallbacks so static HTML stays indexable.
  if (!areFontsLoaded && Platform.OS !== 'web') return null;

  return (
    <AppProviders>
      <HydrationMarker />
      <StatusBar style="light" />
      <Slot />
      <UnsavedChangesDialogHost />
    </AppProviders>
  );
}
