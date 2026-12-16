import {
  buildCustomerDirectory,
  type CustomerDirectoryEntry,
} from '@/features/customers/utils/customer-directory';
import { storeSettingsSchema } from '@/features/store/models/store-settings.schema';
import { parseOrThrow } from '@/shared/utils/validation';

import { adminResourceSchemas } from '../models/admin-resources';
import { runBatch, type BatchResult } from '../utils/batch';
import type {
  AdminEntityMap,
  AdminRepository,
  AdminResource,
} from '../repositories/admin.repository';

export interface AdminService extends Omit<AdminRepository, 'collections' | 'saveSettings'> {
  list<Resource extends AdminResource>(
    resource: Resource,
  ): Promise<readonly AdminEntityMap[Resource][]>;
  save<Resource extends AdminResource>(
    resource: Resource,
    entity: unknown,
  ): Promise<AdminEntityMap[Resource]>;
  remove(resource: AdminResource, id: string): Promise<void>;
  /** Saves each record on its own, validated like `save`; failures do not stop the rest. */
  saveMany<Resource extends AdminResource>(
    resource: Resource,
    entities: readonly AdminEntityMap[Resource][],
  ): Promise<BatchResult>;
  removeMany(resource: AdminResource, ids: readonly string[]): Promise<BatchResult>;
  saveSettings(input: unknown): ReturnType<AdminRepository['saveSettings']>;
  /** Accounts and WhatsApp contacts as one customer list. */
  listCustomerDirectory(): Promise<CustomerDirectoryEntry[]>;
}

export function createAdminService(repository: AdminRepository): AdminService {
  const save: AdminService['save'] = async (resource, entity) =>
    repository.collections[resource].save(parseOrThrow(adminResourceSchemas[resource], entity));
  const remove: AdminService['remove'] = (resource, id) =>
    repository.collections[resource].remove(id);
  return {
    list: (resource) => repository.collections[resource].list(),
    save,
    remove,
    saveMany: (resource, entities) =>
      runBatch(
        entities,
        (entity) => entity.id,
        (entity) => save(resource, entity),
      ),
    removeMany: (resource, ids) =>
      runBatch(
        ids,
        (id) => id,
        (id) => remove(resource, id),
      ),
    getDashboard: () => repository.getDashboard(),
    listOrders: () => repository.listOrders(),
    updateOrderStatus: (orderId, status, note) =>
      repository.updateOrderStatus(orderId, status, note),
    listWhatsAppOrders: () => repository.listWhatsAppOrders(),
    updateWhatsAppOrderStatus: (whatsAppOrderId, status) =>
      repository.updateWhatsAppOrderStatus(whatsAppOrderId, status),
    listCustomers: () => repository.listCustomers(),
    listCustomerContacts: () => repository.listCustomerContacts(),
    listCustomerDirectory: async () => {
      const [accounts, contacts] = await Promise.all([
        repository.listCustomers(),
        repository.listCustomerContacts(),
      ]);
      return buildCustomerDirectory(accounts, contacts);
    },
    listCommissions: () => repository.listCommissions(),
    updateCommissionStatus: (commissionId, status) =>
      repository.updateCommissionStatus(commissionId, status),
    getSettings: () => repository.getSettings(),
    saveSettings: async (input) =>
      repository.saveSettings(parseOrThrow(storeSettingsSchema, input)),
    resetDemoData: () => repository.resetDemoData(),
  };
}
