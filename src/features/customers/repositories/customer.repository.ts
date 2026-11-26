import type {
  Address,
  AddressInput,
  Customer,
  CustomerProfileUpdate,
} from '../models/customer.schema';

/** Every operation targets the authenticated customer ("/customers/me"). */
export interface CustomerRepository {
  getMe(): Promise<Customer>;
  updateMe(update: CustomerProfileUpdate): Promise<Customer>;
  listAddresses(): Promise<readonly Address[]>;
  createAddress(input: AddressInput): Promise<Address>;
  updateAddress(addressId: string, input: AddressInput): Promise<Address>;
  deleteAddress(addressId: string): Promise<void>;
}
