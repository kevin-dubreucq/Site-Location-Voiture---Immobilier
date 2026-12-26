// Connexion des clients avec leur compte Discord (OAuth2, code d'autorisation + PKCE).
// - Droit demandé : `identify` seulement (identifiant, pseudo, avatar). Ni email, ni liste de serveurs.
// - Le jeton d'accès Discord sert une fois, pour lire le profil, puis il est oublié.
// - La session est un cookie HttpOnly signé, à part de celui de l'admin : elle ne donne aucun droit admin.
import crypto from 'crypto';
import { IS_PROD, cleanStr, hmac, logSecurity, safeEqual } from './security.mjs';

const AUTHORIZE_URL = 'https://discord.com/oauth2/authorize';
const TOKEN_URL = 'https://discord.com/api/oauth2/token';
const PROFILE_URL = 'https://discord.com/api/v10/users/@me';
const CALLBACK_PATH = '/api/auth/discord/callback';
const TIMEOUT_MS = 10_000;
const FLOW_TTL_SEC = 10 * 60;
const SESSION_TTL_SEC = 30 * 24 * 60 * 60;

const PREFIX = IS_PROD ? '__Host-' : '';
const SESSION_COOKIE = `${PREFIX}bw_client_session`;
const FLOW_COOKIE = `${PREFIX}bw_discord_flow`;
const SECURE = IS_PROD ? '; Secure' : '';

const randomToken = () => crypto.randomBytes(32).toString('base64url');
const sessionCookie = (value, maxAge) => `${SESSION_COOKIE}=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${SECURE}`;
// Lax : ce cookie doit revenir quand Discord renvoie le visiteur sur le site
const flowCookie = (value, maxAge) => `${FLOW_COOKIE}=${value}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${SECURE}`;

function readConfig() {
  const clientId = (process.env.DISCORD_CLIENT_ID || '').trim();
  const clientSecret = (process.env.DISCORD_CLIENT_SECRET || '').trim();
  if (!clientId && !clientSecret) return null;

  const site = process.env.RENDER_EXTERNAL_URL || (IS_PROD ? '' : 'http://localhost:5173');
  const redirectUri = (process.env.DISCORD_REDIRECT_URI || (site && site.replace(/\/$/, '') + CALLBACK_PATH)).trim();
  const problem =
    (!/^\d{15,25}$/.test(clientId) && 'DISCORD_CLIENT_ID est absent ou invalide (un nombre attendu)') ||
    (!clientSecret && 'DISCORD_CLIENT_SECRET est absent') ||
    (!(redirectUri.startsWith(IS_PROD ? 'https://' : 'http') && redirectUri.endsWith(CALLBACK_PATH)) &&
      `DISCORD_REDIRECT_URI est absent ou ne finit pas par ${CALLBACK_PATH}`);
  if (problem) {
    console.error(`⚠️  Connexion Discord désactivée : ${problem}.`);
    return null;
  }
  return { clientId, clientSecret, redirectUri };
}

async function discordJson(step, url, options) {
  const res = await fetch(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`${step} : Discord a répondu HTTP ${res.status}`);
  return res.json();
}

function toUser(profile) {
  const id = String(profile?.id || '');
  const username = cleanStr(profile?.username, 40);
  if (!/^\d{15,25}$/.test(id) || !username) throw new Error('profil : réponse inattendue de Discord');
  const avatar = /^\w{10,60}$/.test(profile.avatar || '') ? `https://cdn.discordapp.com/avatars/${id}/${profile.avatar}.png?size=64` : null;
  return { id, username, name: cleanStr(profile.global_name, 60) || username, avatar };
}

// Ce que gardent un dossier ou une demande : l'identifiant ne change jamais, le pseudo peut changer
export const discordIdentity = ({ id, username, name }) => ({ id, username, name });

// logouts = { [id Discord]: date de la dernière déconnexion, en ms } : les cookies émis avant pour ce compte sont
// refusés (y compris un cookie copié ailleurs). Après 30 jours, ces cookies ont tous expiré : la date est effacée.
export async function createDiscordLogin({ secret, logouts = {}, saveLogouts = async () => {} }) {
  const config = readConfig();
  const loggedOutAt = (id) => (Object.hasOwn(logouts, id) ? logouts[id] : 0);

  async function forgetOldLogouts() {
    const limit = Date.now() - SESSION_TTL_SEC * 1000;
    const old = Object.keys(logouts).filter((id) => logouts[id] < limit);
    for (const id of old) delete logouts[id];
    if (old.length) await saveLogouts(logouts);
  }

  // Avant le 27/12/2026, un simple compteur : remplacé par la date du jour, ce qui ferme une fois les sessions de ces comptes
  const counters = Object.keys(logouts).filter((id) => logouts[id] < 1e12);
  for (const id of counters) logouts[id] = Date.now();
  if (counters.length) await saveLogouts(logouts);

  function sign(user) {
    const payload = Buffer.from(JSON.stringify({ ...user, exp: Date.now() + SESSION_TTL_SEC * 1000 })).toString('base64url');
    return `${payload}.${hmac(secret, payload)}`;
  }

  // Client connecté, ou null
  function user(cookies) {
    const [payload, signature, ...rest] = String(cookies[SESSION_COOKIE] || '').split('.');
    if (!config || !signature || rest.length || !safeEqual(signature, hmac(secret, payload))) return null;
    const { exp, v, ...account } = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    const issuedAt = exp - SESSION_TTL_SEC * 1000;
    return Date.now() < exp && issuedAt > loggedOutAt(account.id) ? account : null;
  }

  // Déconnexion : ferme la session sur tous les appareils de ce compte
  async function logout(cookies) {
    const account = user(cookies);
    if (!account) return;
    logouts[account.id] = Date.now();
    await saveLogouts(logouts);
  }

  // Départ vers Discord : `state` et le secret PKCE restent dans le navigateur qui a cliqué
  function start() {
    const state = randomToken();
    const verifier = randomToken();
    const query = new URLSearchParams({
      client_id: config.clientId,
      response_type: 'code',
      redirect_uri: config.redirectUri,
      scope: 'identify',
      state,
      code_challenge: crypto.createHash('sha256').update(verifier).digest('base64url'),
      code_challenge_method: 'S256',
    });
    return { location: `${AUTHORIZE_URL}?${query}`, cookies: [flowCookie(`${state}.${verifier}`, FLOW_TTL_SEC)] };
  }

  // Retour de Discord. Le résultat (ok, refus, erreur) est affiché par le site.
  async function finish(query, cookies, ip) {
    const back = (result, extra = []) => ({ location: `/?discord=${result}`, cookies: [flowCookie('', 0), ...extra] });
    const [state, verifier] = String(cookies[FLOW_COOKIE] || '').split('.');
    if (!state || !verifier || !safeEqual(query.get('state') || '', state)) {
      logSecurity('discord_login_bad_state', { ip });
      return back('erreur');
    }
    const code = query.get('code');
    if (!code) return back(query.get('error') === 'access_denied' ? 'refus' : 'erreur');
    try {
      const token = await discordJson('jeton', TOKEN_URL, {
        method: 'POST',
        body: new URLSearchParams({
          client_id: config.clientId,
          client_secret: config.clientSecret,
          grant_type: 'authorization_code',
          code,
          redirect_uri: config.redirectUri,
          code_verifier: verifier,
        }),
      });
      const profile = await discordJson('profil', PROFILE_URL, { headers: { Authorization: `Bearer ${token.access_token}` } });
      return back('ok', [sessionCookie(sign(toUser(profile)), SESSION_TTL_SEC)]);
    } catch (err) {
      logSecurity('discord_login_failed', { ip, severity: 'info', reason: cleanStr(err?.message, 200) });
      return back('erreur');
    }
  }

  return { enabled: Boolean(config), user, start, finish, logout, forgetOldLogouts, logoutCookies: [sessionCookie('', 0)] };
}
