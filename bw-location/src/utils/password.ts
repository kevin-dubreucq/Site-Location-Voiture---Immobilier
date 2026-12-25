const LOWER = 'abcdefghijkmnpqrstuvwxyz';
const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const DIGITS = '23456789';
const ALL = LOWER + UPPER + DIGITS;

function pick(chars: string): string {
  const limit = 256 - (256 % chars.length); // évite de favoriser les premiers caractères
  const byte = new Uint8Array(1);
  do crypto.getRandomValues(byte);
  while (byte[0] >= limit);
  return chars[byte[0] % chars.length];
}

/** Quatre blocs de 6 caractères sans lettres ambiguës (0/O, 1/l/I) : environ 140 bits de hasard. */
export function generatePassword(): string {
  const blocks = () => Array.from({ length: 4 }, () => Array.from({ length: 6 }, () => pick(ALL)).join('')).join('-');
  let password = blocks();
  while (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) password = blocks();
  return password;
}
