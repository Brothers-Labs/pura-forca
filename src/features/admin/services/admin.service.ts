import { storeSettingsSchema } from '@/features/store/models/store-settings.schema';
import { parseOrThrow } from '@/shared/utils/validation';

import { adminResourceSchemas } from '../models/admin-resources';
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
  saveSettings(input: unknown): ReturnType<AdminRepository['saveSettings']>;
}

export function createAdminService(repository: AdminRepository): AdminService {
  return {
    list: (resource) => repository.collections[resource].list(),
    save: async (resource, entity) =>
      repository.collections[resource].save(parseOrThrow(adminResourceSchemas[resource], entity)),
    remove: (resource, id) => repository.collections[resource].remove(id),
    getDashboard: () => repository.getDashboard(),
    listOrders: () => repository.listOrders(),
    updateOrderStatus: (orderId, status, note) =>
      repository.updateOrderStatus(orderId, status, note),
    listWhatsAppOrders: () => repository.listWhatsAppOrders(),
    updateWhatsAppOrderStatus: (whatsAppOrderId, status) =>
      repository.updateWhatsAppOrderStatus(whatsAppOrderId, status),
    listCustomers: () => repository.listCustomers(),
    listCommissions: () => repository.listCommissions(),
    updateCommissionStatus: (commissionId, status) =>
      repository.updateCommissionStatus(commissionId, status),
    getSettings: () => repository.getSettings(),
    saveSettings: async (input) =>
      repository.saveSettings(parseOrThrow(storeSettingsSchema, input)),
    resetDemoData: () => repository.resetDemoData(),
  };
}
