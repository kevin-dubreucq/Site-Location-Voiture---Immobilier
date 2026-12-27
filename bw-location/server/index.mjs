import http from 'http';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import net from 'net';
import { fileURLToPath } from 'url';
import { DEFAULT_CARS } from './seedData.mjs';
import { createStore } from './storage.mjs';
import { clientData, eraseClient, eraseExpired } from './privacy.mjs';
import { createAccounts, newSessionSecret, normalizeLogin } from './accounts.mjs';
import { consumeCode, createTwoFactorSetup, newRecoveryCodes, twoFactorStatus } from './twoFactor.mjs';
import { createDiscordLogin, discordIdentity } from './discordLogin.mjs';
import { createSheetSync } from './sheetSync.mjs';
import {
  IS_PROD,
  validateEnv,
  securityHeaders,
  logSecurity,
  getSecurityEvents,
  isProbePath,
  RateLimiter,
  hashPassword,
  verifyPassword,
  needsRehash,
  checkPasswordStrength,
  safeEqual,
  hmac,
  cleanStr,
  validateCar,
  validateCarList,
  validateNameList,
  validateBookingRequest,
  CAR_ID_RE,
  DEPOSIT_AMOUNT,
  photoUrl,
  PHOTO_PATH_RE,
} from './security.mjs';
import { startReminders } from './reminders.mjs';
import { validateReview, buildReview, withReview, publicReviews } from './reviews.mjs';
import { rentalPrice } from './pricing.mjs';
import { OPTION_KEYS, computeOptionsPrice } from './rentalOptions.mjs';
import {
  LISTING_STATUSES,
  MAX_PENDING_LISTINGS,
  validateListing,
  newListingIds,
  ownerKey,
  buildListing,
  publishedCars,
  splitPrice,
  withOwner,
} from './externalListings.mjs';
import { bookingsDuring, buildBlock, busyConflict, busyPeriods, extendBooking, MAX_PENDING_PER_CLIENT, moveBooking, overlappingBlocks, overlappingBookings, parisNow, pendingHoldsOf, pickupPassed, recentBlocks, tooManyBlocks, wallMs } from './availability.mjs';
import { createPhotoStore, withPhoto } from './photos.mjs';
import { createDiscord, bookingAlert, cancelAlert, lateAlert, listingAlert, MAX_LATE_PER_ALERT, testAlert } from './discord.mjs';
import { MAX_PROPERTIES, newPropertyId, publishedProperties, validateProperty } from './properties.mjs';
import { createExternalSheet } from './externalSheet.mjs';
import { buildWeekPdf, pendingWeekReports, weekName } from './weekReport.mjs';
import { applyAccounting, buildAccounting, emptyLedger, hasLedgerEntry, newLatePayments, setBookingStatus, settlementOf } from './accounting.mjs';

// Vérifie les variables d'environnement avant tout (bloque le démarrage en production si invalide)
validateEnv();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, 'data');
const DIST_DIR = path.join(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT) || 3001;
const HOST = process.env.HOST || (IS_PROD ? '0.0.0.0' : '127.0.0.1');
// Derrière un hébergeur (Render…), l'IP du visiteur arrive dans les en-têtes du proxy
const TRUST_PROXY = process.env.TRUST_PROXY ? process.env.TRUST_PROXY === '1' : IS_PROD;
const MAX_BODY_BYTES = 100 * 1024;

// Cookies de session : préfixe __Host- en production (oblige Secure + Path=/ + pas de Domain)
const SESSION_COOKIE = IS_PROD ? '__Host-bw_admin_session' : 'bw_admin_session';
const CSRF_COOKIE = IS_PROD ? '__Host-bw_csrf' : 'bw_csrf';
const COOKIE_SECURE = IS_PROD ? '; Secure' : '';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 h
const REMEMBER_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 jours

// Origines autorisées à appeler l'API (CORS fermé + vérification CSRF)
const ALLOWED_ORIGINS = new Set(
  [
    ...(process.env.ALLOWED_ORIGINS || '').split(','),
    process.env.RENDER_EXTERNAL_URL || '',
    ...(IS_PROD ? [] : ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:3001', 'http://127.0.0.1:3001']),
  ]
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean)
);

const DEFAULT_CATEGORIES = [
  'Sport & Supercars',
  'Berlines Exécutives',
  '100% Électriques',
  'SUV & Baroudeurs',
  'Citadines & Compactes',
  'Vans & Familiales',
];

const DEFAULT_COLLECTIONS = [
  'Prestige & Diamond',
  'Sport & Drift',
  'Exécutive & VIP',
  'Off-Road & SUV',
  'Électrique Futur',
];

const store = await createStore({ dataDir: DATA_DIR });
let dbCache = null;
let writeQueue = Promise.resolve();

// Le cache mémoire est mis à jour tout de suite (pas d'écriture perdue entre deux requêtes),
// puis les écritures partent dans l'ordre vers la base.
function persist(key, value) {
  const run = writeQueue.then(() => store.set(key, value));
  writeQueue = run.catch(() => {});
  return run;
}

const accounts = createAccounts({ get: (key) => store.get(key), set: persist });

async function buildAdminFromEnv() {
  const initialPassword = process.env.ADMIN_PASSWORD || 'admin2026';
  const initialEmail = process.env.ADMIN_EMAIL || 'admin@bw.com';
  if (!process.env.ADMIN_PASSWORD) {
    console.warn('⚠️  Compte admin local par défaut (admin@bw.com / admin2026) : à n’utiliser qu’en développement.');
  }
  const { salt, hash, kdf } = await hashPassword(initialPassword);
  return {
    email: initialEmail.trim().toLowerCase(),
    salt,
    passwordHash: hash,
    kdf,
    sessionSecret: newSessionSecret(),
  };
}

async function initAdmin() {
  const admin = await accounts.load();
  const reset = process.env.ADMIN_RESET === '1';
  if (!admin || reset) {
    if (IS_PROD && !process.env.ADMIN_PASSWORD) {
      throw new Error('ADMIN_PASSWORD doit être défini en production (pas de mot de passe admin par défaut en ligne).');
    }
    await accounts.setOwner(await buildAdminFromEnv());
    console.log(reset ? '🔑 Compte admin réinitialisé depuis ADMIN_EMAIL / ADMIN_PASSWORD.' : '🔑 Compte admin créé.');
    if (reset) logSecurity('admin_reset_from_env', { ip: 'server', severity: 'warn' });
  }
}

function buildInitialDb() {
    return {
      cars: DEFAULT_CARS,
      categories: DEFAULT_CATEGORIES,
      collections: DEFAULT_COLLECTIONS,
      bookings: [
        {
          id: 'BW-2026-78421',
          car: DEFAULT_CARS[1],
          pickupAgency: 'a-definir',
          returnAgency: 'a-definir',
          pickupDate: '2026-12-04',
          pickupTime: '10:00',
          returnDate: '2026-12-05',
          returnTime: '18:00',
          days: 1,
          options: { assurance: true, conducteur: true },
          driver: {
            civility: 'M.',
            firstName: 'Franklin',
            lastName: 'Clinton',
            email: 'franklin@los-santos.com',
            phone: '555-0149',
            licenseNumber: 'LS-94281039',
            flightOrTrainNumber: 'VOL LSIA 402',
          },
          totalEstimatedPrice: 270,
          amountPaidOnline: 0,
          createdAt: '2026-12-03T14:30:00.000Z',
          status: 'confirmée',
        },
      ],
    };
}

async function initDb() {
  let db = await store.get('db');
  if (!db) {
    db = buildInitialDb();
    await store.set('db', db);
    console.log('🚗 Base initialisée avec la flotte par défaut.');
  }
  if (!Array.isArray(db.reviews)) db.reviews = []; // bases créées avant les avis clients
  if (!db.carPhotos) db.carPhotos = {}; // photos choisies dans l'admin pour la flotte
  db.accounting = { ...emptyLedger(), ...db.accounting }; // paiements, dépenses, cautions, versements
  if (!Array.isArray(db.blocks)) db.blocks = []; // véhicules bloqués quelques jours par l'admin
  if (!Array.isArray(db.externalListings)) db.externalListings = []; // véhicules de particuliers
  if (!Array.isArray(db.properties)) db.properties = []; // biens immobiliers
  for (const l of db.externalListings) l.car.depositAmount = DEPOSIT_AMOUNT; // demandes reçues avant la caution unique
  for (const { driver } of db.bookings) {
    // Champs jamais demandés au client : l'ancien formulaire envoyait des valeurs inventées
    delete driver.birthDate;
    delete driver.licenseYear;
  }
  dbCache = db;
}

const photoStore = createPhotoStore({ get: (key) => store.get(key) });
const photoCars = (db) => db.cars.map((car) => withPhoto(car, db.carPhotos));

// Renvoie une copie : la modifier ne touche le cache qu'au moment de saveDb
function loadDb() {
  return structuredClone(dbCache);
}

function saveDb(db) {
  dbCache = db;
  return persist('db', db);
}

// --- Sessions admin : jeton signé HMAC-SHA256 dans un cookie HttpOnly + SameSite=Strict ---
// La déconnexion change le secret de session du compte : ses jetons émis avant deviennent invalides.
function createSessionToken(email, secret, ttlMs) {
  const payload = JSON.stringify({
    email,
    iat: Date.now(),
    exp: Date.now() + ttlMs,
    nonce: crypto.randomBytes(16).toString('hex'),
  });
  const payloadB64 = Buffer.from(payload).toString('base64url');
  return `${payloadB64}.${hmac(secret, payloadB64)}`;
}

// Le jeton désigne le compte ; sa signature est vérifiée avec le secret de ce compte.
function verifySessionToken(token) {
  if (!token || typeof token !== 'string' || token.length > 1000) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    const account = accounts.find(String(parsed.email || ''));
    if (!account || !safeEqual(sig, hmac(account.sessionSecret, payloadB64))) return null;
    if (!parsed.exp || Date.now() > parsed.exp || !parsed.nonce) return null;
    return { ...parsed, account };
  } catch {
    return null;
  }
}

// Jeton CSRF lié à la session (cookie lisible par le site, renvoyé dans l'en-tête X-CSRF-Token)
function csrfFor(session) {
  return hmac(session.account.sessionSecret, `csrf:${session.nonce}`);
}

function sessionCookies(account, ttlMs, persistent) {
  const token = createSessionToken(account.email, account.sessionSecret, ttlMs);
  const session = verifySessionToken(token);
  const maxAge = persistent ? `; Max-Age=${Math.floor(ttlMs / 1000)}` : '';
  return [
    `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/${maxAge}${COOKIE_SECURE}`,
    `${CSRF_COOKIE}=${csrfFor(session)}; SameSite=Strict; Path=/${maxAge}${COOKIE_SECURE}`,
  ];
}

const CLEAR_COOKIES = [
  `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${COOKIE_SECURE}`,
  `${CSRF_COOKIE}=; SameSite=Strict; Path=/; Max-Age=0${COOKIE_SECURE}`,
];

// Client connecté avec Discord, obligatoire pour réserver, proposer un véhicule et gérer ses dossiers.
// Sinon, répond à la requête et renvoie null.
function requireClient(req, res) {
  if (!discordLogin.enabled) {
    sendJson(res, 503, { error: 'La connexion Discord est indisponible pour le moment. Appelez-nous.' });
    return null;
  }
  const user = discordLogin.user(parseCookies(req));
  if (!user) sendJson(res, 401, { error: 'Connectez-vous avec Discord pour continuer.' });
  return user;
}

function parseCookies(req) {
  const header = String(req.headers.cookie || '').slice(0, 8192);
  const cookies = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx < 0) continue;
    const k = part.slice(0, idx).trim();
    let v = part.slice(idx + 1).trim();
    try {
      v = decodeURIComponent(v);
    } catch {
      /* valeur mal encodée : ignorée telle quelle */
    }
    cookies[k] = v;
  }
  return cookies;
}

function getAdminSession(req) {
  return verifySessionToken(parseCookies(req)[SESSION_COOKIE]);
}

function hasValidCsrf(req, session) {
  const header = req.headers['x-csrf-token'];
  const cookie = parseCookies(req)[CSRF_COOKIE];
  if (!header || !cookie || !safeEqual(header, cookie)) return false;
  return safeEqual(header, csrfFor(session));
}

// --- Booking helpers (server is the source of truth for IDs, prices & status) ---
const BOOKING_STATUSES = ['en_attente', 'confirmée', 'clés_remises', 'terminée', 'annulée'];
const CANCEL_NOTICE_MS = 2 * 60 * 60 * 1000; // annulation en ligne jusqu'à 2 h avant le départ
const frenchWall = (wall) => `${wall.slice(8, 10)}/${wall.slice(5, 7)}/${wall.slice(0, 4)} à ${wall.slice(11, 16)}`;
const ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CONTRACT_VERSION = 1; // texte accepté par le client : voir src/data/contract.ts
const BOOKING_ID_RE = /^BW-\d{4}-[A-Z0-9]{5,8}$/i;

// Référence unique : BW-2026-K7Q2MX pour un dossier, CT-2026-… pour un contrat
function generateRef(prefix, taken) {
  let ref;
  do {
    const bytes = crypto.randomBytes(6);
    let suffix = '';
    for (const b of bytes) suffix += ID_ALPHABET[b % ID_ALPHABET.length];
    ref = `${prefix}-${new Date().getFullYear()}-${suffix}`;
  } while (taken(ref));
  return ref;
}

function computeDays(pickupDate, pickupTime, returnDate, returnTime) {
  const start = new Date(`${pickupDate}T${pickupTime}Z`);
  const end = new Date(`${returnDate}T${returnTime}Z`);
  const diffMs = end.getTime() - start.getTime();
  if (diffMs <= 0) return 1;
  return Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

// Une demande crée un dossier par véhicule (clés, caution, paiement et retour séparés), tous liés au même contrat
function buildBookingsFromRequest(body, db, discordUser) {
  const v = validateBookingRequest(body);
  if (v.error) return { error: v.error };
  const { carIds, pickupDate, returnDate, pickupTime, returnTime, pickupAgency, returnAgency, driver } = v.data;

  const catalog = [...photoCars(db), ...publishedCars(db.externalListings)];
  const cars = carIds.map((id) => catalog.find((c) => c.id === id));
  if (cars.includes(undefined)) return { error: 'Véhicule introuvable.' };
  const unavailable = cars.find((c) => !c.available);
  if (unavailable) return { error: `${unavailable.name} n’est pas disponible actuellement.` };

  const options = {};
  for (const k of OPTION_KEYS) options[k] = Boolean(body.options && body.options[k] === true);

  const days = computeDays(pickupDate, pickupTime, returnDate, returnTime);
  const createdAt = new Date().toISOString();
  const contract = {
    id: generateRef('CT', (ref) => db.bookings.some((b) => b.contract?.id === ref)),
    version: CONTRACT_VERSION,
    acceptedAt: createdAt,
  };

  const bookings = [];
  for (const car of cars) {
    const rental = rentalPrice(car, days);
    bookings.push({
      id: generateRef('BW', (ref) => [...db.bookings, ...bookings].some((b) => b.id === ref)),
      car,
      pickupAgency,
      returnAgency,
      pickupDate,
      pickupTime,
      returnDate,
      returnTime,
      days,
      billed: rental.billed, // mois, semaines et jours facturés
      options,
      driver,
      totalEstimatedPrice: rental.price + computeOptionsPrice(options, days),
      // Véhicule de particulier : partage du prix de location, hors options
      ...(car.external ? { split: splitPrice(rental.price) } : {}),
      amountPaidOnline: 0,
      createdAt,
      status: 'en_attente',
      discord: discordIdentity(discordUser), // compte vérifié : rattache le dossier au client
      contract,
    });
  }
  return { bookings };
}

// Dossier avec son avis et l'état du paiement et de la caution (reçu)
const clientBooking = (booking, db) => ({ ...withReview(booking, db.reviews), settlement: settlementOf(booking, db.accounting) });

// Dossier complet pour l'admin (avis + propriétaire du véhicule de particulier)
function adminBooking(booking, db) {
  const open = ['en_attente', 'confirmée', 'clés_remises'].includes(booking.status);
  return {
    ...withOwner(clientBooking(booking, db), db.externalListings),
    overlaps: open ? overlappingBookings(db.bookings, booking) : [],
  };
}

// Un client n'accède qu'aux dossiers de son compte Discord
function findClientBooking(db, id, client) {
  return db.bookings.findIndex((b) => b.id === id && b.discord?.id === client.id);
}

// Dossier d'avant Discord : il faut la référence ET l'email du conducteur. Un dossier déjà rattaché reste à son compte.
function findClaimableBooking(db, id, email, client) {
  const ref = cleanStr(id, 40).toLowerCase();
  const mail = cleanStr(email, 120).toLowerCase();
  if (!mail || !BOOKING_ID_RE.test(ref)) return null;
  const booking = db.bookings.find((b) => b.id.toLowerCase() === ref && String(b.driver?.email || '').toLowerCase() === mail);
  return booking && (!booking.discord || booking.discord.id === client.id) ? booking : null;
}

// --- Limites de requêtes ---
const apiLimiter = new RateLimiter(300, 5 * 60 * 1000); // toutes les routes /api : 300 / 5 min / IP
const staticLimiter = new RateLimiter(1200, 5 * 60 * 1000); // fichiers du site
const loginIpLimiter = new RateLimiter(5, 15 * 60 * 1000); // 5 essais / 15 min / IP (remis à zéro si connexion réussie)
const loginAccountLimiter = new RateLimiter(20, 15 * 60 * 1000); // 20 essais / 15 min, toutes IP inconnues confondues
const createBookingLimiter = new RateLimiter(20, 60 * 60 * 1000);
// Une demande bloque les dates 3 jours : on limite combien une même personne peut en bloquer
const holdDatesLimiter = new RateLimiter(6, 60 * 60 * 1000);
const lookupLimiter = new RateLimiter(30, 15 * 60 * 1000);
const createListingLimiter = new RateLimiter(5, 60 * 60 * 1000); // véhicules proposés par des particuliers
const adminWriteLimiter = new RateLimiter(120, 5 * 60 * 1000);
const discordLoginLimiter = new RateLimiter(20, 15 * 60 * 1000);
const passwordChangeLimiter = new RateLimiter(5, 60 * 60 * 1000);
const accountCreateLimiter = new RateLimiter(10, 60 * 60 * 1000);
const twoFactorLoginLimiter = new RateLimiter(10, 15 * 60 * 1000); // codes essayés à la connexion, par compte
const twoFactorManageLimiter = new RateLimiter(10, 15 * 60 * 1000); // activer, désactiver, nouveaux codes de secours, par compte
const twoFactorSetup = createTwoFactorSetup();

// IP depuis lesquelles l'admin s'est connecté avec succès (30 jours, gardées avec le compte
// admin pour survivre aux redémarrages). Elles échappent à la limite globale du compte,
// mais gardent la limite par IP.
const TRUSTED_IP_TTL_MS = 30 * 24 * 60 * 60 * 1000;
function isTrustedAdminIp(ip) {
  return accounts.all().some(({ trustedIps = {} }) => Object.hasOwn(trustedIps, ip) && Date.now() < trustedIps[ip]);
}
function withTrustedIp(trustedIps, ip) {
  if (ip === 'unknown' || ip === '__proto__') return trustedIps || {};
  const now = Date.now();
  const kept = Object.entries(trustedIps || {})
    .filter(([k, exp]) => exp > now && k !== ip)
    .sort((x, y) => y[1] - x[1])
    .slice(0, 19);
  return Object.fromEntries([[ip, now + TRUSTED_IP_TTL_MS], ...kept]);
}

// --- HTTP Helpers ---
function sendJson(res, statusCode, data, extraHeaders = {}) {
  res.writeHead(statusCode, {
    ...securityHeaders(),
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(JSON.stringify(data));
}

function redirect(res, { location, cookies }) {
  res.writeHead(302, { ...securityHeaders(), 'Cache-Control': 'no-store', Location: location, 'Set-Cookie': cookies });
  res.end();
}

function tooMany(res, retryAfterSec, message) {
  return sendJson(res, 429, { error: message }, { 'Retry-After': String(retryAfterSec) });
}

function readJsonBody(req, maxBytes = MAX_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    const declared = Number(req.headers['content-length'] || 0);
    if (declared > maxBytes) {
      reject(new Error('PAYLOAD_TOO_LARGE'));
      return;
    }
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const body = Buffer.concat(chunks).toString('utf8');
      if (!body) return resolve({});
      const type = String(req.headers['content-type'] || '');
      if (!type.startsWith('application/json')) return reject(new Error('UNSUPPORTED_TYPE'));
      try {
        const parsed = JSON.parse(body);
        if (!parsed || typeof parsed !== 'object') return reject(new Error('INVALID_JSON'));
        resolve(parsed);
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

// --- Fichiers du site (build Vite) servis par le même serveur en production ---
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

function serveStatic(req, res, pathname) {
  if (!fs.existsSync(DIST_DIR)) return false;
  let rel;
  try {
    rel = decodeURIComponent(pathname);
  } catch {
    return false;
  }
  if (rel.includes('\0')) return false;
  let file = path.join(DIST_DIR, path.normalize(rel));
  // Jamais en dehors de dist/, jamais de fichier caché ni de type non listé
  const insideDist = file === DIST_DIR || file.startsWith(DIST_DIR + path.sep);
  const hidden = rel.split('/').some((seg) => seg.startsWith('.'));
  if (!insideDist || hidden || !fs.existsSync(file) || fs.statSync(file).isDirectory() || !MIME[path.extname(file).toLowerCase()]) {
    file = path.join(DIST_DIR, 'index.html'); // application monopage
  }
  const ext = path.extname(file).toLowerCase();
  const isAsset = file.includes(`${path.sep}assets${path.sep}`);
  res.writeHead(200, {
    ...securityHeaders(),
    'Content-Type': MIME[ext],
    'Cache-Control': isAsset ? 'public, max-age=31536000, immutable' : 'no-cache',
  });
  if (req.method === 'HEAD') return res.end(), true;
  fs.createReadStream(file).pipe(res);
  return true;
}

// Sur Render, la requête passe par Cloudflare puis par le proxy de Render. Chacun AJOUTE
// une adresse à la fin de X-Forwarded-For ; tout ce qui est à gauche a pu être écrit par
// le visiteur. On lit donc la liste de droite à gauche et on garde la première adresse qui
// n'est ni Cloudflare ni un réseau interne : c'est l'IP réelle, impossible à falsifier.
// True-Client-IP / CF-Connecting-IP ne sont jamais lus (un visiteur peut les envoyer lui-même).
// Plages Cloudflare : https://www.cloudflare.com/ips/
const TRUSTED_PROXIES = new net.BlockList();
for (const cidr of [
  '173.245.48.0/20', '103.21.244.0/22', '103.22.200.0/22', '103.31.4.0/22', '141.101.64.0/18',
  '108.162.192.0/18', '190.93.240.0/20', '188.114.96.0/20', '197.234.240.0/22', '198.41.128.0/17',
  '162.158.0.0/15', '104.16.0.0/13', '104.24.0.0/14', '172.64.0.0/13', '131.0.72.0/22',
  // réseaux internes (proxy de Render, machine locale)
  '10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16', '127.0.0.0/8', '100.64.0.0/10', '169.254.0.0/16',
]) {
  const [ip, bits] = cidr.split('/');
  TRUSTED_PROXIES.addSubnet(ip, Number(bits), 'ipv4');
}
for (const cidr of [
  '2400:cb00::/32', '2606:4700::/32', '2803:f800::/32', '2405:b500::/32', '2405:8100::/32',
  '2a06:98c0::/29', '2c0f:f248::/32', '::1/128', 'fc00::/7', 'fe80::/10',
]) {
  const [ip, bits] = cidr.split('/');
  TRUSTED_PROXIES.addSubnet(ip, Number(bits), 'ipv6');
}

function normalizeIp(raw) {
  let ip = String(raw || '').trim();
  if (ip.startsWith('[')) ip = ip.slice(1, ip.indexOf(']')); // [::1]:1234
  else if (/^\d+\.\d+\.\d+\.\d+:\d+$/.test(ip)) ip = ip.split(':')[0]; // 1.2.3.4:5678
  if (ip.startsWith('::ffff:') && net.isIPv4(ip.slice(7))) ip = ip.slice(7);
  return net.isIP(ip) ? ip : null;
}

function isTrustedProxy(ip) {
  return TRUSTED_PROXIES.check(ip, net.isIPv6(ip) ? 'ipv6' : 'ipv4');
}

function getClientIp(req) {
  const socketIp = normalizeIp(req.socket.remoteAddress) || 'unknown';
  if (!TRUST_PROXY) return socketIp;
  const chain = String(req.headers['x-forwarded-for'] || '').slice(0, 2000).split(',');
  for (let i = chain.length - 1; i >= 0; i--) {
    const ip = normalizeIp(chain[i]);
    if (!ip) return socketIp; // valeur illisible : on s'arrête là plutôt que de croire la suite
    if (!isTrustedProxy(ip)) return ip;
  }
  return socketIp;
}

// L'origine de la requête doit être le site lui-même (protection CSRF + CORS fermé)
function isAllowedOrigin(req) {
  let origin = req.headers.origin;
  if (!origin && req.headers.referer) {
    try {
      origin = new URL(req.headers.referer).origin;
    } catch {
      return false;
    }
  }
  if (!origin || origin === 'null') return false;
  origin = origin.replace(/\/$/, '');
  if (ALLOWED_ORIGINS.has(origin)) return true;
  const proto = IS_PROD ? 'https' : 'http';
  return origin === `${proto}://${req.headers.host}`;
}

await initAdmin();
await initDb();

// Secret des sessions client, créé au premier démarrage et gardé dans le stockage
async function clientSessionSecret() {
  const saved = await store.get('client-auth');
  if (saved) return saved.sessionSecret;
  const sessionSecret = newSessionSecret();
  await store.set('client-auth', { sessionSecret });
  return sessionSecret;
}
const discordLogin = await createDiscordLogin({
  secret: await clientSessionSecret(),
  logouts: (await store.get('client-sessions')) || {},
  saveLogouts: (logouts) => persist('client-sessions', logouts),
});

// Catalogue piloté par Google Sheets si GOOGLE_SHEET_CSV_URL est définie (voir server/sheetSync.mjs)
const sheetSync = createSheetSync({ getDb: loadDb, saveDb });
const externalSheet = createExternalSheet({ getListings: () => dbCache.externalListings });
const discord = createDiscord();

// Paiements en retard : chacun est signalé une seule fois, et de nouveau essayé si Discord n'a pas répondu
const HOURLY_MS = 60 * 60 * 1000;
async function alertLatePayments() {
  if (!discord.status().enabled) return;
  const late = newLatePayments(dbCache).slice(0, MAX_LATE_PER_ALERT);
  if (late.length === 0 || !(await discord.notify(lateAlert(late)))) return;
  const db = loadDb();
  for (const p of late) db.accounting.lateAlerts[p.bookingId] = p.number;
  await saveDb(db);
}
const checkLatePayments = () => alertLatePayments().catch((err) => console.error('Alerte de retard impossible :', err.message));

// PDF des semaines terminées : envoyé une fois la semaine finie, puis de nouveau si elle change (paiement annulé, clôture…)
// Durée de conservation des données personnelles : voir server/privacy.mjs
async function eraseOldData() {
  const db = loadDb();
  if (eraseExpired(db)) await saveDb(db);
  await discordLogin.forgetOldLogouts();
}
const checkOldData = () => eraseOldData().catch((err) => console.error('Effacement des anciennes données impossible :', err.message));

let weekReportsRunning = false;
let weekReportsError = null;
async function sendWeekReports() {
  if (weekReportsRunning || !externalSheet.status().enabled) return;
  weekReportsRunning = true;
  try {
    for (const report of pendingWeekReports(dbCache)) {
      const { start } = report.week;
      await externalSheet.sendWeekPdf(start, weekName(start), await buildWeekPdf(report));
      const db = loadDb();
      db.accounting.weekReports[start] = report.hash;
      await saveDb(db);
    }
    weekReportsError = null;
  } catch (err) {
    weekReportsError = cleanStr(err && err.message, 300) || 'erreur inconnue';
    logSecurity('week_report_failed', { ip: 'server', severity: 'info', reason: weekReportsError });
  } finally {
    weekReportsRunning = false;
  }
}
const accountingView = (db) => ({
  ...buildAccounting(db),
  reports: { enabled: externalSheet.status().enabled, error: weekReportsError, pending: pendingWeekReports(db).map((r) => r.week.start) },
});

const SHEET_LOCKED_MSG = 'Le catalogue est géré depuis Google Sheets : modifie la feuille, le site se met à jour tout seul.';

const server = http.createServer(async (req, res) => {
  let url;
  try {
    url = new URL(req.url, 'http://localhost');
  } catch {
    return sendJson(res, 400, { error: 'URL invalide.' });
  }
  const pathname = url.pathname;
  const method = req.method;
  const clientIp = getClientIp(req);
  const isApi = pathname.startsWith('/api/');

  try {
    // HTTPS obligatoire en production (Render termine le TLS et indique le protocole d'origine)
    if (IS_PROD && req.headers['x-forwarded-proto'] === 'http') {
      const host = process.env.RENDER_EXTERNAL_HOSTNAME || req.headers.host;
      res.writeHead(308, { ...securityHeaders(), Location: `https://${host}${req.url}` });
      return res.end();
    }

    if (method === 'GET' && pathname === '/api/health') {
      return sendJson(res, 200, { ok: true });
    }

    // Robots qui cherchent des fichiers sensibles : on journalise et on répond 404
    if (isProbePath(pathname)) {
      logSecurity('probe_sensitive_path', { ip: clientIp, path: pathname.slice(0, 200), ua: String(req.headers['user-agent'] || '').slice(0, 120) });
      return sendJson(res, 404, { error: 'Route introuvable.' });
    }

    // Limite globale par IP
    const limiter = isApi ? apiLimiter : staticLimiter;
    const global = limiter.hit(clientIp);
    if (!global.allowed) {
      if (global.count === limiter.max + 1) logSecurity('rate_limit_global', { ip: clientIp, path: pathname.slice(0, 200) });
      return tooMany(res, global.retryAfterSec, 'Trop de requêtes. Réessayez dans quelques minutes.');
    }

    // CORS fermé : aucune autre origine n'est autorisée, les requêtes préliminaires sont refusées
    if (method === 'OPTIONS') {
      return sendJson(res, 403, { error: 'Origine non autorisée.' });
    }

    // Photos envoyées depuis l'admin : leur adresse change à chaque envoi, le navigateur peut les garder
    const photoMatch = pathname.match(PHOTO_PATH_RE);
    if ((method === 'GET' || method === 'HEAD') && photoMatch) {
      const photo = await photoStore.read(photoMatch[1]);
      if (!photo) return sendJson(res, 404, { error: 'Photo introuvable.' });
      res.writeHead(200, {
        ...securityHeaders(),
        'Content-Type': photo.type,
        'Content-Length': photo.data.length,
        'Cache-Control': 'public, max-age=31536000, immutable',
      });
      return res.end(method === 'HEAD' ? undefined : photo.data);
    }

    if ((method === 'GET' || method === 'HEAD') && !isApi) {
      if (serveStatic(req, res, pathname)) return;
    }

    // Protection CSRF n°1 : toute écriture doit venir du site lui-même
    const isWrite = !['GET', 'HEAD'].includes(method);
    if (isApi && isWrite && !isAllowedOrigin(req)) {
      logSecurity('csrf_bad_origin', {
        ip: clientIp,
        path: pathname.slice(0, 200),
        origin: String(req.headers.origin || req.headers.referer || '').slice(0, 200),
      });
      return sendJson(res, 403, { error: 'Origine non autorisée.' });
    }

    // --- CONNEXION DISCORD (clients) ---
    if (method === 'GET' && discordLogin.enabled && (pathname === '/api/auth/discord' || pathname === '/api/auth/discord/callback')) {
      const rl = discordLoginLimiter.hit(clientIp);
      if (!rl.allowed) {
        logSecurity('rate_limit_discord_login', { ip: clientIp });
        return tooMany(res, rl.retryAfterSec, 'Trop de tentatives. Réessayez dans quelques minutes.');
      }
      if (pathname === '/api/auth/discord') return redirect(res, discordLogin.start());
      return redirect(res, await discordLogin.finish(url.searchParams, parseCookies(req), clientIp));
    }

    // Client connecté et ses dossiers, quel que soit l'appareil
    if (method === 'GET' && pathname === '/api/public/me') {
      const user = discordLogin.user(parseCookies(req));
      const mine = user ? dbCache.bookings.filter((b) => b.discord?.id === user.id) : [];
      return sendJson(res, 200, {
        discordEnabled: discordLogin.enabled,
        user,
        bookings: mine.map((b) => clientBooking(b, dbCache)),
      });
    }

    // Copie de ses données, à télécharger (droit d'accès)
    if (method === 'GET' && pathname === '/api/public/my-data') {
      const user = requireClient(req, res);
      if (!user) return;
      return sendJson(res, 200, clientData(dbCache, user, (b) => clientBooking(b, dbCache)), { 'Content-Disposition': 'attachment; filename="mes-donnees-bw.json"' });
    }

    if (method === 'POST' && pathname === '/api/public/logout') {
      await discordLogin.logout(parseCookies(req));
      return sendJson(res, 200, { success: true }, { 'Set-Cookie': discordLogin.logoutCookies });
    }

    // --- PUBLIC ROUTES ---
    if (method === 'GET' && pathname === '/api/public/catalog') {
      return sendJson(res, 200, {
        cars: photoCars(dbCache),
        externalCars: publishedCars(dbCache.externalListings),
        properties: publishedProperties(dbCache.properties),
        categories: dbCache.categories,
        collections: dbCache.collections,
        managedBySheet: sheetSync.enabled,
        ...publicReviews(dbCache.reviews),
      });
    }

    // Dates déjà prises, sans nom ni référence de dossier
    if (method === 'GET' && pathname === '/api/public/availability') {
      return sendJson(res, 200, { busy: busyPeriods(dbCache) });
    }

    if (method === 'POST' && pathname === '/api/public/bookings') {
      const client = requireClient(req, res);
      if (!client) return;
      const rl = createBookingLimiter.hit(clientIp);
      if (!rl.allowed) {
        logSecurity('rate_limit_booking', { ip: clientIp });
        return tooMany(res, rl.retryAfterSec, 'Trop de réservations depuis cet appareil. Réessayez plus tard.');
      }
      const body = await readJsonBody(req);
      const db = loadDb();
      const { error, bookings } = buildBookingsFromRequest(body, db, client);
      if (error) return sendJson(res, 400, { error });
      // Tout ou rien : un seul véhicule pris bloque l'envoi, le client choisit alors quoi changer
      for (const booking of bookings) {
        const taken = busyConflict(db, booking);
        if (taken) return sendJson(res, 409, { error: `${booking.car.name} n’est pas disponible du ${frenchWall(taken.from)} au ${frenchWall(taken.to)}. Changez les dates ou retirez ce véhicule.` });
      }
      const pending = pendingHoldsOf(db.bookings, client.id);
      if (pending + bookings.length > MAX_PENDING_PER_CLIENT) {
        const left = MAX_PENDING_PER_CLIENT - pending;
        const advice = left > 0 ? `Vous pouvez encore en demander ${left}.` : 'Attendez notre réponse avant d’envoyer une autre demande.';
        return sendJson(res, 409, { error: `Vous avez déjà ${pending} véhicule${pending > 1 ? 's' : ''} en attente, pour ${MAX_PENDING_PER_CLIENT} au maximum. ${advice}` });
      }
      // Limite par appareil ET par compte Discord
      const hold = holdDatesLimiter.hit(clientIp);
      const holdAccount = holdDatesLimiter.hit(`discord:${client.id}`);
      if (!hold.allowed || !holdAccount.allowed) {
        logSecurity('rate_limit_booking', { ip: clientIp });
        return tooMany(res, Math.max(hold.allowed ? 0 : hold.retryAfterSec, holdAccount.allowed ? 0 : holdAccount.retryAfterSec), 'Trop de réservations depuis cet appareil. Réessayez plus tard.');
      }
      db.bookings.unshift(...bookings);
      await saveDb(db);
      discord.notify(bookingAlert(bookings)); // en arrière-plan : la réponse n'attend pas Discord
      return sendJson(res, 201, { bookings });
    }

    // Un particulier propose son véhicule : rien n'est publié avant la validation d'un admin
    if (method === 'POST' && pathname === '/api/public/listings') {
      const client = requireClient(req, res);
      if (!client) return;
      const rl = createListingLimiter.hit(clientIp);
      if (!rl.allowed) {
        logSecurity('rate_limit_listing', { ip: clientIp });
        return tooMany(res, rl.retryAfterSec, 'Trop de propositions depuis cet appareil. Réessayez plus tard.');
      }
      const body = await readJsonBody(req, 16 * 1024);
      if (body.acceptShare !== true) return sendJson(res, 400, { error: 'Vous devez accepter le partage des revenus.' });
      const db = loadDb();
      if (db.externalListings.filter((l) => l.status === 'en_attente').length >= MAX_PENDING_LISTINGS) {
        return sendJson(res, 503, { error: 'Trop de demandes en attente. Réessayez dans quelques jours.' });
      }
      const { id, carId } = newListingIds(db.externalListings);
      const { data, error } = validateListing(body, {
        carId,
        categories: db.categories,
        collections: db.collections,
        discord: discordIdentity(client),
      });
      if (error) return sendJson(res, 400, { error });
      if (db.externalListings.some((l) => l.status === 'en_attente' && ownerKey(l.owner) === ownerKey(data.owner))) {
        return sendJson(res, 409, { error: 'Vous avez déjà une demande en attente. Nous vous répondons avant que vous puissiez en envoyer une autre.' });
      }
      const listing = buildListing(id, data);
      db.externalListings.unshift(listing);
      await saveDb(db);
      discord.notify(listingAlert(listing));
      return sendJson(res, 201, { id });
    }

    // Dossier fait par email, avant Discord : la référence et l'email le rattachent au compte connecté
    if (method === 'POST' && pathname === '/api/public/bookings/claim') {
      const client = requireClient(req, res);
      if (!client) return;
      const rl = lookupLimiter.hit(clientIp);
      if (!rl.allowed) {
        logSecurity('rate_limit_lookup', { ip: clientIp });
        return tooMany(res, rl.retryAfterSec, 'Trop de recherches. Réessayez dans quelques minutes.');
      }
      const body = await readJsonBody(req);
      const db = loadDb();
      const booking = findClaimableBooking(db, body.id, body.email, client);
      if (!booking) {
        logSecurity('booking_claim_failed', { ip: clientIp, severity: 'info' });
        return sendJson(res, 404, { error: 'Réservation introuvable pour cette référence et cet email.' });
      }
      if (!booking.discord) {
        booking.discord = discordIdentity(client);
        await saveDb(db);
      }
      return sendJson(res, 200, { booking: clientBooking(booking, db) });
    }

    const cancelMatch = pathname.match(/^\/api\/public\/bookings\/([^/]+)\/cancel$/);
    if (method === 'POST' && cancelMatch) {
      const client = requireClient(req, res);
      if (!client) return;
      const rl = lookupLimiter.hit(clientIp);
      if (!rl.allowed) {
        logSecurity('rate_limit_lookup', { ip: clientIp });
        return tooMany(res, rl.retryAfterSec, 'Trop de tentatives. Réessayez dans quelques minutes.');
      }
      let id;
      try {
        id = decodeURIComponent(cancelMatch[1]);
      } catch {
        return sendJson(res, 400, { error: 'Référence invalide.' });
      }
      const db = loadDb();
      const idx = findClientBooking(db, id, client);
      if (idx === -1) {
        logSecurity('booking_cancel_failed', { ip: clientIp, severity: 'info' });
        return sendJson(res, 404, { error: 'Réservation introuvable sur votre compte Discord.' });
      }
      if (!['en_attente', 'confirmée'].includes(db.bookings[idx].status)) {
        return sendJson(res, 409, { error: 'Cette réservation ne peut plus être annulée en ligne.' });
      }
      const { status, pickupDate, pickupTime } = db.bookings[idx];
      if (status === 'confirmée' && wallMs(`${pickupDate}T${pickupTime}`) - wallMs(parisNow()) < CANCEL_NOTICE_MS) {
        return sendJson(res, 409, { error: 'Le départ est dans moins de 2 heures : appelez-nous pour annuler.' });
      }
      setBookingStatus(db.bookings[idx], 'annulée');
      await saveDb(db);
      discord.notify(cancelAlert(db.bookings[idx]));
      return sendJson(res, 200, { booking: clientBooking(db.bookings[idx], db) });
    }

    // Avis client : compte Discord du dossier, location terminée, un seul avis
    const reviewMatch = pathname.match(/^\/api\/public\/bookings\/([^/]+)\/review$/);
    if (method === 'POST' && reviewMatch) {
      const client = requireClient(req, res);
      if (!client) return;
      const rl = lookupLimiter.hit(clientIp);
      if (!rl.allowed) {
        logSecurity('rate_limit_lookup', { ip: clientIp });
        return tooMany(res, rl.retryAfterSec, 'Trop de tentatives. Réessayez dans quelques minutes.');
      }
      let id;
      try {
        id = decodeURIComponent(reviewMatch[1]);
      } catch {
        return sendJson(res, 400, { error: 'Référence invalide.' });
      }
      const body = await readJsonBody(req, 8 * 1024);
      const db = loadDb();
      const idx = findClientBooking(db, id, client);
      if (idx === -1) {
        logSecurity('booking_review_failed', { ip: clientIp, severity: 'info' });
        return sendJson(res, 404, { error: 'Réservation introuvable sur votre compte Discord.' });
      }
      const booking = db.bookings[idx];
      if (booking.status !== 'terminée') {
        return sendJson(res, 409, { error: 'Vous pourrez laisser un avis une fois la location terminée.' });
      }
      if (db.reviews.some((r) => r.bookingId === booking.id)) {
        return sendJson(res, 409, { error: 'Vous avez déjà donné votre avis sur cette location.' });
      }
      const { data, error } = validateReview(body);
      if (error) return sendJson(res, 400, { error });
      db.reviews.unshift(buildReview(booking, data));
      await saveDb(db);
      return sendJson(res, 201, { booking: clientBooking(booking, db), ...publicReviews(db.reviews) });
    }

    // --- ADMIN AUTH ROUTES ---
    if (method === 'GET' && pathname === '/api/admin/me') {
      const session = getAdminSession(req);
      return sendJson(res, 200, {
        authenticated: Boolean(session),
        email: session ? session.email : null,
      });
    }

    if (method === 'POST' && pathname === '/api/admin/login') {
      // L'essai est compté AVANT la vérification du mot de passe : des requêtes envoyées
      // en parallèle ne peuvent plus passer toutes avant que la première soit comptée.
      const ipRate = loginIpLimiter.hit(clientIp);
      // Une IP qui s'est déjà connectée avec succès récemment n'est pas bloquée par la limite
      // globale du compte : un attaquant ne peut pas empêcher l'admin de se connecter.
      const knownIp = isTrustedAdminIp(clientIp);
      const accountRate = knownIp ? { allowed: true, retryAfterSec: 0 } : loginAccountLimiter.hit('admin');
      if (!ipRate.allowed || !accountRate.allowed) {
        const wait = Math.max(ipRate.allowed ? 0 : ipRate.retryAfterSec, accountRate.allowed ? 0 : accountRate.retryAfterSec);
        logSecurity('login_blocked', { ip: clientIp, severity: accountRate.allowed ? 'warn' : 'high' });
        return tooMany(res, wait, `Trop de tentatives. Réessayez dans ${Math.ceil(wait / 60)} minute(s).`);
      }

      const body = await readJsonBody(req, 4 * 1024);
      const email = normalizeLogin(body.email);
      const password = String(body.password || '').slice(0, 200);
      const rememberMe = body.rememberMe === true;

      const account = accounts.find(email);
      // Le mot de passe est toujours vérifié (même si l'identifiant est faux) pour un temps de réponse constant
      const target = account || accounts.owner();
      const checkedHash = target.passwordHash;
      const passwordMatch = await verifyPassword(password, target);
      const rehash = account && passwordMatch && needsRehash(account) ? await hashPassword(password) : null;

      // Refusé aussi si le mot de passe a changé ou si le compte a été supprimé pendant la vérification
      const passwordAccepted = account && passwordMatch && account.passwordHash === checkedHash && accounts.all().includes(account);

      // Double authentification : le mot de passe est bon, il faut encore le code.
      // Pas d'attente (await) entre la vérification du code et son enregistrement : il ne peut pas servir deux fois.
      let secondFactor = null;
      if (passwordAccepted && account.twoFactor) {
        if (!body.code) return sendJson(res, 200, { authenticated: false, twoFactorRequired: true });
        // Compteur à part pour les IP connues : quelqu'un d'autre ne peut pas bloquer le vrai titulaire
        const codeKey = `${account.email}|${knownIp ? clientIp : ''}`;
        const codeRate = twoFactorLoginLimiter.hit(codeKey);
        if (!codeRate.allowed) {
          logSecurity('two_factor_blocked', { ip: clientIp, account: account.email, severity: 'high' });
          return tooMany(res, codeRate.retryAfterSec, `Trop de codes essayés. Réessayez dans ${Math.ceil(codeRate.retryAfterSec / 60)} minute(s).`);
        }
        secondFactor = consumeCode(account.twoFactor, body.code);
        if (!secondFactor) {
          logSecurity('two_factor_failed', { ip: clientIp, account: account.email, severity: 'warn' });
          return sendJson(res, 401, { error: 'Code incorrect ou déjà utilisé.', twoFactorRequired: true });
        }
        twoFactorLoginLimiter.reset(codeKey);
        if (secondFactor.usedRecovery) logSecurity('recovery_code_used', { ip: clientIp, account: account.email, severity: 'warn' });
      }

      const accepted =
        passwordAccepted &&
        (await accounts.update(account, {
          ...(rehash && { salt: rehash.salt, passwordHash: rehash.hash, kdf: rehash.kdf }), // ancien hachage mis à niveau
          ...(secondFactor && { twoFactor: secondFactor.twoFactor }),
          trustedIps: withTrustedIp(account.trustedIps, clientIp),
          lastLoginAt: new Date().toISOString(),
        }));
      if (!accepted) {
        logSecurity('login_failed', { ip: clientIp, email: email.slice(0, 60), severity: 'warn' });
        return sendJson(res, 401, { error: 'Identifiant ou mot de passe incorrect.' });
      }

      loginIpLimiter.reset(clientIp);
      logSecurity('login_success', { ip: clientIp, account: account.email, severity: 'info' });
      const ttl = rememberMe ? REMEMBER_TTL_MS : SESSION_TTL_MS;
      return sendJson(
        res,
        200,
        { authenticated: true, email: account.email },
        { 'Set-Cookie': sessionCookies(account, ttl, rememberMe) }
      );
    }

    // --- PROTECTED ADMIN ROUTES ---
    if (pathname.startsWith('/api/admin/')) {
      const session = getAdminSession(req);
      if (!session) {
        logSecurity('admin_unauthorized', { ip: clientIp, path: pathname.slice(0, 200), method, severity: 'info' });
        return sendJson(res, 401, { error: 'Accès non autorisé. Authentification requise.' }, { 'Set-Cookie': CLEAR_COOKIES });
      }

      // Protection CSRF n°2 : jeton lié à la session obligatoire pour toute écriture admin
      if (isWrite) {
        if (!hasValidCsrf(req, session)) {
          logSecurity('csrf_bad_token', { ip: clientIp, path: pathname.slice(0, 200), severity: 'high' });
          return sendJson(res, 403, { error: 'Jeton de sécurité invalide. Rechargez la page.' });
        }
        const rl = adminWriteLimiter.hit(clientIp);
        if (!rl.allowed) return tooMany(res, rl.retryAfterSec, 'Trop de modifications. Patientez un instant.');
      }

      if (method === 'POST' && pathname === '/api/admin/logout') {
        // Nouveau secret : toutes les sessions ouvertes avec ce compte sont fermées
        await accounts.update(session.account, { sessionSecret: newSessionSecret() });
        logSecurity('logout', { ip: clientIp, account: session.email, severity: 'info' });
        return sendJson(res, 200, { authenticated: false }, { 'Set-Cookie': CLEAR_COOKIES });
      }

      if (method === 'GET' && pathname === '/api/admin/security-events') {
        return sendJson(res, 200, { events: getSecurityEvents() });
      }

      if (method === 'POST' && pathname === '/api/admin/change-password') {
        const rl = passwordChangeLimiter.hit(clientIp);
        if (!rl.allowed) return tooMany(res, rl.retryAfterSec, 'Trop de tentatives. Réessayez plus tard.');
        const body = await readJsonBody(req, 4 * 1024);
        const currentPassword = String(body.currentPassword || '').slice(0, 200);
        const newPassword = String(body.newPassword || '');
        const weak = checkPasswordStrength(newPassword);
        if (weak) return sendJson(res, 400, { error: weak });
        const { account } = session;
        if (!(await verifyPassword(currentPassword, account))) {
          logSecurity('password_change_failed', { ip: clientIp, severity: 'high' });
          return sendJson(res, 403, { error: 'Mot de passe actuel incorrect.' });
        }
        const { salt, hash, kdf } = await hashPassword(newPassword);
        await accounts.update(account, {
          salt,
          passwordHash: hash,
          kdf,
          sessionSecret: newSessionSecret(),
          trustedIps: withTrustedIp({}, clientIp), // seule l'IP actuelle reste de confiance
        });
        logSecurity('password_changed', { ip: clientIp, account: account.email, severity: 'warn' });
        return sendJson(res, 200, { success: true }, { 'Set-Cookie': sessionCookies(account, SESSION_TTL_MS, false) });
      }

      // Double authentification du compte connecté
      if (method === 'POST' && pathname.startsWith('/api/admin/two-factor/')) {
        const { account } = session;
        const rl = twoFactorManageLimiter.hit(account.email);
        if (!rl.allowed) return tooMany(res, rl.retryAfterSec, 'Trop de tentatives. Réessayez dans quelques minutes.');
        const body = await readJsonBody(req, 4 * 1024);
        const action = pathname.slice('/api/admin/two-factor/'.length);

        if (action === 'enable') {
          if (account.twoFactor) return sendJson(res, 409, { error: 'La double authentification est déjà activée.' });
          const { twoFactor, codes, error } = twoFactorSetup.finish(account, body.code);
          if (error) return sendJson(res, 400, { error });
          // Les appareils connectés avant l'activation doivent repasser par le code
          await accounts.update(account, { twoFactor, sessionSecret: newSessionSecret(), trustedIps: withTrustedIp({}, clientIp) });
          logSecurity('two_factor_enabled', { ip: clientIp, account: account.email, severity: 'warn' });
          return sendJson(res, 200, { twoFactor: twoFactorStatus(account), codes }, { 'Set-Cookie': sessionCookies(account, SESSION_TTL_MS, false) });
        }

        // Les autres actions demandent le mot de passe : une session volée ne suffit pas
        if (!(await verifyPassword(String(body.currentPassword || '').slice(0, 200), account))) {
          logSecurity('two_factor_denied', { ip: clientIp, account: account.email, severity: 'high' });
          return sendJson(res, 403, { error: 'Mot de passe incorrect.' });
        }

        if (action === 'setup') {
          if (account.twoFactor) return sendJson(res, 409, { error: 'La double authentification est déjà activée.' });
          return sendJson(res, 200, twoFactorSetup.start(account));
        }

        if (action === 'disable' || action === 'recovery-codes') {
          if (!account.twoFactor) return sendJson(res, 409, { error: 'La double authentification n’est pas activée.' });
          const used = consumeCode(account.twoFactor, body.code);
          if (!used) return sendJson(res, 403, { error: 'Code incorrect ou déjà utilisé. Attendez le code suivant.' });
          if (action === 'disable') {
            await accounts.update(account, { twoFactor: undefined });
            logSecurity('two_factor_disabled', { ip: clientIp, account: account.email, severity: 'high' });
            return sendJson(res, 200, { twoFactor: twoFactorStatus(account) });
          }
          const { codes, recovery } = newRecoveryCodes(used.twoFactor.secret);
          await accounts.update(account, { twoFactor: { ...used.twoFactor, recovery } });
          logSecurity('recovery_codes_renewed', { ip: clientIp, account: account.email, severity: 'warn' });
          return sendJson(res, 200, { twoFactor: twoFactorStatus(account), codes });
        }
      }

      // Comptes admin : la liste complète et les modifications sont réservées au compte principal
      if (pathname === '/api/admin/accounts' || pathname.startsWith('/api/admin/accounts/')) {
        const owner = accounts.isOwner(session.account);
        const reply = (status) =>
          sendJson(res, status, { email: session.email, owner, twoFactor: twoFactorStatus(session.account), accounts: owner ? accounts.list() : [] });
        if (method === 'GET' && pathname === '/api/admin/accounts') return reply(200);
        if (!owner) {
          logSecurity('accounts_forbidden', { ip: clientIp, account: session.email, severity: 'warn' });
          return sendJson(res, 403, { error: 'Seul le compte principal peut gérer les comptes.' });
        }

        if (method === 'POST' && pathname === '/api/admin/accounts') {
          const rl = accountCreateLimiter.hit(clientIp);
          if (!rl.allowed) return tooMany(res, rl.retryAfterSec, 'Trop de tentatives. Réessayez plus tard.');
          const body = await readJsonBody(req, 4 * 1024);
          // Une session volée ne suffit pas pour se créer un accès durable
          if (!(await verifyPassword(String(body.currentPassword || '').slice(0, 200), session.account))) {
            logSecurity('account_create_denied', { ip: clientIp, severity: 'high' });
            return sendJson(res, 403, { error: 'Votre mot de passe actuel est incorrect.' });
          }
          const { account, error } = await accounts.add(body);
          if (error) return sendJson(res, 400, { error });
          logSecurity('account_created', { ip: clientIp, account: account.email, severity: 'warn' });
          return reply(201);
        }

        // Employé qui a perdu son téléphone et ses codes de secours
        const resetMatch = pathname.match(/^\/api\/admin\/accounts\/([^/]+)\/reset-two-factor$/);
        if (method === 'POST' && resetMatch) {
          const rl = twoFactorManageLimiter.hit(session.email);
          if (!rl.allowed) return tooMany(res, rl.retryAfterSec, 'Trop de tentatives. Réessayez dans quelques minutes.');
          const body = await readJsonBody(req, 4 * 1024);
          if (!(await verifyPassword(String(body.currentPassword || '').slice(0, 200), session.account))) {
            logSecurity('two_factor_denied', { ip: clientIp, account: session.email, severity: 'high' });
            return sendJson(res, 403, { error: 'Votre mot de passe est incorrect.' });
          }
          const target = accounts.extraById(resetMatch[1]);
          if (!target) return sendJson(res, 404, { error: 'Compte introuvable.' });
          await accounts.update(target, { twoFactor: undefined, sessionSecret: newSessionSecret(), trustedIps: {} });
          logSecurity('two_factor_reset', { ip: clientIp, account: target.email, severity: 'warn' });
          return reply(200);
        }

        if (method === 'DELETE') {
          const removed = await accounts.remove(pathname.slice('/api/admin/accounts/'.length));
          if (!removed) return sendJson(res, 404, { error: 'Compte introuvable.' });
          logSecurity('account_deleted', { ip: clientIp, account: removed.email, severity: 'warn' });
          return reply(200);
        }
      }

      // Synchro Google Sheets : état + relecture immédiate
      if (pathname === '/api/admin/sheet-sync') {
        if (method === 'GET') return sendJson(res, 200, sheetSync.status());
        if (method === 'POST') {
          if (!sheetSync.enabled) return sendJson(res, 400, { error: 'Aucune feuille Google Sheets configurée (GOOGLE_SHEET_CSV_URL).' });
          const status = await sheetSync.runOnce();
          return sendJson(res, 200, {
            status,
            cars: photoCars(dbCache),
            categories: dbCache.categories,
            collections: dbCache.collections,
          });
        }
      }

      const decodeId = (m) => {
        try {
          return cleanStr(decodeURIComponent(m[1]), 80);
        } catch {
          return '';
        }
      };

      // Photos : modifiables ici même quand la feuille Google fait foi pour le reste
      const carPhotoMatch = pathname.match(/^\/api\/admin\/car-photos\/([^/]+)$/);
      if (method === 'PUT' && carPhotoMatch) {
        const id = decodeId(carPhotoMatch);
        const body = await readJsonBody(req);
        const db = loadDb();
        if (!db.cars.some((c) => c.id === id)) return sendJson(res, 404, { error: 'Véhicule introuvable.' });
        if (body.url === null) {
          delete db.carPhotos[id];
        } else {
          const photo = photoUrl(body.url);
          if (!photo) return sendJson(res, 400, { error: 'La photo doit être un lien https:// valide.' });
          db.carPhotos[id] = photo;
        }
        await saveDb(db);
        return sendJson(res, 200, { cars: photoCars(db) });
      }

      // Quand la feuille fait foi, les véhicules et catégories ne se modifient plus depuis l'admin
      if (
        sheetSync.enabled &&
        ((pathname === '/api/admin/cars' || pathname.startsWith('/api/admin/cars/') || pathname === '/api/admin/categories') &&
          method !== 'GET')
      ) {
        return sendJson(res, 409, { error: SHEET_LOCKED_MSG });
      }

      // Alertes Discord : état, puis message d'essai
      if (method === 'GET' && pathname === '/api/admin/alerts') return sendJson(res, 200, discord.status());
      if (method === 'POST' && pathname === '/api/admin/alerts/test') {
        await discord.notify(testAlert());
        return sendJson(res, 200, discord.status());
      }

      // Bookings management
      if (method === 'GET' && pathname === '/api/admin/bookings') {
        return sendJson(res, 200, { bookings: dbCache.bookings.map((b) => adminBooking(b, dbCache)) });
      }

      // Comptabilité : lecture, puis écritures (voir server/accounting.mjs)
      if (method === 'GET' && pathname === '/api/admin/accounting') {
        return sendJson(res, 200, accountingView(dbCache));
      }
      if (isWrite && pathname.startsWith('/api/admin/accounting/')) {
        const body = method === 'DELETE' ? null : await readJsonBody(req, 32 * 1024);
        const db = loadDb();
        const path = pathname.slice('/api/admin/accounting/'.length).split('/');
        const { error, status } = applyAccounting(db, method, path, body, session.email);
        if (error) return sendJson(res, status, { error });
        await saveDb(db);
        if (path[0] === 'weeks') sendWeekReports(); // en arrière-plan : la réponse n'attend pas Google
        // Les annulations, réouvertures et remises laissent une trace dans le journal de sécurité
        if (method === 'DELETE' || path[0] === 'discounts' || (path[0] === 'weeks' && body.closed === false)) {
          logSecurity(path[0] === 'discounts' ? 'admin_accounting_discount' : 'admin_accounting_undo', { ip: clientIp, path: pathname.slice(0, 200), severity: 'info' });
        }
        return sendJson(res, 200, accountingView(db));
      }

      const bookingMatch = pathname.match(/^\/api\/admin\/bookings\/([^/]+)$/);
      const carMatch = pathname.match(/^\/api\/admin\/cars\/([^/]+)$/);

      if (method === 'PATCH' && bookingMatch) {
        const id = decodeId(bookingMatch);
        const body = await readJsonBody(req);
        if (!BOOKING_STATUSES.includes(body.status)) {
          return sendJson(res, 400, { error: 'Statut invalide.' });
        }
        const db = loadDb();
        const idx = db.bookings.findIndex((b) => b.id === id);
        if (idx === -1) return sendJson(res, 404, { error: 'Dossier introuvable.' });
        // Prévenir l'admin avant de promettre un véhicule déjà pris ou un départ passé ; il peut confirmer quand même (force)
        const promised = ['confirmée', 'clés_remises'];
        const current = db.bookings[idx];
        if (body.status === 'annulée' && ['clés_remises', 'terminée'].includes(current.status)) {
          return sendJson(res, 400, { error: 'La location a commencé : elle ne peut plus être annulée et le prix entier reste dû. Si le véhicule est rendu, choisissez « Restituée ».' });
        }
        if (promised.includes(body.status) && !promised.includes(current.status) && body.force !== true) {
          const passed = pickupPassed(current)
            ? `Le départ était prévu le ${frenchWall(`${current.pickupDate}T${current.pickupTime}`)}, c’est déjà passé. Pour garder la même durée et le même prix, annulez ce message et utilisez « Décaler le départ » dans le dossier. `
            : '';
          const overlaps = overlappingBookings(db.bookings, { ...current, status: body.status });
          if (overlaps.length) {
            const list = overlaps.map((o) => `${o.id} (${o.client}, du ${frenchWall(o.from)} au ${frenchWall(o.to)})`).join(', ');
            return sendJson(res, 409, { error: `${passed}Ce véhicule est déjà pris sur ces dates : ${list}.`, overlaps });
          }
          const [block] = overlappingBlocks(db.blocks, current);
          if (block) {
            return sendJson(res, 409, { error: `${passed}Ce véhicule est bloqué du ${frenchWall(block.from)} au ${frenchWall(block.to)}${block.reason ? ` (${block.reason})` : ''}.` });
          }
          if (passed) return sendJson(res, 409, { error: passed.trim() });
        }
        setBookingStatus(current, body.status);
        await saveDb(db);
        return sendJson(res, 200, { booking: adminBooking(db.bookings[idx], db) });
      }

      const moveMatch = pathname.match(/^\/api\/admin\/bookings\/([^/]+)\/departure$/);
      if (method === 'PUT' && moveMatch) {
        const id = decodeId(moveMatch);
        const body = await readJsonBody(req);
        const db = loadDb();
        const booking = db.bookings.find((b) => b.id === id);
        if (!booking) return sendJson(res, 404, { error: 'Dossier introuvable.' });
        const { status, error, taken } = moveBooking(db, booking, body);
        if (taken) return sendJson(res, 409, { error: `Départ impossible à cette date : ce véhicule est pris ou bloqué du ${frenchWall(taken.from)} au ${frenchWall(taken.to)}.` });
        if (error) return sendJson(res, status, { error });
        await saveDb(db);
        logSecurity('admin_move_booking', { ip: clientIp, id, severity: 'info' });
        return sendJson(res, 200, { booking: adminBooking(booking, db) });
      }

      const extendMatch = pathname.match(/^\/api\/admin\/bookings\/([^/]+)\/return$/);
      if (method === 'PUT' && extendMatch) {
        const id = decodeId(extendMatch);
        const body = await readJsonBody(req);
        const db = loadDb();
        const booking = db.bookings.find((b) => b.id === id);
        if (!booking) return sendJson(res, 404, { error: 'Dossier introuvable.' });
        const { status, error, taken } = extendBooking(db, booking, body);
        if (taken) return sendJson(res, 409, { error: `Prolongation impossible : ce véhicule est pris ou bloqué du ${frenchWall(taken.from)} au ${frenchWall(taken.to)}.` });
        if (error) return sendJson(res, status, { error });
        await saveDb(db);
        logSecurity('admin_extend_booking', { ip: clientIp, id, severity: 'info' });
        return sendJson(res, 200, { booking: adminBooking(booking, db) });
      }

      // Demande d'effacement : toutes les données de ce client, montants gardés
      const eraseMatch = pathname.match(/^\/api\/admin\/bookings\/([^/]+)\/erase-client$/);
      if (method === 'POST' && eraseMatch) {
        const db = loadDb();
        const { erased, error, status } = eraseClient(db, decodeId(eraseMatch));
        if (error) return sendJson(res, status, { error });
        await saveDb(db);
        externalSheet.push();
        logSecurity('admin_erase_client', { ip: clientIp, account: session.email, severity: 'info' });
        return sendJson(res, 200, { erased });
      }

      if (method === 'DELETE' && bookingMatch) {
        const id = decodeId(bookingMatch);
        const db = loadDb();
        if (hasLedgerEntry(db.accounting, id)) {
          return sendJson(res, 409, { error: 'Ce dossier a un paiement, une caution ou une écriture en comptabilité : passez-le à « Annulée » au lieu de le supprimer.' });
        }
        db.bookings = db.bookings.filter((b) => b.id !== id);
        await saveDb(db);
        logSecurity('admin_delete_booking', { ip: clientIp, id, severity: 'info' });
        return sendJson(res, 200, { success: true });
      }

      // Planning : véhicules bloqués quelques jours
      if (method === 'GET' && pathname === '/api/admin/blocks') {
        return sendJson(res, 200, { blocks: dbCache.blocks });
      }

      if (method === 'POST' && pathname === '/api/admin/blocks') {
        const body = await readJsonBody(req);
        const db = loadDb();
        const car = [...db.cars, ...publishedCars(db.externalListings)].find((c) => c.id === body.carId);
        if (!car) return sendJson(res, 404, { error: 'Véhicule introuvable.' });
        const { period, error } = buildBlock(body);
        if (error) return sendJson(res, 400, { error });
        db.blocks = recentBlocks(db.blocks);
        if (tooManyBlocks(db.blocks)) return sendJson(res, 409, { error: 'Trop de blocages enregistrés. Retirez-en avant d’en ajouter.' });
        const block = { id: crypto.randomUUID(), carId: car.id, carName: car.name, ...period, reason: cleanStr(body.reason, 80) };
        // Prévenir l'admin si des clients ont déjà réservé ces jours-là ; il peut bloquer quand même (force)
        const affected = bookingsDuring(db.bookings, block);
        if (affected.length && body.force !== true) {
          const list = affected.map((b) => `${b.id} (${b.driver.firstName} ${b.driver.lastName})`).join(', ');
          return sendJson(res, 409, { error: `Des dossiers sont prévus à ces dates : ${list}. Le blocage ne les annule pas.`, canForce: true });
        }
        db.blocks.push(block);
        await saveDb(db);
        return sendJson(res, 201, { blocks: db.blocks });
      }

      const blockMatch = pathname.match(/^\/api\/admin\/blocks\/([^/]+)$/);
      if (method === 'DELETE' && blockMatch) {
        const id = decodeId(blockMatch);
        const db = loadDb();
        db.blocks = db.blocks.filter((b) => b.id !== id);
        await saveDb(db);
        return sendJson(res, 200, { blocks: db.blocks });
      }

      // Modération des avis clients
      if (method === 'GET' && pathname === '/api/admin/reviews') {
        return sendJson(res, 200, { reviews: dbCache.reviews });
      }

      const adminReviewMatch = pathname.match(/^\/api\/admin\/reviews\/([^/]+)$/);
      if (adminReviewMatch && (method === 'PATCH' || method === 'DELETE')) {
        const id = decodeId(adminReviewMatch);
        const body = method === 'PATCH' ? await readJsonBody(req) : null;
        if (body && typeof body.hidden !== 'boolean') return sendJson(res, 400, { error: 'Valeur invalide.' });
        const db = loadDb();
        const review = db.reviews.find((r) => r.id === id);
        if (!review) return sendJson(res, 404, { error: 'Avis introuvable.' });
        if (body) review.hidden = body.hidden;
        else db.reviews = db.reviews.filter((r) => r.id !== id);
        await saveDb(db);
        if (!body) logSecurity('admin_delete_review', { ip: clientIp, id, severity: 'info' });
        return sendJson(res, 200, { adminReviews: db.reviews, ...publicReviews(db.reviews) });
      }

      // Véhicules de particuliers : validation, modification, retrait
      if (method === 'GET' && pathname === '/api/admin/listings') {
        return sendJson(res, 200, { listings: dbCache.externalListings, sheet: externalSheet.status() });
      }

      if (method === 'POST' && pathname === '/api/admin/listings/refuse-pending') {
        const db = loadDb();
        const pending = db.externalListings.filter((l) => l.status === 'en_attente');
        for (const l of pending) l.status = 'refusée';
        await saveDb(db);
        logSecurity('admin_refuse_pending_listings', { ip: clientIp, count: pending.length, severity: 'info' });
        return sendJson(res, 200, { listings: db.externalListings, externalCars: publishedCars(db.externalListings) });
      }

      const listingMatch = pathname.match(/^\/api\/admin\/listings\/([^/]+)$/);
      if (listingMatch && ['PATCH', 'PUT', 'DELETE'].includes(method)) {
        const id = decodeId(listingMatch);
        const body = method === 'DELETE' ? null : await readJsonBody(req, 16 * 1024);
        const db = loadDb();
        const listing = db.externalListings.find((l) => l.id === id);
        if (!listing) return sendJson(res, 404, { error: 'Demande introuvable.' });

        if (method === 'PATCH') {
          if (body.status !== undefined) {
            if (!LISTING_STATUSES.includes(body.status)) return sendJson(res, 400, { error: 'Statut invalide.' });
            listing.status = body.status;
            if (body.status === 'validée' && !listing.validatedAt) listing.validatedAt = new Date().toISOString();
          }
          if (body.available !== undefined) {
            if (typeof body.available !== 'boolean') return sendJson(res, 400, { error: 'Valeur invalide.' });
            listing.car.available = body.available;
          }
        } else if (method === 'PUT') {
          // La catégorie et la collection déjà enregistrées restent acceptées même si la feuille ne les utilise plus
          const categories = [...db.categories, listing.car.category];
          const collections = [...db.collections, listing.car.collection];
          const { data, error } = validateListing(body, { carId: listing.car.id, categories, collections, discord: listing.owner.discord });
          if (error) return sendJson(res, 400, { error });
          data.car.available = listing.car.available;
          Object.assign(listing, data);
        } else {
          const active = db.bookings.some(
            (b) => b.car.id === listing.car.id && ['en_attente', 'confirmée', 'clés_remises'].includes(b.status)
          );
          if (active) return sendJson(res, 409, { error: 'Une réservation est en cours sur ce véhicule : terminez-la ou annulez-la d’abord.' });
          db.externalListings = db.externalListings.filter((l) => l.id !== id);
          logSecurity('admin_delete_listing', { ip: clientIp, id, severity: 'info' });
        }
        await saveDb(db);
        externalSheet.push(); // en arrière-plan : la réponse n'attend pas Google
        return sendJson(res, 200, { listings: db.externalListings, externalCars: publishedCars(db.externalListings) });
      }

      // Immobilier : chaque écriture renvoie la liste admin et la liste publique
      if (method === 'GET' && pathname === '/api/admin/properties') {
        return sendJson(res, 200, { properties: dbCache.properties });
      }
      if (method === 'POST' && pathname === '/api/admin/properties') {
        const { data, error } = validateProperty(await readJsonBody(req, 32 * 1024));
        if (error) return sendJson(res, 400, { error });
        const db = loadDb();
        if (db.properties.length >= MAX_PROPERTIES) return sendJson(res, 409, { error: `${MAX_PROPERTIES} biens au maximum : supprimez-en avant d’en ajouter.` });
        const now = new Date().toISOString();
        db.properties.unshift({ id: newPropertyId(db.properties), ...data, createdAt: now, updatedAt: now });
        await saveDb(db);
        return sendJson(res, 201, { properties: db.properties, published: publishedProperties(db.properties) });
      }
      const propertyMatch = pathname.match(/^\/api\/admin\/properties\/([^/]+)$/);
      if (propertyMatch && ['PUT', 'DELETE'].includes(method)) {
        const id = decodeId(propertyMatch);
        const body = method === 'DELETE' ? null : await readJsonBody(req, 32 * 1024);
        const db = loadDb();
        const property = db.properties.find((p) => p.id === id);
        if (!property) return sendJson(res, 404, { error: 'Bien introuvable.' });
        if (method === 'PUT') {
          const { data, error } = validateProperty(body);
          if (error) return sendJson(res, 400, { error });
          Object.assign(property, data, { updatedAt: new Date().toISOString() });
        } else {
          db.properties = db.properties.filter((p) => p.id !== id);
          logSecurity('admin_delete_property', { ip: clientIp, id, severity: 'info' });
        }
        await saveDb(db);
        return sendJson(res, 200, { properties: db.properties, published: publishedProperties(db.properties) });
      }

      // Fleet management
      if (method === 'POST' && pathname === '/api/admin/cars/reset') {
        const db = loadDb();
        db.cars = DEFAULT_CARS;
        await saveDb(db);
        logSecurity('admin_reset_fleet', { ip: clientIp, severity: 'info' });
        return sendJson(res, 200, { cars: photoCars(db) });
      }

      if (method === 'POST' && pathname === '/api/admin/cars') {
        const body = await readJsonBody(req);
        const db = loadDb();
        let id = cleanStr(body.id, 60);
        if (!CAR_ID_RE.test(id)) id = `car-${Date.now()}`;
        if (db.cars.some((c) => c.id === id)) id = `${id}-${crypto.randomBytes(3).toString('hex')}`;
        const { car, error } = validateCar({ ...body, depositAmount: DEPOSIT_AMOUNT }, id);
        if (error) return sendJson(res, 400, { error });
        db.cars.unshift(car);
        if (car.collection && !db.collections.includes(car.collection)) db.collections.push(car.collection);
        await saveDb(db);
        return sendJson(res, 201, { cars: photoCars(db), collections: db.collections });
      }

      if (method === 'PUT' && carMatch) {
        const id = decodeId(carMatch);
        const body = await readJsonBody(req);
        const db = loadDb();
        if (!db.cars.some((c) => c.id === id)) return sendJson(res, 404, { error: 'Véhicule introuvable.' });
        const { car, error } = validateCar({ ...body, depositAmount: DEPOSIT_AMOUNT }, id);
        if (error) return sendJson(res, 400, { error });
        db.cars = db.cars.map((c) => (c.id === id ? car : c));
        delete db.carPhotos[id]; // la photo du formulaire remplace celle choisie à part
        if (car.collection && !db.collections.includes(car.collection)) db.collections.push(car.collection);
        await saveDb(db);
        return sendJson(res, 200, { cars: photoCars(db), collections: db.collections });
      }

      if (method === 'DELETE' && carMatch) {
        const id = decodeId(carMatch);
        const db = loadDb();
        db.cars = db.cars.filter((c) => c.id !== id);
        await saveDb(db);
        return sendJson(res, 200, { cars: photoCars(db) });
      }

      // Categories & Collections management
      if (method === 'PUT' && (pathname === '/api/admin/categories' || pathname === '/api/admin/collections')) {
        const field = pathname.endsWith('categories') ? 'categories' : 'collections';
        const body = await readJsonBody(req);
        const db = loadDb();
        if (body[field] !== undefined) {
          const names = validateNameList(body[field]);
          if (!names) return sendJson(res, 400, { error: 'Liste invalide (50 éléments maximum).' });
          db[field] = names;
        }
        if (body.cars !== undefined) {
          if (sheetSync.enabled) return sendJson(res, 409, { error: SHEET_LOCKED_MSG });
          const { cars, error } = validateCarList(body.cars, new Set(db.cars.map((c) => c.id)));
          if (error) return sendJson(res, 400, { error });
          db.cars = cars;
        }
        await saveDb(db);
        return sendJson(res, 200, { [field]: db[field], cars: photoCars(db) });
      }
    }

    return sendJson(res, 404, { error: 'Route introuvable.' });
  } catch (err) {
    if (err.message === 'PAYLOAD_TOO_LARGE') {
      logSecurity('payload_too_large', { ip: clientIp, path: pathname.slice(0, 200) });
      return sendJson(res, 413, { error: 'Requête trop volumineuse.' });
    }
    if (err.message === 'UNSUPPORTED_TYPE') {
      return sendJson(res, 415, { error: 'Format attendu : application/json.' });
    }
    if (err.message === 'INVALID_JSON') {
      return sendJson(res, 400, { error: 'JSON invalide.' });
    }
    // Le détail de l'erreur reste dans les logs du serveur, jamais dans la réponse
    console.error('Server error:', IS_PROD ? err.message : err);
    return sendJson(res, 500, { error: 'Erreur interne du serveur.' });
  }
});

startReminders({ discord, getDb: loadDb, saveDb });

// Délais réseau stricts (protège contre les connexions lentes volontaires)
server.headersTimeout = 15_000;
server.requestTimeout = 30_000;
server.keepAliveTimeout = 5_000;
server.maxHeadersCount = 100;

server.listen(PORT, HOST, () => {
  console.log(`🔒 B & W Secure API Server running on http://${HOST}:${PORT} (stockage : ${store.kind})`);
  sheetSync.start();
  externalSheet.start();
  checkOldData();
  setInterval(checkOldData, HOURLY_MS);
  checkLatePayments();
  setInterval(checkLatePayments, HOURLY_MS);
  sendWeekReports();
  setInterval(sendWeekReports, HOURLY_MS);
});

async function shutdown() {
  server.close();
  await writeQueue;
  await store.close();
  process.exit(0);
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
