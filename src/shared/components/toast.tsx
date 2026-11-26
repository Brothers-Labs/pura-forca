import { CircleAlert, CircleCheck, Info, X } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';

import { colors, radius, spacing } from '@/shared/theme';
import { generateId } from '@/shared/utils/id';

import { AppText } from './app-text';
import { IconButton } from './icon-button';

type ToastTone = 'success' | 'error' | 'info';

interface ToastMessage {
  readonly id: string;
  readonly tone: ToastTone;
  readonly message: string;
}

interface ToastState {
  readonly messages: readonly ToastMessage[];
  show(tone: ToastTone, message: string): void;
  dismiss(id: string): void;
}

const TOAST_DURATION_IN_MS = 4000;
const MAX_VISIBLE_TOASTS = 3;

export const useToastStore = create<ToastState>()((set, get) => ({
  messages: [],
  show: (tone, message) => {
    const id = generateId('toast');
    set((state) => ({
      messages: [...state.messages, { id, tone, message }].slice(-MAX_VISIBLE_TOASTS),
    }));
    setTimeout(() => get().dismiss(id), TOAST_DURATION_IN_MS);
  },
  dismiss: (id) => set((state) => ({ messages: state.messages.filter((item) => item.id !== id) })),
}));

export const toast = {
  success: (message: string) => useToastStore.getState().show('success', message),
  error: (message: string) => useToastStore.getState().show('error', message),
  info: (message: string) => useToastStore.getState().show('info', message),
};

const toneIcons = { success: CircleCheck, error: CircleAlert, info: Info } as const;
const toneColors = { success: colors.success, error: colors.danger, info: colors.info } as const;

export function ToastHost() {
  const messages = useToastStore((state) => state.messages);
  const dismiss = useToastStore((state) => state.dismiss);
  const insets = useSafeAreaInsets();

  return (
    <View
      pointerEvents="box-none"
      style={[styles.host, { bottom: insets.bottom + spacing.lg }]}
      accessibilityLiveRegion="polite"
      role="status"
    >
      {messages.map((item) => {
        const Icon = toneIcons[item.tone];
        return (
          <View key={item.id} style={styles.toast}>
            <Icon size={18} color={toneColors[item.tone]} />
            <AppText variant="small" color="textInverse" style={styles.message}>
              {item.message}
            </AppText>
            <IconButton
              icon={X}
              size={16}
              color={colors.textInverse}
              accessibilityLabel="Fechar mensagem"
              onPress={() => dismiss(item.id)}
            />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    maxWidth: 480,
    width: '100%',
    paddingLeft: spacing.lg,
    backgroundColor: colors.dark,
    borderRadius: radius.md,
  },
  message: { flex: 1 },
});
