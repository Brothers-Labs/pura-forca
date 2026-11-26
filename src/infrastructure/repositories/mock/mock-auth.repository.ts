import { AppError } from '@/core/errors/app-error';
import type {
  AuthSession,
  ChangePasswordInput,
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
} from '@/features/auth/models/auth.schema';
import type { AuthRepository } from '@/features/auth/repositories/auth.repository';
import type { Customer } from '@/features/customers/models/customer.schema';
import type { MockAccount } from '@/mocks/seeds';
import { addDays, nowIso } from '@/shared/utils/date';
import { generateId } from '@/shared/utils/id';

import type { MockDatabase } from './mock-database';
import { createMockPasswordDigest, type MockRuntime } from './mock-runtime';
import { requireCurrentUser, type CurrentUserReader } from './mock-session';

const SESSION_DURATION_IN_DAYS = 7;
const RESET_TOKEN_DURATION_IN_DAYS = 1;

function toCustomer({ mockPasswordDigest: _digest, ...customer }: MockAccount): Customer {
  return customer;
}

function createSession(account: MockAccount): AuthSession {
  return {
    user: toCustomer(account),
    accessToken: `mock-token-${account.id}`,
    expiresAt: addDays(nowIso(), SESSION_DURATION_IN_DAYS),
  };
}

export class MockAuthRepository implements AuthRepository {
  constructor(
    private readonly database: MockDatabase,
    private readonly runtime: MockRuntime,
    private readonly readCurrentUser: CurrentUserReader,
  ) {}

  async login(input: LoginInput) {
    await this.runtime.delay();
    const accounts = await this.database.read('accounts');
    const account = accounts.find((candidate) => candidate.email === input.email);
    // Same error for unknown e-mail and wrong password prevents account enumeration.
    if (!account || account.mockPasswordDigest !== createMockPasswordDigest(input.password)) {
      throw new AppError('INVALID_CREDENTIALS');
    }
    return createSession(account);
  }

  async register(input: RegisterInput) {
    await this.runtime.delay();
    const accounts = await this.database.read('accounts');
    if (accounts.some((candidate) => candidate.email === input.email)) {
      throw new AppError('EMAIL_ALREADY_REGISTERED');
    }
    const account: MockAccount = {
      id: generateId('customer'),
      name: input.name,
      email: input.email,
      phone: input.phone,
      cpf: null,
      role: 'customer',
      partnerId: null,
      communicationPreferences: { email: input.acceptsMarketing, whatsapp: false },
      createdAt: nowIso(),
      mockPasswordDigest: createMockPasswordDigest(input.password),
    };
    await this.database.write('accounts', [...accounts, account]);
    return createSession(account);
  }

  async logout() {
    await this.runtime.delay();
  }

  async requestPasswordReset(input: ForgotPasswordInput) {
    await this.runtime.delay();
    const accounts = await this.database.read('accounts');
    if (!accounts.some((candidate) => candidate.email === input.email)) {
      return { demoToken: null };
    }
    const token = generateId('reset');
    await this.database.update('passwordResets', (resets) => [
      ...resets.filter((reset) => reset.email !== input.email),
      { token, email: input.email, expiresAt: addDays(nowIso(), RESET_TOKEN_DURATION_IN_DAYS) },
    ]);
    return { demoToken: token };
  }

  async resetPassword(input: ResetPasswordInput) {
    await this.runtime.delay();
    const resets = await this.database.read('passwordResets');
    const reset = resets.find((candidate) => candidate.token === input.token.trim());
    if (!reset || new Date(reset.expiresAt) < new Date()) {
      throw new AppError('VALIDATION_FAILED', 'Código de redefinição inválido ou expirado.');
    }
    await this.database.update('accounts', (accounts) =>
      accounts.map((account) =>
        account.email === reset.email
          ? { ...account, mockPasswordDigest: createMockPasswordDigest(input.password) }
          : account,
      ),
    );
    await this.database.write(
      'passwordResets',
      resets.filter((candidate) => candidate.token !== reset.token),
    );
  }

  async changePassword(input: ChangePasswordInput) {
    await this.runtime.delay();
    const user = requireCurrentUser(this.readCurrentUser);
    const accounts = await this.database.read('accounts');
    const account = accounts.find((candidate) => candidate.id === user.id);
    if (
      !account ||
      account.mockPasswordDigest !== createMockPasswordDigest(input.currentPassword)
    ) {
      throw new AppError('INVALID_CREDENTIALS', 'Senha atual incorreta.');
    }
    await this.database.write(
      'accounts',
      accounts.map((candidate) =>
        candidate.id === user.id
          ? { ...candidate, mockPasswordDigest: createMockPasswordDigest(input.password) }
          : candidate,
      ),
    );
  }
}
