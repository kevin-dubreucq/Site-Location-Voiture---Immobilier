import http from 'http';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { DEFAULT_CARS } from './seedData.mjs';
import { createStore } from './storage.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, 'data');
const DIST_DIR = path.join(__dirname, '..', 'dist');
const PORT = process.env.PORT || 3001;
const IS_PROD = process.env.NODE_ENV === 'production' || Boolean(process.env.RENDER);
const HOST = process.env.HOST || (IS_PROD ? '0.0.0.0' : '127.0.0.1');
// Derrière un hébergeur (Render…), l'IP du visiteur arrive dans les en-têtes du proxy
const TRUST_PROXY = process.env.TRUST_PROXY ? process.env.TRUST_PROXY === '1' : IS_PROD;
const COOKIE_SECURE = IS_PROD ? '; Secure' : '';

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
let adminCache = null;
let dbCache = null;
let writeQueue = Promise.resolve();

// Le cache mémoire est mis à jour tout de suite (pas d'écriture perdue entre deux requêtes),
// puis les écritures partent dans l'ordre vers la base.
function persist(key, value) {
  const run = writeQueue.then(() => store.set(key, value));
  writeQueue = run.catch(() => {});
  return run;
}

// --- Password & Crypto Helpers ---
function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derivedKey = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derivedKey };
}

function verifyPassword(password, salt, expectedHash) {
  const derivedKey = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (derivedKey.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derivedKey, expectedBuf);
}

function buildAdminFromEnv() {
  const initialPassword = process.env.ADMIN_PASSWORD || 'admin2026';
  const initialEmail = process.env.ADMIN_EMAIL || 'admin@bw.com';
  const { salt, hash } = hashPassword(initialPassword);
  return {
    email: initialEmail.trim().toLowerCase(),
    salt,
    passwordHash: hash,
    sessionSecret: crypto.randomBytes(32).toString('hex'),
  };
}

async function initAdmin() {
  let admin = await store.get('admin');
  const reset = process.env.ADMIN_RESET === '1';
  if (!admin || reset) {
    if (IS_PROD && !process.env.ADMIN_PASSWORD) {
      throw new Error('ADMIN_PASSWORD doit être défini en production (pas de mot de passe admin par défaut en ligne).');
    }
    admin = buildAdminFromEnv();
    await store.set('admin', admin);
    console.log(reset ? '🔑 Compte admin réinitialisé depuis ADMIN_EMAIL / ADMIN_PASSWORD.' : '🔑 Compte admin créé.');
  }
  adminCache = admin;
}

function loadOrInitAdmin() {
  return structuredClone(adminCache);
}

function saveAdmin(admin) {
  adminCache = admin;
  return persist('admin', admin);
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
          pickupAgency: 'lsia-airport',
          returnAgency: 'lsia-airport',
          pickupDate: '2026-12-04',
          pickupTime: '10:00',
          returnDate: '2026-12-05',
          returnTime: '18:00',
          days: 1,
          options: {
            extraDriver: true,
            childSeat: false,
            gpsPro: true,
            zeroDeductible: true,
            snowChains: false,
            expressCheckin: true,
          },
          driver: {
            civility: 'M.',
            firstName: 'Franklin',
            lastName: 'Clinton',
            email: 'franklin@los-santos.com',
            phone: '555-0149',
            birthDate: '1988-04-12',
            licenseNumber: 'LS-94281039',
            licenseYear: '2010',
            flightOrTrainNumber: 'VOL LSIA 402',
          },
          paymentMethodAtCounter: 'cash_los_santos',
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
  dbCache = db;
}

// Renvoie une copie : la modifier ne touche le cache qu'au moment de saveDb
function loadDb() {
  return structuredClone(dbCache);
}

function saveDb(db) {
  dbCache = db;
  return persist('db', db);
}

// --- Session Cookie Helpers (HMAC-SHA256 + HttpOnly) ---
function createSessionToken(email, secret, ttlMs) {
  const payload = JSON.stringify({
    email,
    exp: Date.now() + ttlMs,
    nonce: crypto.randomBytes(8).toString('hex'),
  });
  const payloadB64 = Buffer.from(payload).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
  return `${payloadB64}.${sig}`;
}

function verifySessionToken(token, secret) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [payloadB64, sig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const cookies = {};
  header.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > -1) {
      const k = part.slice(0, idx).trim();
      const v = decodeURIComponent(part.slice(idx + 1).trim());
      cookies[k] = v;
    }
  });
  return cookies;
}

function getAuthenticatedAdmin(req) {
  const admin = loadOrInitAdmin();
  const cookies = parseCookies(req);
  const token = cookies.bw_admin_session;
  const session = verifySessionToken(token, admin.sessionSecret);
  if (!session) return null;
  return { email: session.email };
}


// --- Booking helpers (server is the source of truth for IDs, prices & status) ---
const BOOKING_STATUSES = ['en_attente', 'confirmée', 'clés_remises', 'terminée', 'annulée'];
const PAYMENT_METHODS = ['cash_los_santos', 'maze_bank', 'facture_entreprise'];
const OPTION_KEYS = ['extraDriver', 'childSeat', 'gpsPro', 'zeroDeductible', 'snowChains', 'expressCheckin'];
const ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateBookingId(existing) {
  let id;
  do {
    const bytes = crypto.randomBytes(6);
    let suffix = '';
    for (const b of bytes) suffix += ID_ALPHABET[b % ID_ALPHABET.length];
    id = `BW-${new Date().getFullYear()}-${suffix}`;
  } while (existing.some((b) => b.id === id));
  return id;
}

function str(value, max = 120) {
  return String(value ?? '').trim().slice(0, max);
}

function isIsoDate(v) {
  return /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(new Date(`${v}T00:00`).getTime());
}

function isTime(v) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
}

function computeDays(pickupDate, pickupTime, returnDate, returnTime) {
  const start = new Date(`${pickupDate}T${pickupTime}`);
  const end = new Date(`${returnDate}T${returnTime}`);
  const diffMs = end.getTime() - start.getTime();
  if (diffMs <= 0) return 1;
  return Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

// Same pricing grid as BookingModal.tsx (keep both in sync)
function computeTotalPrice(car, days, options) {
  return (
    car.pricePerDay * days +
    (options.extraDriver ? 9 * days : 0) +
    (options.childSeat ? 7 * days : 0) +
    (options.zeroDeductible ? 16 * days : 0) +
    (options.snowChains ? 12 : 0)
  );
}

function buildBookingFromRequest(body, db) {
  const car = db.cars.find((c) => c.id === body.carId);
  if (!car) return { error: 'Véhicule introuvable.' };
  if (!car.available) return { error: 'Ce véhicule n’est pas disponible actuellement.' };

  const pickupDate = str(body.pickupDate, 10);
  const returnDate = str(body.returnDate, 10);
  const pickupTime = str(body.pickupTime, 5);
  const returnTime = str(body.returnTime, 5);
  if (!isIsoDate(pickupDate) || !isIsoDate(returnDate) || !isTime(pickupTime) || !isTime(returnTime)) {
    return { error: 'Dates ou heures invalides.' };
  }

  const rawDriver = body.driver || {};
  const driver = {
    civility: rawDriver.civility === 'Mme' ? 'Mme' : 'M.',
    firstName: str(rawDriver.firstName, 60),
    lastName: str(rawDriver.lastName, 60),
    email: str(rawDriver.email, 120).toLowerCase(),
    phone: str(rawDriver.phone, 30),
    birthDate: str(rawDriver.birthDate, 10),
    licenseNumber: str(rawDriver.licenseNumber, 40),
    licenseYear: str(rawDriver.licenseYear, 4),
    flightOrTrainNumber: str(rawDriver.flightOrTrainNumber, 60),
    specialRequests: str(rawDriver.specialRequests, 500),
  };
  if (!driver.firstName || !driver.lastName || !driver.email.includes('@') || driver.phone.length < 8 || !driver.licenseNumber) {
    return { error: 'Informations conducteur incomplètes.' };
  }

  const options = {};
  for (const k of OPTION_KEYS) options[k] = Boolean(body.options && body.options[k]);

  const paymentMethodAtCounter = PAYMENT_METHODS.includes(body.paymentMethodAtCounter)
    ? body.paymentMethodAtCounter
    : 'cash_los_santos';

  const days = computeDays(pickupDate, pickupTime, returnDate, returnTime);

  return {
    booking: {
      id: generateBookingId(db.bookings),
      car,
      pickupAgency: str(body.pickupAgency, 60),
      returnAgency: str(body.returnAgency, 60),
      pickupDate,
      pickupTime,
      returnDate,
      returnTime,
      days,
      options,
      driver,
      paymentMethodAtCounter,
      totalEstimatedPrice: computeTotalPrice(car, days, options),
      amountPaidOnline: 0,
      createdAt: new Date().toISOString(),
      status: 'en_attente',
    },
  };
}

// A client can only see / cancel a booking if they know both its reference and the driver's email
function findClientBooking(db, id, email) {
  const ref = str(id, 40).toLowerCase();
  const mail = str(email, 120).toLowerCase();
  if (!ref || !mail) return -1;
  return db.bookings.findIndex(
    (b) => b.id.toLowerCase() === ref && String(b.driver?.email || '').toLowerCase() === mail
  );
}

function sanitizeCar(input, id) {
  if (!input || typeof input !== 'object') return null;
  const name = str(input.name, 80);
  const pricePerDay = Number(input.pricePerDay);
  if (!name || !Number.isFinite(pricePerDay) || pricePerDay < 0) return null;
  return { ...input, id, name, pricePerDay };
}

// --- Simple In-Memory Rate Limiter for Login ---
const loginAttempts = new Map();
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

function checkRateLimit(ip) {
  const now = Date.now();
  const record = loginAttempts.get(ip);
  if (!record || now > record.resetAt) {
    return { allowed: true };
  }
  if (record.count >= MAX_ATTEMPTS) {
    return { allowed: false, retryAfterSec: Math.ceil((record.resetAt - now) / 1000) };
  }
  return { allowed: true };
}

function recordFailedAttempt(ip) {
  const now = Date.now();
  const record = loginAttempts.get(ip);
  if (!record || now > record.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    record.count += 1;
  }
}

function clearFailedAttempts(ip) {
  loginAttempts.delete(ip);
}

// Generic fixed-window limiter for public routes (anti-spam / anti brute-force)
const publicHits = new Map();
function hitPublicLimit(key, max, windowMs) {
  const now = Date.now();
  const record = publicHits.get(key);
  if (!record || now > record.resetAt) {
    publicHits.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  record.count += 1;
  return record.count <= max;
}

// --- HTTP Helpers ---
function sendJson(res, statusCode, data, extraHeaders = {}) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(JSON.stringify(data));
}

function readJsonBody(req, maxBytes = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let body = '';
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      body += chunk.toString('utf8');
    });
    req.on('end', () => {
      if (!body) return resolve({});
      try {
        resolve(JSON.parse(body));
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
  '.json': 'application/json; charset=utf-8',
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
  let file = path.join(DIST_DIR, path.normalize(rel));
  if (!file.startsWith(DIST_DIR)) return false;
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    file = path.join(DIST_DIR, 'index.html'); // application monopage
  }
  const ext = path.extname(file).toLowerCase();
  const isAsset = file.includes(`${path.sep}assets${path.sep}`);
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': isAsset ? 'public, max-age=31536000, immutable' : 'no-cache',
  });
  if (req.method === 'HEAD') return res.end(), true;
  fs.createReadStream(file).pipe(res);
  return true;
}

function getClientIp(req) {
  if (TRUST_PROXY) {
    const direct = req.headers['true-client-ip'] || req.headers['cf-connecting-ip'];
    if (direct) return String(direct).trim();
    const xff = req.headers['x-forwarded-for'];
    if (xff) return String(xff).split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

await initAdmin();
await initDb();

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;
  const method = req.method;
  const clientIp = getClientIp(req);

  try {
    if (method === 'GET' && pathname === '/api/health') {
      return sendJson(res, 200, { ok: true });
    }

    if ((method === 'GET' || method === 'HEAD') && !pathname.startsWith('/api/')) {
      if (serveStatic(req, res, pathname)) return;
    }

    // --- PUBLIC ROUTES ---
    if (method === 'GET' && pathname === '/api/public/catalog') {
      const db = loadDb();
      return sendJson(res, 200, {
        cars: db.cars,
        categories: db.categories,
        collections: db.collections,
      });
    }

    if (method === 'POST' && pathname === '/api/public/bookings') {
      if (!hitPublicLimit(`create:${clientIp}`, 20, 60 * 60 * 1000)) {
        return sendJson(res, 429, { error: 'Trop de réservations depuis cet appareil. Réessayez plus tard.' });
      }
      const body = await readJsonBody(req);
      const db = loadDb();
      const result = buildBookingFromRequest(body, db);
      if (result.error) return sendJson(res, 400, { error: result.error });
      db.bookings.unshift(result.booking);
      await saveDb(db);
      return sendJson(res, 201, { booking: result.booking });
    }

    // Lookup a single booking: reference + driver email required (never returns all bookings)
    if (method === 'POST' && pathname === '/api/public/bookings/lookup') {
      if (!hitPublicLimit(`lookup:${clientIp}`, 30, 15 * 60 * 1000)) {
        return sendJson(res, 429, { error: 'Trop de recherches. Réessayez dans quelques minutes.' });
      }
      const body = await readJsonBody(req);
      const db = loadDb();
      const idx = findClientBooking(db, body.id, body.email);
      if (idx === -1) return sendJson(res, 404, { error: 'Réservation introuvable pour cette référence et cet email.' });
      return sendJson(res, 200, { booking: db.bookings[idx] });
    }

    if (method === 'POST' && pathname.match(/^\/api\/public\/bookings\/[^/]+\/cancel$/)) {
      if (!hitPublicLimit(`lookup:${clientIp}`, 30, 15 * 60 * 1000)) {
        return sendJson(res, 429, { error: 'Trop de tentatives. Réessayez dans quelques minutes.' });
      }
      const id = decodeURIComponent(pathname.split('/')[4]);
      const body = await readJsonBody(req);
      const db = loadDb();
      const idx = findClientBooking(db, id, body.email);
      if (idx === -1) return sendJson(res, 404, { error: 'Réservation introuvable pour cette référence et cet email.' });
      if (!['en_attente', 'confirmée'].includes(db.bookings[idx].status)) {
        return sendJson(res, 409, { error: 'Cette réservation ne peut plus être annulée en ligne.' });
      }
      db.bookings[idx].status = 'annulée';
      await saveDb(db);
      return sendJson(res, 200, { booking: db.bookings[idx] });
    }

    // --- ADMIN AUTH ROUTES ---
    if (method === 'GET' && pathname === '/api/admin/me') {
      const adminSession = getAuthenticatedAdmin(req);
      return sendJson(res, 200, {
        authenticated: Boolean(adminSession),
        email: adminSession ? adminSession.email : null,
      });
    }

    if (method === 'POST' && pathname === '/api/admin/login') {
      const rate = checkRateLimit(clientIp);
      if (!rate.allowed) {
        return sendJson(res, 429, {
          error: `Trop de tentatives. Réessayez dans ${rate.retryAfterSec} secondes.`,
        });
      }

      const body = await readJsonBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const rememberMe = Boolean(body.rememberMe);

      const admin = loadOrInitAdmin();
      const emailMatch = email === admin.email;
      const passwordMatch = verifyPassword(password, admin.salt, admin.passwordHash);

      if (!emailMatch || !passwordMatch) {
        recordFailedAttempt(clientIp);
        return sendJson(res, 401, { error: 'Identifiant ou mot de passe incorrect.' });
      }

      clearFailedAttempts(clientIp);
      const ttlMs = rememberMe ? 7 * 24 * 60 * 60 * 1000 : 12 * 60 * 60 * 1000;
      const token = createSessionToken(admin.email, admin.sessionSecret, ttlMs);
      const maxAgeAttr = rememberMe ? `; Max-Age=${Math.floor(ttlMs / 1000)}` : '';
      const cookie = `bw_admin_session=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/${maxAgeAttr}${COOKIE_SECURE}`;

      return sendJson(
        res,
        200,
        { authenticated: true, email: admin.email },
        { 'Set-Cookie': cookie }
      );
    }

    if (method === 'POST' && pathname === '/api/admin/logout') {
      return sendJson(
        res,
        200,
        { authenticated: false },
        { 'Set-Cookie': `bw_admin_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${COOKIE_SECURE}` }
      );
    }

    // --- PROTECTED ADMIN ROUTES ---
    if (pathname.startsWith('/api/admin/')) {
      const adminSession = getAuthenticatedAdmin(req);
      if (!adminSession) {
        return sendJson(res, 401, { error: 'Accès non autorisé. Authentification requise.' });
      }

      if (method === 'POST' && pathname === '/api/admin/change-password') {
        const body = await readJsonBody(req);
        const currentPassword = String(body.currentPassword || '');
        const newPassword = String(body.newPassword || '');
        if (newPassword.length < 6) {
          return sendJson(res, 400, { error: 'Le nouveau mot de passe doit contenir au moins 6 caractères.' });
        }
        const admin = loadOrInitAdmin();
        if (!verifyPassword(currentPassword, admin.salt, admin.passwordHash)) {
          return sendJson(res, 403, { error: 'Mot de passe actuel incorrect.' });
        }
        const { salt, hash } = hashPassword(newPassword);
        admin.salt = salt;
        admin.passwordHash = hash;
        admin.sessionSecret = crypto.randomBytes(32).toString('hex');
        await saveAdmin(admin);

        // Issue fresh cookie with new secret
        const token = createSessionToken(admin.email, admin.sessionSecret, 7 * 24 * 60 * 60 * 1000);
        return sendJson(
          res,
          200,
          { success: true },
          {
            'Set-Cookie': `bw_admin_session=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${7 * 24 * 60 * 60}${COOKIE_SECURE}`,
          }
        );
      }

      // Bookings management
      if (method === 'GET' && pathname === '/api/admin/bookings') {
        const db = loadDb();
        return sendJson(res, 200, { bookings: db.bookings });
      }

      if (method === 'PATCH' && pathname.startsWith('/api/admin/bookings/')) {
        const id = decodeURIComponent(pathname.replace('/api/admin/bookings/', ''));
        const body = await readJsonBody(req);
        const db = loadDb();
        const idx = db.bookings.findIndex((b) => b.id === id);
        if (idx === -1) return sendJson(res, 404, { error: 'Dossier introuvable.' });
        if (!BOOKING_STATUSES.includes(body.status)) {
          return sendJson(res, 400, { error: 'Statut invalide.' });
        }
        db.bookings[idx].status = body.status;
        await saveDb(db);
        return sendJson(res, 200, { booking: db.bookings[idx] });
      }

      if (method === 'DELETE' && pathname.startsWith('/api/admin/bookings/')) {
        const id = decodeURIComponent(pathname.replace('/api/admin/bookings/', ''));
        const db = loadDb();
        db.bookings = db.bookings.filter((b) => b.id !== id);
        await saveDb(db);
        return sendJson(res, 200, { success: true });
      }

      // Fleet management
      if (method === 'POST' && pathname === '/api/admin/cars') {
        const body = await readJsonBody(req);
        const db = loadDb();
        let id = str(body.id, 80) || `car-${Date.now()}`;
        if (db.cars.some((c) => c.id === id)) id = `${id}-${crypto.randomBytes(3).toString('hex')}`;
        const newCar = sanitizeCar(body, id);
        if (!newCar) return sendJson(res, 400, { error: 'Véhicule invalide (nom et prix requis).' });
        db.cars.unshift(newCar);
        if (newCar.collection && !db.collections.includes(newCar.collection)) {
          db.collections.push(newCar.collection);
        }
        await saveDb(db);
        return sendJson(res, 201, { cars: db.cars, collections: db.collections });
      }

      if (method === 'POST' && pathname === '/api/admin/cars/reset') {
        const db = loadDb();
        db.cars = DEFAULT_CARS;
        await saveDb(db);
        return sendJson(res, 200, { cars: db.cars });
      }

      if (method === 'PUT' && pathname.startsWith('/api/admin/cars/')) {
        const id = decodeURIComponent(pathname.replace('/api/admin/cars/', ''));
        const updatedCar = sanitizeCar(await readJsonBody(req), id);
        if (!updatedCar) return sendJson(res, 400, { error: 'Véhicule invalide (nom et prix requis).' });
        const db = loadDb();
        if (!db.cars.some((c) => c.id === id)) return sendJson(res, 404, { error: 'Véhicule introuvable.' });
        db.cars = db.cars.map((c) => (c.id === id ? updatedCar : c));
        if (updatedCar.collection && !db.collections.includes(updatedCar.collection)) {
          db.collections.push(updatedCar.collection);
        }
        await saveDb(db);
        return sendJson(res, 200, { cars: db.cars, collections: db.collections });
      }

      if (method === 'DELETE' && pathname.startsWith('/api/admin/cars/')) {
        const id = decodeURIComponent(pathname.replace('/api/admin/cars/', ''));
        const db = loadDb();
        db.cars = db.cars.filter((c) => c.id !== id);
        await saveDb(db);
        return sendJson(res, 200, { cars: db.cars });
      }

      // Categories & Collections management
      if (method === 'PUT' && pathname === '/api/admin/categories') {
        const body = await readJsonBody(req);
        const db = loadDb();
        if (Array.isArray(body.categories)) db.categories = [...new Set(body.categories.map((c) => str(c, 60)).filter(Boolean))];
        if (Array.isArray(body.cars)) db.cars = body.cars;
        await saveDb(db);
        return sendJson(res, 200, { categories: db.categories, cars: db.cars });
      }

      if (method === 'PUT' && pathname === '/api/admin/collections') {
        const body = await readJsonBody(req);
        const db = loadDb();
        if (Array.isArray(body.collections)) db.collections = [...new Set(body.collections.map((c) => str(c, 60)).filter(Boolean))];
        if (Array.isArray(body.cars)) db.cars = body.cars;
        await saveDb(db);
        return sendJson(res, 200, { collections: db.collections, cars: db.cars });
      }
    }

    return sendJson(res, 404, { error: 'Route introuvable.' });
  } catch (err) {
    if (err.message === 'PAYLOAD_TOO_LARGE') {
      return sendJson(res, 413, { error: 'Requête trop volumineuse.' });
    }
    if (err.message === 'INVALID_JSON') {
      return sendJson(res, 400, { error: 'JSON invalide.' });
    }
    console.error('Server error:', err);
    return sendJson(res, 500, { error: 'Erreur interne du serveur.' });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`🔒 B & W Secure API Server running on http://${HOST}:${PORT} (stockage : ${store.kind})`);
});

async function shutdown() {
  server.close();
  await writeQueue;
  await store.close();
  process.exit(0);
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
