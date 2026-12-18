import { identificationFormSchema, whatsAppIdentificationFormSchema } from './checkout.schema';

describe('WhatsApp identification', () => {
  it.each([
    {},
    { name: '', email: '', phone: '', cpf: '' },
    { name: '  ', email: null, phone: null },
  ])('accepts absent customer details and normalizes them', (input) => {
    expect(whatsAppIdentificationFormSchema.parse(input)).toEqual({
      name: '',
      email: '',
      phone: '',
      cpf: null,
    });
  });

  it.each([
    { name: 'A' },
    { email: 'invalid' },
    { phone: '123' },
    { cpf: '123' },
    { cpf: 'abc' },
    { name: 'A'.repeat(121) },
    { email: 'a'.repeat(250) + '@example.com' },
  ])('rejects invalid details when supplied', (input) =>
    expect(whatsAppIdentificationFormSchema.safeParse(input).success).toBe(false),
  );

  it('normalizes valid partial details without requiring other fields', () => {
    expect(whatsAppIdentificationFormSchema.parse({ email: ' MARIA@EXAMPLE.COM ' })).toEqual({
      name: '',
      email: 'maria@example.com',
      phone: '',
      cpf: null,
    });
  });

  it('keeps online checkout identification required', () => {
    expect(identificationFormSchema.safeParse({}).success).toBe(false);
    expect(
      identificationFormSchema.safeParse({ name: '', email: '', phone: '', cpf: '' }).success,
    ).toBe(false);
  });
});
