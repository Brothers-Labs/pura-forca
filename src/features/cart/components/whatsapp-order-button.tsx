import { MessageCircle } from 'lucide-react-native';
import { Linking, StyleSheet, View } from 'react-native';

import { useStoreSettings, useWhatsAppChannels } from '@/features/store/hooks/use-store';
import type { WhatsAppChannel } from '@/features/store/models/store-settings.schema';
import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { toast } from '@/shared/components/toast';
import { spacing } from '@/shared/theme';

import type { CartItem, CartTotals } from '../models/cart.types';
import { buildWhatsAppOrderMessage, buildWhatsAppUrl } from '../utils/whatsapp-order';

interface WhatsAppOrderButtonProps {
  readonly items: readonly CartItem[];
  readonly totals: CartTotals;
  readonly couponCode: string | null;
}

/**
 * Alternative checkout: sends the cart to a sales number chosen by the admin. It is an optional
 * channel, so while settings or numbers are loading, disabled or unavailable nothing is shown
 * and the regular checkout stays the only path.
 */
export function WhatsAppOrderButton({ items, totals, couponCode }: WhatsAppOrderButtonProps) {
  const settings = useStoreSettings();
  const channels = useWhatsAppChannels();

  const activeChannels = channels.data ?? [];
  if (!settings.data?.whatsAppOrder.enabled || activeChannels.length === 0) return null;

  const storeName = settings.data.name;
  const hasSeveralChannels = activeChannels.length > 1;

  const openChat = (channel: WhatsAppChannel) => {
    const message = buildWhatsAppOrderMessage({ storeName, items, totals, couponCode });
    Linking.openURL(buildWhatsAppUrl(channel.phoneNumber, message)).catch((error: unknown) => {
      console.error('Failed to open WhatsApp chat.', error);
      toast.error(
        'Não foi possível abrir o WhatsApp. Verifique se ele está instalado e tente novamente.',
      );
    });
  };

  return (
    <View style={styles.container}>
      {hasSeveralChannels ? (
        <AppText variant="label">Comprar pelo WhatsApp com:</AppText>
      ) : null}
      {activeChannels.map((channel) => (
        <Button
          key={channel.id}
          label={hasSeveralChannels ? channel.label : 'Comprar pelo WhatsApp'}
          accessibilityLabel={`Enviar pedido pelo WhatsApp para ${channel.label}`}
          variant="whatsapp"
          icon={MessageCircle}
          fullWidth
          onPress={() => openChat(channel)}
          testID={`whatsapp-order-${channel.id}`}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
});
