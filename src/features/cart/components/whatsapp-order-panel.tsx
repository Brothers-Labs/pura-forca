import { BadgePercent, HandCoins, MessageCircle, Truck } from 'lucide-react-native';
import type { ComponentType } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { useStoreSettings, useWhatsAppChannels } from '@/features/store/hooks/use-store';
import type {
  WhatsAppChannel,
  WhatsAppOrderSettings,
} from '@/features/store/models/store-settings.schema';
import { AppText } from '@/shared/components/app-text';
import { Button, type IconComponentProps } from '@/shared/components/button';
import { Surface } from '@/shared/components/surface';
import { toast } from '@/shared/components/toast';
import { colors, spacing } from '@/shared/theme';

import type { CartItem, CartTotals } from '../models/cart.types';
import { buildWhatsAppOrderMessage, buildWhatsAppUrl } from '../utils/whatsapp-order';

type HighlightKey = keyof WhatsAppOrderSettings['highlights'];

const highlightIcons: Readonly<Record<HighlightKey, ComponentType<IconComponentProps>>> = {
  discount: BadgePercent,
  delivery: Truck,
  specialConditions: HandCoins,
};

const highlightOrder: readonly HighlightKey[] = ['discount', 'delivery', 'specialConditions'];

interface WhatsAppOrderPanelProps {
  readonly items: readonly CartItem[];
  readonly totals: CartTotals;
  readonly couponCode: string | null;
  readonly postalCode: string | null;
}

/**
 * Alternative checkout: sends the cart to a sales number chosen by the admin. It is an optional
 * channel, so while settings or numbers are loading, disabled or unavailable nothing is shown
 * and the regular checkout stays the only path.
 */
export function WhatsAppOrderPanel({
  items,
  totals,
  couponCode,
  postalCode,
}: WhatsAppOrderPanelProps) {
  const settings = useStoreSettings();
  const channels = useWhatsAppChannels();

  const whatsAppOrder = settings.data?.whatsAppOrder;
  const activeChannels = channels.data ?? [];
  if (!settings.data || !whatsAppOrder?.enabled || activeChannels.length === 0) return null;

  const storeName = settings.data.name;
  const hasSeveralChannels = activeChannels.length > 1;

  const openChat = (channel: WhatsAppChannel) => {
    const message = buildWhatsAppOrderMessage({ storeName, items, totals, couponCode, postalCode });
    Linking.openURL(buildWhatsAppUrl(channel.phoneNumber, message)).catch((error: unknown) => {
      console.error('Failed to open WhatsApp chat.', error);
      toast.error(
        'Não foi possível abrir o WhatsApp. Verifique se ele está instalado e tente novamente.',
      );
    });
  };

  return (
    <Surface title="Compre pelo WhatsApp" style={styles.panel}>
      <View style={styles.highlights}>
        {highlightOrder.map((key) => {
          const text = whatsAppOrder.highlights[key];
          if (!text) return null;
          const Icon = highlightIcons[key];
          return (
            <View key={key} style={styles.highlight}>
              <Icon size={18} color={colors.success} strokeWidth={1.8} />
              <AppText variant="small" style={styles.highlightText}>
                {text}
              </AppText>
            </View>
          );
        })}
      </View>
      <AppText variant="caption" color="textSecondary">
        Enviamos seu pedido pronto na conversa. Complete o endereço de entrega antes de enviar a
        mensagem.
      </AppText>
      {hasSeveralChannels ? <AppText variant="label">Escolha com quem falar:</AppText> : null}
      {activeChannels.map((channel) => (
        <Button
          key={channel.id}
          label={hasSeveralChannels ? channel.label : 'Comprar pelo WhatsApp'}
          accessibilityLabel={`Enviar pedido pelo WhatsApp para ${channel.label}`}
          variant="secondary"
          icon={MessageCircle}
          fullWidth
          onPress={() => openChat(channel)}
          testID={`whatsapp-order-${channel.id}`}
        />
      ))}
    </Surface>
  );
}

const styles = StyleSheet.create({
  panel: { gap: spacing.md },
  highlights: { gap: spacing.sm },
  highlight: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  highlightText: { flex: 1 },
});
