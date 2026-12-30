// Briques de sécurité du serveur B & W : variables d'environnement, en-têtes HTTP,
// journal des activités suspectes, limites de requêtes, CSRF, hachage des mots de passe
// et validation stricte des données envoyées par les formulaires.
import { MAX_CARS_PER_REQUEST, parisNow, pickupPassed } from './availability.mjs';
import crypto from 'crypto';
import { promisify } from 'util';

const scryptAsync = promisify(crypto.scrypt);

// ---------------------------------------------------------------------------
// Variables d'environnement
// ---------------------------------------------------------------------------
export const IS_PROD = process.env.NODE_ENV === 'production' || Boolean(process.env.RENDER);
export const MIN_PASSWORD_LENGTH = 12;
export const EMAIL_RE = /^[^\s@<>"']+@[^\s@<>"']+$/;

// Vérifie la configuration au démarrage. En production, une erreur bloque le lancement
// (mieux vaut un déploiement qui échoue qu'un site en ligne mal configuré).
export function validateEnv() {
  const errors = [];
  const warnings = [];
  const env = process.env;

  if (env.PORT && !/^\d{2,5}$/.test(env.PORT)) errors.push('PORT doit être un nombre.');

  if (IS_PROD) {
    if (!env.DATABASE_URL) {
      errors.push('DATABASE_URL est obligatoire en production (sinon les données sont effacées à chaque redémarrage).');
    } else if (!/^postgres(ql)?:\/\//.test(env.DATABASE_URL)) {
      errors.push('DATABASE_URL doit commencer par postgresql://');
    } else if (!/sslmode=(require|verify-full|verify-ca)/.test(env.DATABASE_URL)) {
      warnings.push('DATABASE_URL sans sslmode=require : la connexion à la base sera quand même chiffrée (SSL forcé).');
    }
    if (env.NODE_ENV !== 'production') warnings.push('NODE_ENV devrait valoir "production".');
    if (env.ADMIN_RESET === '1') {
      warnings.push('ADMIN_RESET=1 est encore défini : le compte admin est réinitialisé à chaque redémarrage. Supprime cette variable.');
    }
  }

  if (env.ADMIN_EMAIL && !EMAIL_RE.test(env.ADMIN_EMAIL.trim())) errors.push('ADMIN_EMAIL n’est pas une adresse valide.');
  if (env.ADMIN_PASSWORD) {
    const p = env.ADMIN_PASSWORD;
    if (p.length < MIN_PASSWORD_LENGTH) errors.push(`ADMIN_PASSWORD doit faire au moins ${MIN_PASSWORD_LENGTH} caractères.`);
    if (/^admin/i.test(p) || p === 'admin2026') errors.push('ADMIN_PASSWORD est un mot de passe par défaut : choisis-en un vrai.');
  }
  if (env.ALLOWED_ORIGINS) {
    for (const o of env.ALLOWED_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean)) {
      if (!/^https?:\/\/[^/\s]+$/.test(o)) errors.push(`ALLOWED_ORIGINS : "${o}" n’est pas une origine valide (ex. https://mon-site.fr).`);
    }
  }

  for (const w of warnings) console.warn(`⚠️  ${w}`);
  if (errors.length) {
    const msg = `Configuration invalide :\n - ${errors.join('\n - ')}`;
    if (IS_PROD) throw new Error(msg);
    console.warn(`⚠️  ${msg}`);
  }
}

// ---------------------------------------------------------------------------
// En-têtes de sécurité (appliqués à toutes les réponses)
// ---------------------------------------------------------------------------
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  // React pose des attributs style="" : 'unsafe-inline' est nécessaire pour les styles uniquement
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  // Les photos des véhicules sont des liens externes choisis par l'admin (https uniquement)
  "img-src 'self' data: https:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(IS_PROD ? ['upgrade-insecure-requests'] : []),
].join('; ');

export function securityHeaders() {
  const h = {
    'Content-Security-Policy': CSP,
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'X-DNS-Prefetch-Control': 'off',
  };
  if (IS_PROD) h['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains';
  return h;
}

// ---------------------------------------------------------------------------
// Journal des activités suspectes
// Chaque événement part dans les logs (visibles sur Render → Logs) au format JSON
// et les 500 derniers restent consultables par l'admin : GET /api/admin/security-events
// ---------------------------------------------------------------------------
const MAX_EVENTS = 500;
const events = [];
const ipScores = new Map(); // ip -> { score, resetAt, alerted }

const SEVERITY_SCORE = { info: 0, warn: 1, high: 3 };

export function logSecurity(event, { ip = 'unknown', severity = 'warn', ...details } = {}) {
  const entry = { at: new Date().toISOString(), event, severity, ip, ...details };
  events.push(entry);
  if (events.length > MAX_EVENTS) events.shift();
  const line = `[SECURITY] ${JSON.stringify(entry)}`;
  if (severity === 'high') console.error(line);
  else console.warn(line);

  // Une même IP qui accumule des signaux suspects déclenche une alerte unique
  const now = Date.now();
  let s = ipScores.get(ip);
  if (!s || now > s.resetAt) {
    s = { score: 0, resetAt: now + 60 * 60 * 1000, alerted: false };
    ipScores.set(ip, s);
  }
  s.score += SEVERITY_SCORE[severity] ?? 1;
  if (s.score >= 15 && !s.alerted) {
    s.alerted = true;
    const alert = { at: new Date().toISOString(), event: 'suspicious_ip_alert', severity: 'high', ip, score: s.score };
    events.push(alert);
    console.error(`[SECURITY] ${JSON.stringify(alert)}`);
  }
}

export function getSecurityEvents() {
  return [...events].reverse();
}

// Chemins typiques des robots qui cherchent des failles (fichiers .env, .git, WordPress…)
const PROBE_RE =
  /(^|\/)\.(env|git|svn|hg|aws|ssh|DS_Store|htaccess|htpasswd)|wp-(admin|login|content|includes)|xmlrpc\.php|phpmyadmin|\.php$|\/cgi-bin\/|\/vendor\/|\/server\/data|admin\.json|db\.json|\.sql$|\.bak$|\.zip$|\/etc\/passwd|\.\.(\/|%2f)/i;

export function isProbePath(pathname) {
  return PROBE_RE.test(pathname);
}

// ---------------------------------------------------------------------------
// Limiteur de requêtes (fenêtre fixe, en mémoire, nettoyé automatiquement)
// ---------------------------------------------------------------------------
export class RateLimiter {
  constructor(max, windowMs) {
    this.max = max;
    this.windowMs = windowMs;
    this.hits = new Map();
    setInterval(() => this.sweep(), 5 * 60 * 1000).unref();
  }
  // Compte une requête ; renvoie { allowed, retryAfterSec }
  hit(key) {
    const now = Date.now();
    let r = this.hits.get(key);
    if (!r || now > r.resetAt) {
      r = { count: 0, resetAt: now + this.windowMs };
      this.hits.set(key, r);
    }
    r.count += 1;
    return { allowed: r.count <= this.max, count: r.count, retryAfterSec: Math.ceil((r.resetAt - now) / 1000) };
  }
  // Vérifie sans compter
  peek(key) {
    const now = Date.now();
    const r = this.hits.get(key);
    if (!r || now > r.resetAt) return { allowed: true, retryAfterSec: 0 };
    return { allowed: r.count < this.max, retryAfterSec: Math.ceil((r.resetAt - now) / 1000) };
  }
  reset(key) {
    this.hits.delete(key);
  }
  sweep() {
    const now = Date.now();
    for (const [k, r] of this.hits) if (now > r.resetAt) this.hits.delete(k);
  }
}

// ---------------------------------------------------------------------------
// Mots de passe : scrypt (N=2^15, r=8, p=1), sel aléatoire de 16 octets,
// comparaison en temps constant. Les anciens hachages (N=2^14) restent acceptés
// et sont mis à niveau automatiquement à la connexion suivante.
// ---------------------------------------------------------------------------
export const KDF_CURRENT = { name: 'scrypt', N: 32768, r: 8, p: 1, keylen: 64 };
const KDF_LEGACY = { name: 'scrypt', N: 16384, r: 8, p: 1, keylen: 64 };

export async function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const k = KDF_CURRENT;
  const key = await scryptAsync(password, salt, k.keylen, { N: k.N, r: k.r, p: k.p, maxmem: 128 * k.N * k.r * 2 });
  return { salt, hash: key.toString('hex'), kdf: { ...k } };
}

export async function verifyPassword(password, admin) {
  const k = admin.kdf || KDF_LEGACY;
  const key = await scryptAsync(String(password), admin.salt, k.keylen, {
    N: k.N,
    r: k.r,
    p: k.p,
    maxmem: 128 * k.N * k.r * 2,
  });
  const expected = Buffer.from(admin.passwordHash, 'hex');
  if (key.length !== expected.length) return false;
  return crypto.timingSafeEqual(key, expected);
}

export function needsRehash(admin) {
  return !admin.kdf || admin.kdf.N < KDF_CURRENT.N;
}

export function checkPasswordStrength(pw) {
  if (typeof pw !== 'string' || pw.length < MIN_PASSWORD_LENGTH) {
    return `Le mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères.`;
  }
  if (pw.length > 200) return 'Mot de passe trop long (200 caractères max).';
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((re) => re.test(pw)).length;
  if (classes < 3) return 'Le mot de passe doit mélanger au moins 3 types : minuscules, majuscules, chiffres, symboles.';
  return null;
}

// ---------------------------------------------------------------------------
// Utilitaires
// ---------------------------------------------------------------------------
export function safeEqual(a, b) {
  const ab = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

export function hmac(secret, data) {
  return crypto.createHmac('sha256', secret).update(data).digest('base64url');
}

// ---------------------------------------------------------------------------
// Validation stricte des données (liste blanche de champs, types et longueurs)
// ---------------------------------------------------------------------------
// Supprime les caractères de contrôle et coupe à la longueur max
export function cleanStr(value, max = 120) {
  // eslint-disable-next-line no-control-regex
  return String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
}

// Bien au-dessus de tout prix réel : évite seulement qu'un montant absurde fausse la comptabilité
export const MAX_AMOUNT = 100_000_000;

function num(value, min, max, { integer = false } = {}) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < min || n > max) return null;
  return integer ? Math.round(n) : n;
}

// Nombre facultatif : null s'il n'est pas renseigné (Number('') vaudrait 0)
const optionalCount = (value, min, max) => (value == null || String(value).trim() === '' ? null : num(value, min, max, { integer: true }));

// Seuls les liens https:// sont acceptés pour les images (bloque javascript:, data:, http:)
export function safeHttpsUrl(value, max = 1000) {
  const s = cleanStr(value, max + 1);
  if (!s || s.length > max) return null;
  try {
    const u = new URL(s);
    if (u.protocol !== 'https:' || u.username || u.password) return null;
    return u.toString();
  } catch {
    return null;
  }
}

// Caution unique, imposée à tout véhicule ajouté depuis le site ou l'admin (même montant que src/data/deposit.ts)
export const DEPOSIT_AMOUNT = 16150;

const FUEL_TYPES = ['Thermique', 'Électrique'];
export const CAR_ID_RE = /^[a-z0-9][a-z0-9-]{0,79}$/i;

// Collection attribuée selon la catégorie quand la colonne « Collection » est vide
const COLLECTION_BY_CATEGORY = {
  compacte: 'Citadines',
  moto: 'Motos',
  sportive: 'Sport & Drift',
  coupe: 'Sport & Drift',
  drift: 'Sport & Drift',
  muscle: 'Sport & Drift',
  rallye: 'Sport & Drift',
  'grosse cylindree': 'Sport & Drift',
  'super sportive': 'Prestige & Diamond',
  collection: 'Prestige & Diamond',
  'sportive classique': 'Classiques & Lowriders',
  lowrider: 'Classiques & Lowriders',
  berline: 'Exécutive & VIP',
  suv: 'Off-Road & SUV',
  'tout-terrain / 4x4': 'Off-Road & SUV',
  'bus / transport': 'Transport & Utilitaires',
  'camion / poids lourd': 'Transport & Utilitaires',
  utilitaire: 'Transport & Utilitaires',
  remorque: 'Transport & Utilitaires',
  van: 'Transport & Utilitaires',
};

export function defaultCollection({ name, category, fuelType }) {
  if (/f&f|fast\s*(&|and|et)\s*furious/i.test(name)) return 'Fast & Furious';
  if (fuelType === 'Électrique') return 'Électrique Futur';
  const key = category.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  return Object.hasOwn(COLLECTION_BY_CATEGORY, key) ? COLLECTION_BY_CATEGORY[key] : 'Autres véhicules';
}

// Photo d'un véhicule : lien https:// ou photo envoyée sur le site (server/photos.mjs)
export const PHOTO_PATH_RE = /^\/photos\/([a-f0-9]{32})$/;
// Pictogramme de voiture grise (public/), affiché pour tout véhicule sans photo
export const DEFAULT_PHOTO = '/vehicule-sans-photo.svg';
// Photo de la flotte livrée avec le site (public/vehicules/)
const SITE_PHOTO_RE = /^\/vehicules\/[a-z0-9-]+\.jpg$/;
export function photoUrl(value) {
  if (value === DEFAULT_PHOTO) return value;
  if (typeof value === 'string' && SITE_PHOTO_RE.test(value)) return value;
  return typeof value === 'string' && PHOTO_PATH_RE.test(value) ? value : safeHttpsUrl(value);
}

// Renvoie { car } ou { error }
export function validateCar(input, id) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { error: 'Véhicule invalide.' };
  const name = cleanStr(input.name, 80);
  if (!name) return { error: 'Le nom du véhicule est requis.' };
  const pricePerDay = num(input.pricePerDay, 0, MAX_AMOUNT);
  if (pricePerDay === null) return { error: 'Prix par jour invalide.' };
  const image = photoUrl(input.image);
  if (!image) return { error: 'La photo doit être un lien https:// valide.' };
  const fuelType = FUEL_TYPES.includes(input.fuelType) ? input.fuelType : null;
  if (!fuelType) return { error: 'Carburant invalide (Thermique ou Électrique).' };

  const t = input.tuning && typeof input.tuning === 'object' ? input.tuning : {};
  const level = (v) => num(v, 1, 5, { integer: true }) ?? 1;
  const gallery = (Array.isArray(input.gallery) ? input.gallery : [])
    .slice(0, 10)
    .map((u) => photoUrl(u))
    .filter(Boolean);
  const features = (Array.isArray(input.features) ? input.features : [])
    .slice(0, 20)
    .map((f) => cleanStr(f, 120))
    .filter(Boolean);

  const car = {
    id,
    name,
    brand: cleanStr(input.brand, 40),
    model: cleanStr(input.model, 120),
    category: cleanStr(input.category, 60),
    pricePerDay,
    tuning: {
      engineLevel: level(t.engineLevel),
      transmissionLevel: level(t.transmissionLevel),
      brakesLevel: level(t.brakesLevel),
      suspensionLevel: level(t.suspensionLevel),
      turbo: Boolean(t.turbo),
    },
    seats: optionalCount(input.seats, 1, 20),
    doors: optionalCount(input.doors, 0, 10),
    luggage: optionalCount(input.luggage, 0, 20),
    fuelType,
    image,
    gallery: gallery.length ? gallery : [image],
    features,
    rating: num(input.rating, 0, 5) ?? 5,
    reviewsCount: num(input.reviewsCount, 0, 1_000_000, { integer: true }) ?? 0,
    depositAmount: num(input.depositAmount, 0, 10_000_000) ?? 0,
    includedKm: cleanStr(input.includedKm, 120),
    available: input.available === undefined ? true : Boolean(input.available),
    highlightText: cleanStr(input.highlightText, 500),
  };
  if (!car.category) return { error: 'La catégorie est requise.' };

  // Collection obligatoire : si elle manque, elle est déduite du véhicule
  car.collection = cleanStr(input.collection, 60) || defaultCollection(car);
  const originalPrice = input.originalPrice == null || input.originalPrice === '' ? null : num(input.originalPrice, 0, MAX_AMOUNT);
  if (originalPrice) car.originalPrice = originalPrice;
  const pricePerWeek = num(input.pricePerWeek, 0, MAX_AMOUNT);
  if (pricePerWeek) car.pricePerWeek = pricePerWeek;
  const pricePerMonth = num(input.pricePerMonth, 0, MAX_AMOUNT);
  if (pricePerMonth) car.pricePerMonth = pricePerMonth;
  for (const k of ['tag', 'transmission', 'autonomyOrConsumption', 'power']) {
    const v = cleanStr(input[k], 60);
    if (v) car[k] = v;
  }
  return { car };
}

// Valide une liste complète de véhicules (routes catégories / collections)
export function validateCarList(list, existingIds) {
  if (!Array.isArray(list) || list.length > 500) return { error: 'Liste de véhicules invalide.' };
  const cars = [];
  const seen = new Set();
  for (const item of list) {
    const id = cleanStr(item && item.id, 80);
    if (!CAR_ID_RE.test(id) || seen.has(id) || !existingIds.has(id)) return { error: 'Liste de véhicules invalide (identifiant).' };
    seen.add(id);
    const r = validateCar(item, id);
    if (r.error) return { error: `${id} : ${r.error}` };
    cars.push(r.car);
  }
  return { cars };
}

export function validateNameList(list, max = 50) {
  if (!Array.isArray(list) || list.length > max) return null;
  return [...new Set(list.map((c) => cleanStr(c, 60)).filter(Boolean))];
}

// --- Réservations ---
// Plus d'agences : le lieu de retrait est fixé au téléphone
export const LOCATION_TBD = 'a-definir';
const DAY_MS = 24 * 60 * 60 * 1000;

function isIsoDate(v) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v && d.getUTCFullYear() >= 1900 && d.getUTCFullYear() <= 2100;
}
function isTime(v) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
}

// Renvoie { data } (champs propres) ou { error }. Pas d'email : le client est connu par son compte Discord.
export function validateBookingRequest(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { error: 'Requête invalide.' };
  const carIds = Array.isArray(body.carIds) ? [...new Set(body.carIds.slice(0, 50).map((id) => cleanStr(id, 80)))] : [];
  if (carIds.length === 0 || !carIds.every((id) => CAR_ID_RE.test(id))) return { error: 'Véhicule introuvable.' };
  if (carIds.length > MAX_CARS_PER_REQUEST) return { error: `${MAX_CARS_PER_REQUEST} véhicules au maximum par demande.` };
  if (body.acceptLiability !== true) return { error: 'Vous devez accepter la responsabilité du véhicule pour réserver.' };
  if (body.acceptDisclosure !== true) return { error: 'Vous devez accepter la clause sur les affaires en justice pour réserver.' };

  const pickupDate = cleanStr(body.pickupDate, 10);
  const returnDate = cleanStr(body.returnDate, 10);
  const pickupTime = cleanStr(body.pickupTime, 5);
  const returnTime = cleanStr(body.returnTime, 5);
  if (!isIsoDate(pickupDate) || !isIsoDate(returnDate) || !isTime(pickupTime) || !isTime(returnTime)) {
    return { error: 'Dates ou heures invalides.' };
  }
  const span = new Date(`${returnDate}T${returnTime}:00Z`) - new Date(`${pickupDate}T${pickupTime}:00Z`);
  if (span < 0) return { error: 'La date de restitution doit être après la date de départ.' };
  if (span > 365 * DAY_MS) return { error: 'Durée de location trop longue (1 an maximum).' };
  const today = parisNow().slice(0, 10);
  if (pickupPassed({ pickupDate, pickupTime })) return { error: 'La date ou l’heure de départ est déjà passée.' };
  if (Date.parse(pickupDate) - Date.parse(today) > 365 * DAY_MS) return { error: 'Réservation possible jusqu’à 1 an à l’avance.' };

  const pickupAgency = LOCATION_TBD;
  const returnAgency = LOCATION_TBD;

  const d = body.driver && typeof body.driver === 'object' ? body.driver : {};
  const driver = {
    civility: d.civility === 'Mme' ? 'Mme' : 'M.',
    firstName: cleanStr(d.firstName, 60),
    lastName: cleanStr(d.lastName, 60),
    email: '',
    phone: cleanStr(d.phone, 30),
    licenseNumber: cleanStr(d.licenseNumber, 40),
    flightOrTrainNumber: cleanStr(d.flightOrTrainNumber, 60),
    specialRequests: cleanStr(d.specialRequests, 500),
  };
  if (!driver.firstName || !driver.lastName) return { error: 'Prénom et nom requis.' };
  if (driver.phone.length < 8 || /[<>]/.test(driver.phone)) return { error: 'Numéro de téléphone invalide.' };
  if (!driver.licenseNumber) return { error: 'Numéro de permis requis.' };

  return { data: { carIds, pickupDate, returnDate, pickupTime, returnTime, pickupAgency, returnAgency, driver } };
}
