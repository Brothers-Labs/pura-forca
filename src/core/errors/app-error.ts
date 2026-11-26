export const appErrorCodes = [
  'NETWORK_UNAVAILABLE',
  'TIMEOUT',
  'REQUEST_CANCELLED',
  'UNAUTHORIZED',
  'FORBIDDEN',
  'NOT_FOUND',
  'VALIDATION_FAILED',
  'CONFLICT',
  'INVALID_RESPONSE',
  'PRODUCT_NOT_FOUND',
  'PRODUCT_UNAVAILABLE',
  'INSUFFICIENT_STOCK',
  'COUPON_INVALID',
  'SHIPPING_UNAVAILABLE',
  'PAYMENT_DECLINED',
  'PAYMENT_FAILED',
  'INVALID_CREDENTIALS',
  'EMAIL_ALREADY_REGISTERED',
  'EMAIL_CONFIRMATION_REQUIRED',
  'NOT_IMPLEMENTED',
  'UNKNOWN',
] as const;

export type AppErrorCode = (typeof appErrorCodes)[number];

interface AppErrorOptions {
  readonly details?: unknown;
  readonly requestId?: string | null;
  readonly cause?: unknown;
}

const defaultMessages: Readonly<Record<AppErrorCode, string>> = {
  NETWORK_UNAVAILABLE: 'Não foi possível conectar. Verifique sua conexão e tente novamente.',
  TIMEOUT: 'O servidor demorou para responder. Tente novamente.',
  REQUEST_CANCELLED: 'A operação foi cancelada.',
  UNAUTHORIZED: 'Sua sessão expirou. Entre novamente.',
  FORBIDDEN: 'Você não tem permissão para acessar este conteúdo.',
  NOT_FOUND: 'Conteúdo não encontrado.',
  VALIDATION_FAILED: 'Alguns dados informados são inválidos.',
  CONFLICT: 'Os dados foram alterados. Atualize a página e tente novamente.',
  INVALID_RESPONSE: 'Recebemos uma resposta inesperada. Tente novamente.',
  PRODUCT_NOT_FOUND: 'Produto não encontrado.',
  PRODUCT_UNAVAILABLE: 'Produto indisponível no momento.',
  INSUFFICIENT_STOCK: 'Quantidade indisponível em estoque.',
  COUPON_INVALID: 'Cupom inválido.',
  SHIPPING_UNAVAILABLE: 'Não foi possível calcular o frete para este CEP.',
  PAYMENT_DECLINED: 'Pagamento recusado. Verifique os dados ou escolha outra forma de pagamento.',
  PAYMENT_FAILED: 'Não foi possível processar o pagamento.',
  INVALID_CREDENTIALS: 'E-mail ou senha incorretos.',
  EMAIL_ALREADY_REGISTERED: 'Este e-mail já está cadastrado.',
  EMAIL_CONFIRMATION_REQUIRED:
    'Enviamos um link de confirmação para o seu e-mail. Confirme o cadastro para entrar.',
  NOT_IMPLEMENTED: 'Funcionalidade ainda não disponível.',
  UNKNOWN: 'Algo deu errado. Tente novamente.',
};

/**
 * Single error type crossing layer boundaries. The message is always safe to show
 * to the customer; technical context lives in `details` and must never hold secrets.
 */
export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly details: unknown;
  readonly requestId: string | null;

  constructor(code: AppErrorCode, message?: string, options: AppErrorOptions = {}) {
    super(message ?? defaultMessages[code], { cause: options.cause });
    this.name = 'AppError';
    this.code = code;
    this.details = options.details ?? null;
    this.requestId = options.requestId ?? null;
  }
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof AppError) return error.message;
  return defaultMessages.UNKNOWN;
}

export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  return new AppError('UNKNOWN', undefined, { cause: error });
}

export function isAppErrorWithCode(error: unknown, code: AppErrorCode): boolean {
  return error instanceof AppError && error.code === code;
}
