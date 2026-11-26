import { z } from 'zod';

export const isoDateTimeSchema = z.iso.datetime({ offset: true });

export const moneyInCentsSchema = z.number().int().min(0);

export const slugSchema = z
  .string()
  .min(1)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use apenas letras minúsculas, números e hífens.');

export const seoSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
});

export type Seo = z.infer<typeof seoSchema>;

export const brazilianStates = [
  'AC',
  'AL',
  'AP',
  'AM',
  'BA',
  'CE',
  'DF',
  'ES',
  'GO',
  'MA',
  'MT',
  'MS',
  'MG',
  'PA',
  'PB',
  'PR',
  'PE',
  'PI',
  'RJ',
  'RN',
  'RS',
  'RO',
  'RR',
  'SC',
  'SP',
  'SE',
  'TO',
] as const;

export const brazilianStateSchema = z.enum(brazilianStates);

export type BrazilianState = z.infer<typeof brazilianStateSchema>;
