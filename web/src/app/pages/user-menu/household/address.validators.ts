// Regras assumidas para Portugal.
export const isPortugal = (country: string): boolean =>
  ['portugal', 'pt'].includes(country.trim().toLowerCase());

// 9 dígitos, sendo o último o dígito de controlo. Fora de Portugal não é validado.
export function isValidNif(value: string, country: string): boolean {
  if (!isPortugal(country)) return value.trim().length > 0;

  const nif = value.replace(/\s/g, '');
  if (!/^\d{9}$/.test(nif)) return false;

  const sum = [...nif.slice(0, 8)].reduce((total, digit, i) => total + Number(digit) * (9 - i), 0);
  const check = 11 - (sum % 11);
  return Number(nif[8]) === (check >= 10 ? 0 : check);
}

// Devolve o código postal no formato 1000-001, ou null se for inválido.
export function normalizePostalCode(value: string, country: string): string | null {
  const code = value.trim();
  if (!isPortugal(country)) return code || null;

  const match = /^(\d{4})[\s-]?(\d{3})$/.exec(code);
  return match ? `${match[1]}-${match[2]}` : null;
}

export function isValidPhone(value: string, country: string): boolean {
  const phone = value.replace(/[\s().-]/g, '');
  return isPortugal(country)
    ? /^(?:(?:\+|00)351)?[239]\d{8}$/.test(phone)
    : /^\+?\d{6,15}$/.test(phone);
}