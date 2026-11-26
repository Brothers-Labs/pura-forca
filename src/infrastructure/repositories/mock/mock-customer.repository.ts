import { AppError } from '@/core/errors/app-error';
import type {
  Address,
  AddressInput,
  CustomerProfileUpdate,
} from '@/features/customers/models/customer.schema';
import type { CustomerRepository } from '@/features/customers/repositories/customer.repository';
import { generateId } from '@/shared/utils/id';

import type { MockDatabase } from './mock-database';
import type { MockRuntime } from './mock-runtime';
import { requireCurrentUser, type CurrentUserReader } from './mock-session';

/** Keeps exactly one default address per customer. */
function normalizeDefaults(addresses: Address[], customerId: string, defaultId: string | null) {
  const owned = addresses.filter((address) => address.customerId === customerId);
  const resolvedDefaultId =
    defaultId ?? owned.find((address) => address.isDefault)?.id ?? owned[0]?.id;
  return addresses.map((address) =>
    address.customerId === customerId
      ? { ...address, isDefault: address.id === resolvedDefaultId }
      : address,
  );
}

export class MockCustomerRepository implements CustomerRepository {
  constructor(
    private readonly database: MockDatabase,
    private readonly runtime: MockRuntime,
    private readonly readCurrentUser: CurrentUserReader,
  ) {}

  async getMe() {
    await this.runtime.delay();
    const user = requireCurrentUser(this.readCurrentUser);
    const accounts = await this.database.read('accounts');
    const account = accounts.find((candidate) => candidate.id === user.id);
    if (!account) throw new AppError('UNAUTHORIZED');
    const { mockPasswordDigest: _digest, ...customer } = account;
    return customer;
  }

  async updateMe(update: CustomerProfileUpdate) {
    await this.runtime.delay();
    const user = requireCurrentUser(this.readCurrentUser);
    await this.database.update('accounts', (accounts) =>
      accounts.map((account) => (account.id === user.id ? { ...account, ...update } : account)),
    );
    return this.getMe();
  }

  async listAddresses() {
    await this.runtime.delay();
    const user = requireCurrentUser(this.readCurrentUser);
    const addresses = await this.database.read('addresses');
    return addresses
      .filter((address) => address.customerId === user.id)
      .sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
  }

  async createAddress(input: AddressInput) {
    await this.runtime.delay();
    const user = requireCurrentUser(this.readCurrentUser);
    const address: Address = { ...input, id: generateId('address'), customerId: user.id };
    await this.database.update('addresses', (addresses) =>
      normalizeDefaults([...addresses, address], user.id, input.isDefault ? address.id : null),
    );
    return address;
  }

  async updateAddress(addressId: string, input: AddressInput) {
    await this.runtime.delay();
    const user = requireCurrentUser(this.readCurrentUser);
    const addresses = await this.database.read('addresses');
    const existing = addresses.find(
      (address) => address.id === addressId && address.customerId === user.id,
    );
    if (!existing) throw new AppError('NOT_FOUND', 'Endereço não encontrado.');
    const updated: Address = { ...existing, ...input };
    await this.database.write(
      'addresses',
      normalizeDefaults(
        addresses.map((address) => (address.id === addressId ? updated : address)),
        user.id,
        input.isDefault ? addressId : null,
      ),
    );
    return updated;
  }

  async deleteAddress(addressId: string) {
    await this.runtime.delay();
    const user = requireCurrentUser(this.readCurrentUser);
    await this.database.update('addresses', (addresses) =>
      normalizeDefaults(
        addresses.filter(
          (address) => !(address.id === addressId && address.customerId === user.id),
        ),
        user.id,
        null,
      ),
    );
  }
}
