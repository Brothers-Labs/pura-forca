export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '');
}

function calculateCpfCheckDigit(digits: readonly number[], weightStart: number): number {
  const sum = digits.reduce((total, digit, index) => total + digit * (weightStart - index), 0);
  const remainder = (sum * 10) % 11;
  return remainder === 10 ? 0 : remainder;
}

export function isValidCpf(value: string): boolean {
  const cpf = onlyDigits(value);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  const digits = cpf.split('').map(Number);
  const firstCheck = calculateCpfCheckDigit(digits.slice(0, 9), 10);
  const secondCheck = calculateCpfCheckDigit(digits.slice(0, 10), 11);
  return firstCheck === digits[9] && secondCheck === digits[10];
}

export function formatCpf(value: string): string {
  const cpf = onlyDigits(value).slice(0, 11);
  return cpf
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d{1,2})$/, '.$1-$2');
}

export function maskCpf(value: string): string {
  const cpf = onlyDigits(value);
  if (cpf.length !== 11) return '***.***.***-**';
  return `***.${cpf.slice(3, 6)}.***-**`;
}

export function formatPostalCode(value: string): string {
  const postalCode = onlyDigits(value).slice(0, 8);
  return postalCode.length > 5 ? `${postalCode.slice(0, 5)}-${postalCode.slice(5)}` : postalCode;
}

export function isValidPostalCode(value: string): boolean {
  return /^\d{8}$/.test(onlyDigits(value));
}

export function formatPhone(value: string): string {
  const phone = onlyDigits(value).slice(0, 11);
  if (phone.length <= 2) return phone;
  if (phone.length <= 6) return `(${phone.slice(0, 2)}) ${phone.slice(2)}`;
  if (phone.length <= 10) return `(${phone.slice(0, 2)}) ${phone.slice(2, 6)}-${phone.slice(6)}`;
  return `(${phone.slice(0, 2)}) ${phone.slice(2, 7)}-${phone.slice(7)}`;
}

/**
 * Readable form of an international number stored as digits (e.g. 5547999658995).
 * Brazilian numbers get the local mask; other countries keep the digits after the country code.
 */
export function formatInternationalPhone(value: string): string {
  const digits = onlyDigits(value);
  if (digits.startsWith('55') && (digits.length === 12 || digits.length === 13)) {
    return `+55 ${formatPhone(digits.slice(2))}`;
  }
  return digits.length > 0 ? `+${digits}` : '';
}
