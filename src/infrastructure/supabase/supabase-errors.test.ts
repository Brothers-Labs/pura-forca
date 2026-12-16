import { AuthApiError, PostgrestError } from '@supabase/supabase-js';

import { toAppErrorFromAuth, unwrap } from './supabase-errors';

function postgrestError(code: string): PostgrestError {
  return new PostgrestError({ code, message: 'raw database message', details: '', hint: '' });
}

describe('toAppErrorFromAuth', () => {
  it('maps known Auth codes and hides the raw message', () => {
    const error = toAppErrorFromAuth(
      new AuthApiError('Invalid login credentials', 400, 'invalid_credentials'),
    );

    expect(error.code).toBe('INVALID_CREDENTIALS');
    expect(error.message).toBe('E-mail ou senha incorretos.');
  });

  it('maps an unconfirmed e-mail to the confirmation error', () => {
    expect(
      toAppErrorFromAuth(new AuthApiError('Email not confirmed', 400, 'email_not_confirmed')).code,
    ).toBe('EMAIL_CONFIRMATION_REQUIRED');
  });

  it('falls back to UNAUTHORIZED for unknown 401 errors', () => {
    expect(toAppErrorFromAuth(new AuthApiError('JWT expired', 401, undefined)).code).toBe(
      'UNAUTHORIZED',
    );
  });
});

describe('unwrap', () => {
  it('returns the data of a successful result', () => {
    expect(unwrap({ data: [1, 2], error: null })).toEqual([1, 2]);
  });

  it('maps permission errors without leaking the database message', () => {
    expect(() => unwrap({ data: null, error: postgrestError('42501') })).toThrow(
      expect.objectContaining({ code: 'FORBIDDEN' }),
    );
  });

  it('turns business rules raised by database functions into domain errors', () => {
    const error = new PostgrestError({
      code: 'P0001',
      message: 'COUPON_INVALID',
      details: 'Este cupom é válido somente para compras pelo site.',
      hint: '',
    });

    expect(() => unwrap({ data: null, error })).toThrow(
      expect.objectContaining({
        code: 'COUPON_INVALID',
        message: 'Este cupom é válido somente para compras pelo site.',
      }),
    );
  });

  it('does not trust unknown messages raised by the database', () => {
    const error = new PostgrestError({
      code: 'P0001',
      message: 'something internal',
      details: 'internal detail',
      hint: '',
    });

    expect(() => unwrap({ data: null, error })).toThrow(
      expect.objectContaining({ code: 'UNKNOWN' }),
    );
  });

  it('uses the given code when no row is returned', () => {
    expect(() => unwrap({ data: null, error: null }, 'PRODUCT_NOT_FOUND')).toThrow(
      expect.objectContaining({ code: 'PRODUCT_NOT_FOUND' }),
    );
  });
});
