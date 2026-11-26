import type { z } from 'zod';

import { parseOrThrow } from '@/shared/utils/validation';

import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  type AuthSession,
  type PasswordResetRequestResult,
} from '../models/auth.schema';
import type { AuthRepository } from '../repositories/auth.repository';

export interface SessionSink {
  setSession(session: AuthSession): void;
  clearSession(): void;
}

export interface AuthService {
  login(input: z.input<typeof loginSchema>): Promise<AuthSession>;
  register(input: z.input<typeof registerSchema>): Promise<AuthSession>;
  logout(): Promise<void>;
  requestPasswordReset(
    input: z.input<typeof forgotPasswordSchema>,
  ): Promise<PasswordResetRequestResult>;
  resetPassword(input: z.input<typeof resetPasswordSchema>): Promise<void>;
  changePassword(input: z.input<typeof changePasswordSchema>): Promise<void>;
}

export function createAuthService(
  repository: AuthRepository,
  sessionSink: SessionSink,
): AuthService {
  return {
    login: async (input) => {
      const session = await repository.login(parseOrThrow(loginSchema, input));
      sessionSink.setSession(session);
      return session;
    },
    register: async (input) => {
      const session = await repository.register(parseOrThrow(registerSchema, input));
      sessionSink.setSession(session);
      return session;
    },
    logout: async () => {
      try {
        await repository.logout();
      } finally {
        // The local session is always dropped, even if the server call fails.
        sessionSink.clearSession();
      }
    },
    requestPasswordReset: (input) =>
      repository.requestPasswordReset(parseOrThrow(forgotPasswordSchema, input)),
    resetPassword: (input) => repository.resetPassword(parseOrThrow(resetPasswordSchema, input)),
    changePassword: (input) => repository.changePassword(parseOrThrow(changePasswordSchema, input)),
  };
}
