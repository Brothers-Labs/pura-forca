import type {
  AuthSession,
  ChangePasswordInput,
  ForgotPasswordInput,
  LoginInput,
  PasswordResetRequestResult,
  RegisterInput,
  ResetPasswordInput,
} from '../models/auth.schema';

export interface AuthRepository {
  login(input: LoginInput): Promise<AuthSession>;
  register(input: RegisterInput): Promise<AuthSession>;
  logout(): Promise<void>;
  requestPasswordReset(input: ForgotPasswordInput): Promise<PasswordResetRequestResult>;
  resetPassword(input: ResetPasswordInput): Promise<void>;
  changePassword(input: ChangePasswordInput): Promise<void>;
}
