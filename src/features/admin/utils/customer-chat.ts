import { phoneSchema } from '@/features/customers/models/customer.schema';
import type { ActionMenuItem } from '@/shared/components/action-menu';

/** A lead can have no phone; never offer a chat link to a fabricated or incomplete number. */
export function customerChatActions(
  phone: string,
  openChat: (phone: string) => void,
): readonly ActionMenuItem[] {
  const parsed = phoneSchema.safeParse(phone);
  return parsed.success
    ? [{ label: 'Conversar com o cliente', onPress: () => openChat(parsed.data) }]
    : [];
}
