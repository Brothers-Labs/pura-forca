import type { Session, User } from '@supabase/supabase-js';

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
import type {
  Address,
  AddressInput,
  Customer,
  CustomerProfileUpdate,
} from '@/features/customers/models/customer.schema';
import type { CustomerRepository } from '@/features/customers/repositories/customer.repository';
import {
  toAddress,
  toAddressRow,
  toAuthSession,
  toCustomer,
  userMetadataSchema,
  type UserMetadata,
} from '@/infrastructure/supabase/mappers/account.mapper';
import type { PuraForcaSupabaseClient } from '@/infrastructure/supabase/supabase-client';
import {
  toAppErrorFromAuth,
  toAppErrorFromPostgrest,
  unwrap,
} from '@/infrastructure/supabase/supabase-errors';

/** Loads the authenticated account (auth user + profile + roles) shared by both repositories. */
export class SupabaseAccountReader {
  constructor(private readonly client: PuraForcaSupabaseClient) {}

  /** Validates the session against the Auth server instead of trusting local storage. */
  async requireUser(): Promise<User> {
    const { data, error } = await this.client.auth.getUser();
    if (error || !data.user) throw new AppError('UNAUTHORIZED');
    return data.user;
  }

  async loadCustomer(user: User): Promise<Customer> {
    const [profile, roles, memberships] = await Promise.all([
      this.client
        .from('profiles')
        .select('full_name, phone, created_at')
        .eq('id', user.id)
        .single()
        .then((result) => unwrap(result, 'UNAUTHORIZED')),
      this.client.from('user_roles').select('role').eq('user_id', user.id).then(unwrap),
      this.client
        .from('partner_members')
        .select('partner_id')
        .eq('user_id', user.id)
        .eq('active', true)
        .limit(1)
        .then(unwrap),
    ]);
    return toCustomer({
      user,
      profile,
      roles: roles.map((row) => row.role),
      partnerId: memberships[0]?.partner_id ?? null,
    });
  }

  /**
   * The signup trigger creates an empty profile. When e-mail confirmation is enabled the
   * profile cannot be filled at signup (there is no session yet), so the first login copies
   * the name and phone collected at registration from the user metadata.
   */
  async completeProfileFromMetadata(user: User): Promise<void> {
    const metadata = userMetadataSchema.parse(user.user_metadata);
    if (!metadata.full_name) return;
    const { data: profile, error } = await this.client
      .from('profiles')
      .select('full_name')
      .eq('id', user.id)
      .single();
    if (error) throw toAppErrorFromPostgrest(error);
    if (profile.full_name) return;
    unwrap(
      await this.client
        .from('profiles')
        .update({ full_name: metadata.full_name, phone: metadata.phone ?? null })
        .eq('id', user.id)
        .select('id')
        .single(),
    );
  }
}

export class SupabaseAuthRepository implements AuthRepository {
  constructor(
    private readonly client: PuraForcaSupabaseClient,
    private readonly accounts: SupabaseAccountReader,
    private readonly siteUrl: string,
  ) {}

  async login(input: LoginInput) {
    const { data, error } = await this.client.auth.signInWithPassword(input);
    if (error) throw toAppErrorFromAuth(error);
    return this.createSession(data.session, data.user);
  }

  async register(input: RegisterInput) {
    const metadata: UserMetadata & { terms_accepted_at: string } = {
      full_name: input.name,
      phone: input.phone,
      communication_preferences: { email: input.acceptsMarketing, whatsapp: false },
      terms_accepted_at: new Date().toISOString(),
    };
    const { data, error } = await this.client.auth.signUp({
      email: input.email,
      password: input.password,
      options: { data: metadata, emailRedirectTo: `${this.siteUrl}/entrar` },
    });
    if (error) throw toAppErrorFromAuth(error);
    // With confirmation enabled, an existing e-mail yields an obfuscated user without identities.
    if (data.user?.identities?.length === 0) throw new AppError('EMAIL_ALREADY_REGISTERED');
    if (!data.session || !data.user) throw new AppError('EMAIL_CONFIRMATION_REQUIRED');
    return this.createSession(data.session, data.user);
  }

  async logout() {
    // "local" ends this device only; other devices keep their sessions.
    const { error } = await this.client.auth.signOut({ scope: 'local' });
    if (error) throw toAppErrorFromAuth(error);
  }

  async requestPasswordReset(input: ForgotPasswordInput) {
    const { error } = await this.client.auth.resetPasswordForEmail(input.email, {
      redirectTo: `${this.siteUrl}/redefinir-senha`,
    });
    if (error) throw toAppErrorFromAuth(error);
    return { demoToken: null };
  }

  /** `token` is the recovery TokenHash delivered by the e-mail template link. */
  async resetPassword(input: ResetPasswordInput) {
    const verification = await this.client.auth.verifyOtp({
      token_hash: input.token.trim(),
      type: 'recovery',
    });
    if (verification.error) throw toAppErrorFromAuth(verification.error);
    const update = await this.client.auth.updateUser({ password: input.password });
    if (update.error) throw toAppErrorFromAuth(update.error);
    // The customer signs in again with the new password, as in the other data sources.
    await this.logout();
  }

  async changePassword(input: ChangePasswordInput) {
    const user = await this.accounts.requireUser();
    if (!user.email) throw new AppError('UNAUTHORIZED');
    const verification = await this.client.auth.signInWithPassword({
      email: user.email,
      password: input.currentPassword,
    });
    if (verification.error) {
      const error = toAppErrorFromAuth(verification.error);
      throw error.code === 'INVALID_CREDENTIALS'
        ? new AppError('INVALID_CREDENTIALS', 'Senha atual incorreta.')
        : error;
    }
    const update = await this.client.auth.updateUser({ password: input.password });
    if (update.error) throw toAppErrorFromAuth(update.error);
  }

  /** Builds the domain session for an Auth session; also used to restore persisted sessions. */
  async createSession(session: Session, user: User): Promise<AuthSession> {
    await this.accounts.completeProfileFromMetadata(user);
    return toAuthSession(session, await this.accounts.loadCustomer(user));
  }
}

export class SupabaseCustomerRepository implements CustomerRepository {
  constructor(
    private readonly client: PuraForcaSupabaseClient,
    private readonly accounts: SupabaseAccountReader,
  ) {}

  async getMe() {
    return this.accounts.loadCustomer(await this.accounts.requireUser());
  }

  async updateMe(update: CustomerProfileUpdate) {
    if (update.cpf !== null) {
      throw new AppError('NOT_IMPLEMENTED', 'O cadastro de CPF ainda não está disponível.');
    }
    const user = await this.accounts.requireUser();
    unwrap(
      await this.client
        .from('profiles')
        .update({ full_name: update.name, phone: update.phone })
        .eq('id', user.id)
        .select('id')
        .single(),
    );
    const { data, error } = await this.client.auth.updateUser({
      data: { communication_preferences: update.communicationPreferences },
    });
    if (error) throw toAppErrorFromAuth(error);
    return this.accounts.loadCustomer(data.user);
  }

  async listAddresses(): Promise<readonly Address[]> {
    const user = await this.accounts.requireUser();
    const rows = unwrap(
      await this.client
        .from('addresses')
        .select('*')
        .eq('user_id', user.id)
        .order('is_default', { ascending: false })
        .order('created_at'),
    );
    return rows.map(toAddress);
  }

  async createAddress(input: AddressInput) {
    const user = await this.accounts.requireUser();
    const existing = await this.listAddresses();
    const isDefault = input.isDefault || existing.length === 0;
    if (isDefault) await this.clearDefault(user.id);
    const row = unwrap(
      await this.client
        .from('addresses')
        .insert(toAddressRow({ ...input, isDefault }, user.id))
        .select('*')
        .single(),
    );
    return toAddress(row);
  }

  async updateAddress(addressId: string, input: AddressInput) {
    const user = await this.accounts.requireUser();
    if (input.isDefault) await this.clearDefault(user.id, addressId);
    const { user_id: _owner, ...changes } = toAddressRow(input, user.id);
    const { data, error } = await this.client
      .from('addresses')
      .update(changes)
      .eq('id', addressId)
      .eq('user_id', user.id)
      .select('*')
      .maybeSingle();
    if (error) throw toAppErrorFromPostgrest(error);
    if (!data) throw new AppError('NOT_FOUND', 'Endereço não encontrado.');
    await this.ensureDefaultExists(user.id);
    return toAddress(data);
  }

  async deleteAddress(addressId: string) {
    const user = await this.accounts.requireUser();
    unwrap(
      await this.client
        .from('addresses')
        .delete()
        .eq('id', addressId)
        .eq('user_id', user.id)
        .select('id'),
    );
    await this.ensureDefaultExists(user.id);
  }

  /**
   * The unique partial index allows a single default per user, so the previous default is
   * cleared before another one is set. These steps are not atomic; a concurrent edit can only
   * leave the customer without a default, which ensureDefaultExists repairs on the next write.
   */
  private async clearDefault(userId: string, exceptAddressId?: string) {
    let query = this.client
      .from('addresses')
      .update({ is_default: false })
      .eq('user_id', userId)
      .eq('is_default', true);
    if (exceptAddressId) query = query.neq('id', exceptAddressId);
    unwrap(await query.select('id'));
  }

  private async ensureDefaultExists(userId: string) {
    const rows = unwrap(
      await this.client
        .from('addresses')
        .select('id, is_default')
        .eq('user_id', userId)
        .order('created_at'),
    );
    const first = rows[0];
    if (!first || rows.some((row) => row.is_default)) return;
    unwrap(
      await this.client
        .from('addresses')
        .update({ is_default: true })
        .eq('id', first.id)
        .select('id'),
    );
  }
}
