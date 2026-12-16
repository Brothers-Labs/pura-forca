import { useState } from 'react';

import { getErrorMessage } from '@/core/errors/app-error';
import { ActionMenu } from '@/shared/components/action-menu';
import { Button } from '@/shared/components/button';
import { ConfirmDialog } from '@/shared/components/modal-dialog';
import { EmptyState, ErrorState, LoadingIndicator } from '@/shared/components/state-views';
import { Surface } from '@/shared/components/surface';
import { toast } from '@/shared/components/toast';
import { slugify } from '@/shared/utils/text';

import { AdminShell } from '../components/admin-shell';
import {
  actionsColumn,
  DataTable,
  type DataTableBatchAction,
  type DataTableColumn,
} from '../components/data-table';
import { EntityForm, type FieldSection } from '../components/entity-form';
import { adminResourceDefinitions, type ListedAdminResource } from '../config/resource-definitions';
import {
  useAdminRemove,
  useAdminRemoveMany,
  useAdminResource,
  useAdminSave,
  useAdminSaveMany,
} from '../hooks/use-admin';
import { adminResourceSchemas } from '../models/admin-resources';
import type { AdminEntityMap } from '../repositories/admin.repository';
import { describeBatchResult, type BatchResult } from '../utils/batch';

const DEFAULT_DEACTIVATION = { label: 'Desativar', pastParticiple: 'desativado' } as const;

interface PendingBatchRemoval {
  readonly ids: readonly string[];
  readonly clearSelection: () => void;
}

function reportBatch(result: BatchResult, pastParticiple: string): void {
  const message = describeBatchResult(result, pastParticiple);
  if (result.failures.length > 0) toast.error(message);
  else toast.success(message);
}

interface AdminResourceScreenProps<Resource extends ListedAdminResource> {
  readonly resource: Resource;
  /** Overrides the editable sections (e.g. the stock screen edits only inventory). */
  readonly sections?: readonly FieldSection[];
  readonly title?: string;
  readonly allowCreate?: boolean;
}

export function AdminResourceScreen<Resource extends ListedAdminResource>({
  resource,
  sections,
  title,
  allowCreate = true,
}: AdminResourceScreenProps<Resource>) {
  const definition = adminResourceDefinitions[resource];
  type Entity = AdminEntityMap[Resource];
  const list = useAdminResource(resource);
  const save = useAdminSave(resource);
  const remove = useAdminRemove(resource);
  const saveMany = useAdminSaveMany(resource);
  const removeMany = useAdminRemoveMany(resource);
  const [editing, setEditing] = useState<Entity | null>(null);
  const [pendingRemoval, setPendingRemoval] = useState<Entity | null>(null);
  const [pendingBatchRemoval, setPendingBatchRemoval] = useState<PendingBatchRemoval | null>(null);
  const [runningActivation, setRunningActivation] = useState<boolean | null>(null);
  const { activation } = definition;
  const deactivation = activation?.deactivation ?? DEFAULT_DEACTIVATION;

  const setActive = (
    entities: readonly Entity[],
    isActive: boolean,
    clearSelection: () => void,
  ) => {
    if (!activation) return;
    const changed = entities
      .filter((entity) => activation.isActive(entity) !== isActive)
      .map((entity) => activation.withActive(entity, isActive));
    const pastParticiple = isActive ? 'ativado' : deactivation.pastParticiple;
    if (changed.length === 0) {
      toast.info(`Os registros selecionados já estão ${pastParticiple}s.`);
      clearSelection();
      return;
    }
    setRunningActivation(isActive);
    saveMany.mutate(changed, {
      onSuccess: (result) => {
        reportBatch(result, pastParticiple);
        clearSelection();
      },
      onError: (error) => toast.error(getErrorMessage(error)),
      onSettled: () => setRunningActivation(null),
    });
  };

  // Offered only with no form open: a batch change would leave the form holding stale values.
  const batchActions: readonly DataTableBatchAction<Entity>[] = editing
    ? []
    : [
        ...(activation
          ? [
              {
                key: 'ativar',
                label: 'Ativar',
                isLoading: runningActivation === true,
                onPress: (rows: readonly Entity[], clear: () => void) =>
                  setActive(rows, true, clear),
              },
              {
                key: 'desativar',
                label: deactivation.label,
                isLoading: runningActivation === false,
                onPress: (rows: readonly Entity[], clear: () => void) =>
                  setActive(rows, false, clear),
              },
            ]
          : []),
        {
          key: 'excluir',
          label: 'Excluir',
          isDestructive: true,
          onPress: (rows, clearSelection) =>
            setPendingBatchRemoval({ ids: rows.map((row) => row.id), clearSelection }),
        },
      ];
  const batchRemovalCount = pendingBatchRemoval?.ids.length ?? 0;

  // The first column holds the row title (name, code…), which identifies the row's actions.
  const describeEntity = (entity: Entity): string => {
    const title = definition.columns[0]?.render(entity);
    return typeof title === 'string' ? title : `${definition.singular} ${entity.id}`;
  };

  const columns: readonly DataTableColumn<Entity>[] = [
    ...definition.columns,
    actionsColumn((entity: Entity) => (
      <ActionMenu
        accessibilityLabel={describeEntity(entity)}
        testID={`actions-${entity.id}`}
        items={[
          { label: 'Editar', onPress: () => setEditing(entity), testID: `edit-${entity.id}` },
          { label: 'Excluir', onPress: () => setPendingRemoval(entity), isDestructive: true },
        ]}
      />
    )),
  ];

  return (
    // New records have no id yet; the key still has to differ from "no panel".
    <AdminShell
      title={title ?? definition.title}
      openPanelKey={editing ? `edit:${editing.id}` : null}
    >
      {editing ? (
        <Surface>
          <EntityForm<Entity>
            key={editing.id}
            initialValue={editing}
            sections={sections ?? definition.sections}
            schema={adminResourceSchemas[resource]}
            isSaving={save.isPending}
            error={save.error}
            onCancel={() => {
              save.reset();
              setEditing(null);
            }}
            onSave={(entity) =>
              save.mutate(entity, {
                onSuccess: () => {
                  toast.success('Alterações salvas.');
                  setEditing(null);
                },
              })
            }
          />
        </Surface>
      ) : allowCreate ? (
        <Button
          label={definition.createLabel}
          onPress={() => setEditing(definition.createEmpty())}
        />
      ) : null}
      {list.isPending ? <LoadingIndicator /> : null}
      {list.isError ? <ErrorState error={list.error} onRetry={() => void list.refetch()} /> : null}
      {list.data?.length === 0 ? <EmptyState title="Nenhum registro" /> : null}
      {list.data && list.data.length > 0 ? (
        <DataTable
          rows={list.data}
          columns={columns}
          getKey={(entity) => entity.id}
          quickFilters={definition.quickFilters}
          exportFileName={slugify(title ?? definition.title)}
          batchActions={batchActions}
        />
      ) : null}
      <ConfirmDialog
        isVisible={pendingRemoval !== null}
        title={`Excluir ${definition.singular}`}
        message="Esta ação não pode ser desfeita. Registros vinculados podem ficar inconsistentes."
        confirmLabel="Excluir"
        isDestructive
        isLoading={remove.isPending}
        onCancel={() => setPendingRemoval(null)}
        onConfirm={() =>
          pendingRemoval &&
          remove.mutate(pendingRemoval.id, {
            onSuccess: () => {
              setPendingRemoval(null);
              toast.success('Registro excluído.');
            },
          })
        }
      />
      <ConfirmDialog
        isVisible={pendingBatchRemoval !== null}
        title={
          batchRemovalCount === 1
            ? 'Excluir 1 registro?'
            : `Excluir ${batchRemovalCount} registros?`
        }
        message="Esta ação não pode ser desfeita. Registros vinculados podem ficar inconsistentes."
        confirmLabel="Excluir"
        isDestructive
        isLoading={removeMany.isPending}
        onCancel={() => setPendingBatchRemoval(null)}
        onConfirm={() =>
          pendingBatchRemoval &&
          removeMany.mutate(pendingBatchRemoval.ids, {
            onSuccess: (result) => {
              reportBatch(result, 'excluído');
              pendingBatchRemoval.clearSelection();
            },
            onError: (error) => toast.error(getErrorMessage(error)),
            onSettled: () => setPendingBatchRemoval(null),
          })
        }
      />
    </AdminShell>
  );
}
