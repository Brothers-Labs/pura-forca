import { router } from 'expo-router';
import { MessageCircle } from 'lucide-react-native';

import { useStoreSettings, useWhatsAppChannels } from '@/features/store/hooks/use-store';
import { Button } from '@/shared/components/button';

/**
 * Entry to the alternative WhatsApp checkout. It is an optional channel, so while settings or
 * numbers are loading, disabled or unavailable nothing is shown and the regular checkout stays
 * the only path.
 */
export function WhatsAppOrderButton() {
  const settings = useStoreSettings();
  const channels = useWhatsAppChannels();

  const hasActiveChannel = (channels.data?.length ?? 0) > 0;
  if (!settings.data?.whatsAppOrder.enabled || !hasActiveChannel) return null;

  return (
    <Button
      label="Comprar pelo WhatsApp"
      variant="whatsapp"
      icon={MessageCircle}
      fullWidth
      onPress={() => router.push('/checkout/whatsapp')}
      testID="cart-whatsapp-checkout"
    />
  );
}
