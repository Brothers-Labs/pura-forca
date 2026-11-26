import { z } from 'zod';

import { customerSchema, phoneSchema } from '@/features/customers/models/customer.schema';

const passwordSchema = z
  .string()
  .min(8, 'A senha deve ter pelo menos 8 caracteres.')
  .regex(/[A-Za-z]/, 'A senha deve conter letras.')
  .regex(/\d/, 'A senha deve conter números.');

export const loginSchema = z.object({
  email: z.email('Informe um e-mail válido.').transform((value) => value.trim().toLowerCase()),
  password: z.string().min(1, 'Informe a senha.'),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    name: z.string().trim().min(3, 'Informe o nome completo.'),
    email: z.email('Informe um e-mail válido.').transform((value) => value.trim().toLowerCase()),
    phone: phoneSchema,
    password: passwordSchema,
    passwordConfirmation: z.string(),
    acceptsTerms: z.boolean().refine((value) => value, 'É necessário aceitar os termos de uso.'),
    acceptsMarketing: z.boolean(),
  })
  .refine((data) => data.password === data.passwordConfirmation, {
    path: ['passwordConfirmation'],
    message: 'As senhas não conferem.',
  });
export type RegisterInput = z.infer<typeof registerSchema>;

export const forgotPasswordSchema = z.object({
  email: z.email('Informe um e-mail válido.').transform((value) => value.trim().toLowerCase()),
});
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, 'Informe o código recebido.'),
    password: passwordSchema,
    passwordConfirmation: z.string(),
  })
  .refine((data) => data.password === data.passwordConfirmation, {
    path: ['passwordConfirmation'],
    message: 'As senhas não conferem.',
  });
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Informe a senha atual.'),
    password: passwordSchema,
    passwordConfirmation: z.string(),
  })
  .refine((data) => data.password === data.passwordConfirmation, {
    path: ['passwordConfirmation'],
    message: 'As senhas não conferem.',
  });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export const authSessionSchema = z.object({
  user: customerSchema,
  /** Present only for native clients; web sessions rely on HttpOnly cookies. */
  accessToken: z.string().nullable(),
  expiresAt: z.iso.datetime({ offset: true }),
});
export type AuthSession = z.infer<typeof authSessionSchema>;

export interface PasswordResetRequestResult {
  /** Mock mode only: exposes the token that a real backend would e-mail. */
  readonly demoToken: string | null;
}
