import { parseOrThrow } from '@/shared/utils/validation';

import {
  addressInputSchema,
  customerProfileUpdateSchema,
  type Address,
  type Customer,
} from '../models/customer.schema';
import type { CustomerRepository } from '../repositories/customer.repository';

export interface CustomerService {
  getMe(): Promise<Customer>;
  updateMe(input: unknown): Promise<Customer>;
  listAddresses(): Promise<readonly Address[]>;
  saveAddress(addressId: string | null, input: unknown): Promise<Address>;
  deleteAddress(addressId: string): Promise<void>;
}

export function createCustomerService(repository: CustomerRepository): CustomerService {
  return {
    getMe: () => repository.getMe(),
    updateMe: async (input) =>
      repository.updateMe(parseOrThrow(customerProfileUpdateSchema, input)),
    listAddresses: () => repository.listAddresses(),
    saveAddress: async (addressId, input) => {
      const address = parseOrThrow(addressInputSchema, input);
      return addressId
        ? repository.updateAddress(addressId, address)
        : repository.createAddress(address);
    },
    deleteAddress: (addressId) => repository.deleteAddress(addressId),
  };
}
