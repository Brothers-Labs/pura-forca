import { z } from 'zod';

const dataSourceSchema = z.enum(['mock', 'api', 'supabase']);
const paymentProviderSchema = z.enum(['mock', 'asaas', 'mercado-pago', 'pagarme']);
const shippingProviderSchema = z.enum(['mock', 'melhor-envio', 'frenet']);

const PLACEHOLDER_PATTERN = /COLE_|SUA_|YOUR_|<.*>/i;

const envSchema = z
  .object({
    appName: z.string().min(1),
    appEnv: z.enum(['development', 'staging', 'production', 'test']),
    siteUrl: z.url(),
    dataSource: dataSourceSchema,
    apiUrl: z.url(),
    apiTimeoutInMs: z.coerce.number().int().positive(),
    paymentProvider: paymentProviderSchema,
    shippingProvider: shippingProviderSchema,
    assetsBaseUrl: z.string(),
    mockLatencyInMs: z.coerce.number().int().min(0),
    supabaseUrl: z.string(),
    /** Publishable (anon) key only. Secret/service-role keys must never reach the client. */
    supabasePublishableKey: z.string(),
  })
  .superRefine((value, context) => {
    // Every production business domain is served by Supabase; other modes are for development/tests.
    if (value.appEnv === 'production' && value.dataSource !== 'supabase') {
      context.addIssue({
        code: 'custom',
        path: ['dataSource'],
        message: `EXPO_PUBLIC_DATA_SOURCE=${value.dataSource} is not allowed when EXPO_PUBLIC_APP_ENV=production. Use supabase.`,
      });
    }
    if (value.dataSource !== 'supabase') return;
    if (!z.url().safeParse(value.supabaseUrl).success) {
      context.addIssue({ code: 'custom', path: ['supabaseUrl'], message: 'EXPO_PUBLIC_SUPABASE_URL is required.' });
    }
    if (!value.supabasePublishableKey || PLACEHOLDER_PATTERN.test(value.supabasePublishableKey)) {
      context.addIssue({
        code: 'custom',
        path: ['supabasePublishableKey'],
        message: 'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY is missing or still a placeholder.',
      });
    }
    if (/^sb_secret_|service_role/i.test(value.supabasePublishableKey)) {
      context.addIssue({
        code: 'custom',
        path: ['supabasePublishableKey'],
        message: 'A secret Supabase key must never be exposed through EXPO_PUBLIC_* variables.',
      });
    }
  });

export type AppEnvironment = z.infer<typeof envSchema>;
export type DataSource = z.infer<typeof dataSourceSchema>;
export type PaymentProviderName = z.infer<typeof paymentProviderSchema>;
export type ShippingProviderName = z.infer<typeof shippingProviderSchema>;

/**
 * Expo inlines EXPO_PUBLIC_* variables only when they are accessed statically,
 * so each variable must be referenced explicitly instead of iterating process.env.
 */
function readEnvironment(): AppEnvironment {
  const result = envSchema.safeParse({
    appName: process.env.EXPO_PUBLIC_APP_NAME ?? 'Pura Força',
    appEnv: process.env.EXPO_PUBLIC_APP_ENV ?? 'development',
    siteUrl: process.env.EXPO_PUBLIC_SITE_URL ?? 'https://puraforca.com.br',
    dataSource: process.env.EXPO_PUBLIC_DATA_SOURCE ?? 'mock',
    apiUrl: process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1',
    apiTimeoutInMs: process.env.EXPO_PUBLIC_API_TIMEOUT_MS ?? 15000,
    paymentProvider: process.env.EXPO_PUBLIC_PAYMENT_PROVIDER ?? 'mock',
    shippingProvider: process.env.EXPO_PUBLIC_SHIPPING_PROVIDER ?? 'mock',
    assetsBaseUrl: process.env.EXPO_PUBLIC_ASSETS_BASE_URL ?? '',
    mockLatencyInMs: process.env.EXPO_PUBLIC_MOCK_LATENCY_MS ?? 250,
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
    supabasePublishableKey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '',
  });

  if (!result.success) {
    throw new Error(`Invalid public environment configuration: ${z.prettifyError(result.error)}`);
  }

  return result.data;
}

export const env: Readonly<AppEnvironment> = Object.freeze(readEnvironment());

export const isMockMode = env.dataSource === 'mock';
