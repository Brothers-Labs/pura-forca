import { X } from 'lucide-react-native';
import type { PropsWithChildren, ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/shared/theme';

import { AppText } from './app-text';
import { Button } from './button';
import { IconButton } from './icon-button';

export interface ModalDialogProps {
  readonly isVisible: boolean;
  readonly title: string;
  readonly onClose: () => void;
  readonly footer?: ReactNode;
  readonly placement?: 'center' | 'right';
}

/**
 * Accessible modal: RN Modal traps focus on native and react-native-web renders it in a
 * portal with aria-modal; Escape/back closes via onRequestClose.
 */
export function ModalDialog({
  isVisible,
  title,
  onClose,
  footer,
  placement = 'center',
  children,
}: PropsWithChildren<ModalDialogProps>) {
  const isDrawer = placement === 'right';
  return (
    <Modal
      visible={isVisible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      accessibilityViewIsModal
    >
      <View style={[styles.overlay, isDrawer ? styles.overlayDrawer : styles.overlayCenter]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Fechar"
        />
        <View
          style={[styles.panel, isDrawer ? styles.drawer : styles.dialog]}
          role="dialog"
          aria-modal
          aria-label={title}
        >
          <View style={styles.header}>
            <AppText variant="heading3" role="heading" style={styles.title}>
              {title}
            </AppText>
            <IconButton icon={X} accessibilityLabel="Fechar" onPress={onClose} />
          </View>
          <ScrollView contentContainerStyle={styles.body}>{children}</ScrollView>
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </View>
      </View>
    </Modal>
  );
}

export interface ConfirmDialogProps {
  readonly isVisible: boolean;
  readonly title: string;
  readonly message: string;
  readonly confirmLabel?: string;
  readonly isDestructive?: boolean;
  readonly isLoading?: boolean;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}

export function ConfirmDialog({
  isVisible,
  title,
  message,
  confirmLabel = 'Confirmar',
  isDestructive = false,
  isLoading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <ModalDialog
      isVisible={isVisible}
      title={title}
      onClose={onCancel}
      footer={
        <View style={styles.actions}>
          <Button label="Cancelar" variant="ghost" onPress={onCancel} />
          <Button
            label={confirmLabel}
            variant={isDestructive ? 'danger' : 'primary'}
            isLoading={isLoading}
            onPress={onConfirm}
          />
        </View>
      }
    >
      <AppText>{message}</AppText>
    </ModalDialog>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: colors.overlay },
  overlayCenter: { alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  overlayDrawer: { alignItems: 'flex-end' },
  panel: { backgroundColor: colors.background, overflow: 'hidden' },
  dialog: { width: '100%', maxWidth: 520, maxHeight: '90%', borderRadius: radius.lg },
  drawer: { width: '100%', maxWidth: 420, height: '100%' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: spacing.xl,
    paddingRight: spacing.sm,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { flex: 1 },
  body: { padding: spacing.xl, gap: spacing.lg },
  footer: { padding: spacing.lg, borderTopWidth: 1, borderTopColor: colors.border },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm },
});
