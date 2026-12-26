// Double authentification des comptes admin : code à 6 chiffres d'une application
// (Google Authenticator, Microsoft Authenticator, Authy…), norme TOTP (RFC 6238), sans service externe.
// Rangée dans le compte : twoFactor = { secret, lastStep, recovery: [empreintes], enabledAt }. Absente = désactivée.
import crypto from 'crypto';
import { hmac, safeEqual } from './security.mjs';

const STEP_SEC = 30;
const DRIFT_STEPS = 1; // accepte le code d'avant et celui d'après : l'horloge du téléphone peut être décalée
const SETUP_TTL_MS = 15 * 60 * 1000;
const ISSUER = 'B&W Location';
const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const RECOVERY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sans 0/O ni 1/I
const RECOVERY_COUNT = 10;
const RECOVERY_LENGTH = 10;

function toBase32(bytes) {
  let bits = '';
  for (const b of bytes) bits += b.toString(2).padStart(8, '0');
  return bits.match(/.{1,5}/g).map((chunk) => BASE32[parseInt(chunk.padEnd(5, '0'), 2)]).join('');
}

function fromBase32(text) {
  let bits = '';
  for (const c of text) bits += BASE32.indexOf(c).toString(2).padStart(5, '0');
  return Buffer.from(bits.match(/.{8}/g).map((byte) => parseInt(byte, 2)));
}

const stepAt = (now) => Math.floor(now / 1000 / STEP_SEC);

export function totp(secret, step) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const digest = crypto.createHmac('sha1', fromBase32(secret)).update(counter).digest();
  const offset = digest[digest.length - 1] & 15;
  return String((digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}

// Période du code s'il est bon et pas déjà utilisé (lastStep), sinon null
function matchingStep(secret, code, lastStep, now) {
  const current = stepAt(now);
  for (let step = current - DRIFT_STEPS; step <= current + DRIFT_STEPS; step += 1) {
    if (step > lastStep && safeEqual(code, totp(secret, step))) return step;
  }
  return null;
}

const cleanCode = (value) => String(value ?? '').slice(0, 40).replace(/[\s-]/g, '').toUpperCase();
const recoveryHash = (secret, code) => hmac(secret, `recovery:${code}`);

// Les codes en clair ne sont renvoyés qu'une fois : seules leurs empreintes sont gardées
export function newRecoveryCodes(secret) {
  const codes = Array.from({ length: RECOVERY_COUNT }, () =>
    Array.from(crypto.randomBytes(RECOVERY_LENGTH), (b) => RECOVERY_ALPHABET[b % RECOVERY_ALPHABET.length]).join('')
  );
  return {
    codes: codes.map((c) => `${c.slice(0, 5)}-${c.slice(5)}`),
    recovery: codes.map((c) => recoveryHash(secret, c)),
  };
}

// Vérifie un code d'application ou de secours. Renvoie { twoFactor, usedRecovery } à enregistrer
// aussitôt (un code ne sert qu'une fois), ou null si le code est faux.
export function consumeCode(twoFactor, value, now = Date.now()) {
  const code = cleanCode(value);
  if (/^\d{6}$/.test(code)) {
    const lastStep = matchingStep(twoFactor.secret, code, twoFactor.lastStep, now);
    return lastStep === null ? null : { twoFactor: { ...twoFactor, lastStep }, usedRecovery: false };
  }
  if (code.length !== RECOVERY_LENGTH) return null;
  const hash = recoveryHash(twoFactor.secret, code);
  const recovery = twoFactor.recovery.filter((h) => !safeEqual(h, hash));
  return recovery.length === twoFactor.recovery.length ? null : { twoFactor: { ...twoFactor, recovery }, usedRecovery: true };
}

export const twoFactorStatus = ({ twoFactor }) => ({
  enabled: Boolean(twoFactor),
  recoveryLeft: twoFactor ? twoFactor.recovery.length : 0,
});

// Activation en deux temps : la clé n'est enregistrée dans le compte qu'après un premier code correct,
// pour ne jamais bloquer quelqu'un dont l'application est mal réglée. En attendant, elle reste en mémoire.
export function createTwoFactorSetup() {
  const pending = new WeakMap(); // compte -> { secret, expiresAt }
  return {
    start(account) {
      const secret = toBase32(crypto.randomBytes(20));
      pending.set(account, { secret, expiresAt: Date.now() + SETUP_TTL_MS });
      const label = encodeURIComponent(`${ISSUER}:${account.email}`);
      return { secret, uri: `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(ISSUER)}` };
    },
    // { twoFactor, codes } ou { error }
    finish(account, value) {
      const setup = pending.get(account);
      if (!setup || Date.now() > setup.expiresAt) return { error: 'Cette activation a expiré. Recommencez depuis le début.' };
      const lastStep = matchingStep(setup.secret, cleanCode(value), 0, Date.now());
      if (lastStep === null) return { error: 'Code incorrect. Entrez le code affiché en ce moment dans votre application.' };
      pending.delete(account);
      const { codes, recovery } = newRecoveryCodes(setup.secret);
      return { twoFactor: { secret: setup.secret, lastStep, recovery, enabledAt: new Date().toISOString() }, codes };
    },
  };
}
