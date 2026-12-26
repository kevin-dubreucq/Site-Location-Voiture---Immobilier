// Comptes de l'espace admin.
// - Compte principal (clé `admin`) : créé depuis ADMIN_EMAIL / ADMIN_PASSWORD. Lui seul gère les autres.
// - Autres comptes (clé `admin-accounts`) : mêmes droits sur le site, mais pas sur les comptes.
// Chaque compte a son propre secret de session : une déconnexion ne touche que ce compte.
import crypto from 'crypto';
import { checkPasswordStrength, cleanStr, hashPassword, safeEqual } from './security.mjs';
import { twoFactorStatus } from './twoFactor.mjs';

export const MAX_EXTRA_ACCOUNTS = 10;
const LOGIN_RE = /^[a-z0-9][a-z0-9._+@-]{2,119}$/;

export const newSessionSecret = () => crypto.randomBytes(32).toString('hex');
export const normalizeLogin = (value) => cleanStr(value, 120).toLowerCase();

export function createAccounts({ get, set }) {
  let owner = null;
  let extras = [];

  const all = () => [owner, ...extras];
  const isOwner = (account) => account === owner;

  // Les modifications sont faites sur le compte à jour, jamais sur une copie lue avant une attente
  function save(account) {
    return isOwner(account) ? set('admin', owner) : set('admin-accounts', extras);
  }

  return {
    async load() {
      owner = await get('admin');
      extras = (await get('admin-accounts')) || [];
      return owner;
    },
    async setOwner(account) {
      owner = account;
      await set('admin', owner);
    },
    owner: () => owner,
    all,
    isOwner,
    extraById: (id) => extras.find((a) => a.id === id) || null,
    find: (login) => all().find((a) => safeEqual(login, a.email)) || null,
    // false si le compte a été supprimé entre-temps
    async update(account, patch) {
      if (!all().includes(account)) return false;
      Object.assign(account, patch);
      await save(account);
      return true;
    },
    async add(body) {
      const email = normalizeLogin(body.email);
      if (!LOGIN_RE.test(email)) {
        return { error: 'Identifiant invalide : au moins 3 caractères, lettres sans accent, chiffres et . _ + @ - seulement.' };
      }
      const weak = checkPasswordStrength(body.password);
      if (weak) return { error: weak };
      const { salt, hash, kdf } = await hashPassword(body.password);
      if (all().some((a) => a.email === email)) return { error: 'Cet identifiant est déjà utilisé.' };
      if (extras.length >= MAX_EXTRA_ACCOUNTS) return { error: `Pas plus de ${MAX_EXTRA_ACCOUNTS} comptes en plus du principal.` };
      const account = {
        id: crypto.randomUUID(),
        email,
        salt,
        passwordHash: hash,
        kdf,
        sessionSecret: newSessionSecret(),
        createdAt: new Date().toISOString(),
      };
      extras.push(account);
      await save(account);
      return { account };
    },
    async remove(id) {
      const account = extras.find((a) => a.id === id);
      if (!account) return null;
      extras = extras.filter((a) => a !== account);
      await set('admin-accounts', extras);
      return account;
    },
    // Ce que voit l'admin : jamais de hachage ni de secret
    list: () =>
      all().map((a) => ({
        id: isOwner(a) ? 'principal' : a.id,
        email: a.email,
        owner: isOwner(a),
        createdAt: a.createdAt || null,
        lastLoginAt: a.lastLoginAt || null,
        twoFactor: twoFactorStatus(a).enabled,
      })),
  };
}
