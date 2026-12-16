import { useHistoryBackGuard } from '@/shared/hooks/use-history-back-guard';
import { useUnsavedChangesStore } from '@/shared/store/unsaved-changes.store';

import { ConfirmDialog } from './modal-dialog';

/**
 * Single confirmation for in-app navigation that would discard unsaved edits. Mounted once at
 * the root, because the router keeps previous screens (and their dialogs) mounted.
 */
export function UnsavedChangesDialogHost() {
  useHistoryBackGuard();
  const isVisible = useUnsavedChangesStore((state) => state.pendingLeave !== null);
  const confirmLeave = useUnsavedChangesStore((state) => state.confirmLeave);
  const cancelLeave = useUnsavedChangesStore((state) => state.cancelLeave);
  return (
    <ConfirmDialog
      isVisible={isVisible}
      title="Sair sem salvar?"
      message="Há alterações não salvas nesta página. Elas serão perdidas se você continuar."
      confirmLabel="Sair sem salvar"
      isDestructive
      onCancel={cancelLeave}
      onConfirm={confirmLeave}
    />
  );
}
