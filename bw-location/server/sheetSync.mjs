// Synchronisation du catalogue avec une feuille Google Sheets publiée en CSV.
// La feuille fait foi pour les véhicules (et leurs catégories). Les réservations ne sont jamais touchées.
// Sécurité :
// - seule une adresse https://docs.google.com/spreadsheets/... est acceptée (variable GOOGLE_SHEET_CSV_URL) ;
// - redirections suivies à la main, uniquement vers Google (docs.google.com / *.googleusercontent.com) ;
// - délai max 15 s, 2 Mo max, 500 lignes max ;
// - chaque ligne repasse par validateCar (liste blanche, photos https:// uniquement) ;
// - si la feuille est inaccessible ou ne donne aucun véhicule valide, le dernier catalogue valide est gardé.
import { DEPOSIT_AMOUNT, validateCar, safeHttpsUrl, cleanStr, logSecurity } from './security.mjs';

const MAX_BYTES = 2 * 1024 * 1024;
const MAX_ROWS = 500;
const FETCH_TIMEOUT_MS = 15_000;
// Photo affichée quand la colonne « Photo » est vide (remplaçable par la variable SHEET_DEFAULT_PHOTO)
const FALLBACK_PHOTO = 'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?auto=format&fit=crop&w=1200&q=80';

// --- Adresse de la feuille ---
// Accepte le lien « Publier sur le Web » (pubhtml ou pub?output=csv) et le force en CSV.
export function normalizeSheetUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  let u;
  try {
    u = new URL(s);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' || u.hostname !== 'docs.google.com' || u.username || u.password || u.port) return null;
  if (!/^\/spreadsheets\/d\/(e\/)?[A-Za-z0-9_-]+\/(pub|pubhtml)$/.test(u.pathname)) return null;
  u.pathname = u.pathname.replace(/\/pubhtml$/, '/pub');
  u.searchParams.set('output', 'csv');
  u.hash = '';
  return u.toString();
}

function isGoogleHost(hostname) {
  return hostname === 'docs.google.com' || hostname.endsWith('.googleusercontent.com');
}

async function fetchCsv(url) {
  let current = url;
  for (let hop = 0; hop < 4; hop++) {
    const res = await fetch(current, {
      redirect: 'manual',
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: { Accept: 'text/csv' },
    });
    if (res.status >= 300 && res.status < 400) {
      const next = new URL(res.headers.get('location') || '', current);
      if (next.protocol !== 'https:' || !isGoogleHost(next.hostname)) throw new Error(`redirection refusée vers ${next.hostname}`);
      current = next.toString();
      continue;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const type = String(res.headers.get('content-type') || '');
    if (!type.includes('text/csv')) throw new Error(`réponse inattendue (${type.split(';')[0] || 'sans type'}) : la feuille est-elle bien publiée ?`);
    const declared = Number(res.headers.get('content-length') || 0);
    if (declared > MAX_BYTES) throw new Error('feuille trop volumineuse');
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > MAX_BYTES) throw new Error('feuille trop volumineuse');
    return buf.toString('utf8');
  }
  throw new Error('trop de redirections');
}

// --- Lecture CSV (guillemets, "" échappés, retours à la ligne dans une cellule) ---
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  const s = String(text).replace(/^\uFEFF/, '');
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quoted) {
      if (ch === '"') {
        if (s[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && s[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  if (cell !== '' || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

// --- Correspondance des colonnes (par nom d'en-tête, insensible aux accents et majuscules) ---
const norm = (v) =>
  String(v ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

const COLUMNS = {
  number: ['numero de vehicule', 'numero', 'n°'],
  name: ['nom du vehicule', 'nom', 'vehicule'],
  engine: ['moteur'],
  brakes: ['freins'],
  transmission: ['transmission'],
  suspension: ['suspension'],
  turbo: ['turbo'],
  category: ['categorie'],
  status: ['statut', 'disponibilite'],
  priceDay: ['tarif / jour', 'tarif/jour', 'prix / jour', 'prix par jour', 'tarif jour'],
  priceWeek: ['tarif / semaine', 'tarif/semaine', 'tarif semaine'],
  priceMonth: ['tarif / mois', 'tarif/mois', 'tarif mois'],
  plate: ['plaque'], // sert seulement à distinguer deux véhicules sans numéro, jamais publiée
  // Colonnes facultatives : à ajouter dans la feuille si besoin
  photo: ['photo', 'image', 'lien photo'],
  brand: ['marque', 'marque gta 5'],
  model: ['modele complet', 'modele', 'modele complet & finition'],
  tag: ['tag', 'badge', 'badge d\'accroche', 'badge d\'accroche (tag)'],
  features: ['equipements', 'equipements de serie'],
  collection: ['collection'],
  description: ['description', 'slogan', 'slogan court', 'texte site'],
  seats: ['places'],
  doors: ['portes'],
  luggage: ['bagages', 'coffre'],
  deposit: ['caution'],
  originalPrice: ['prix barre', 'prix d\'origine', 'prix barre / d\'origine'],
  includedKm: ['kilometrage inclus', 'kilometrage'],
  fuel: ['carburant', 'energie'],
};
// Jamais publiées sur le site : Plaque, Locataire actuel, Date de retour, Notes.

function findHeader(rows) {
  for (let r = 0; r < Math.min(rows.length, 40); r++) {
    const cells = rows[r].map(norm);
    if (!cells.some((c) => COLUMNS.name.includes(c))) continue;
    const map = {};
    for (const [key, aliases] of Object.entries(COLUMNS)) {
      const idx = cells.findIndex((c) => aliases.includes(c));
      if (idx >= 0) map[key] = idx;
    }
    if (map.name !== undefined && map.priceDay !== undefined) return { headerRow: r, map };
  }
  return null;
}

function tuningLevel(v) {
  const s = norm(v);
  if (!s || s.startsWith('origine') || s === 'stock') return 1;
  if (s.includes('max') || s.includes('competition')) return 5;
  const m = s.match(/(\d)/);
  return m ? Math.min(5, Math.max(1, Number(m[1]))) : 1;
}

function parsePrice(v) {
  const s = String(v ?? '').replace(/[\s\u00a0\u202f€$]/g, '');
  if (!s) return null;
  // « 1.200,50 » ou « 1 200,5 » ou « 1200.5 »
  const cleaned = /,\d{1,2}$/.test(s) ? s.replace(/\./g, '').replace(',', '.') : s.replace(/[.,](?=\d{3}\b)/g, '').replace(',', '.');
  const n = Number(cleaned);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function slug(v) {
  return norm(v)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);
}

// Transforme le CSV en liste de véhicules validés. Renvoie { cars, categories, skipped, error }.
export function carsFromCsv(text, { defaultPhoto = FALLBACK_PHOTO } = {}) {
  const rows = parseCsv(text);
  const header = findHeader(rows);
  if (!header) return { error: 'en-têtes introuvables (il faut au moins « Nom du véhicule » et « Tarif / Jour »)' };
  const { headerRow, map } = header;
  const get = (row, key) => (map[key] === undefined ? '' : cleanStr(row[map[key]], 500));

  const cars = [];
  const categories = [];
  const skipped = [];
  const usedIds = new Set();
  const dataRows = rows.slice(headerRow + 1, headerRow + 1 + MAX_ROWS);

  for (let i = 0; i < dataRows.length; i++) {
    const row = dataRows[i];
    const line = headerRow + i + 2; // numéro de ligne dans Google Sheets
    const name = get(row, 'name');
    if (!name) continue; // ligne vide ou modèle

    const pricePerDay = parsePrice(get(row, 'priceDay'));
    if (pricePerDay === null) {
      skipped.push({ line, name, reason: 'pas de tarif / jour' });
      continue;
    }

    // Identifiant stable : numéro de véhicule, sinon nom + plaque, sinon nom
    const number = get(row, 'number').replace(/\s/g, '');
    const plate = get(row, 'plate').replace(/\s/g, '');
    const plateSuffix = /^[A-Za-z0-9]{4,12}$/.test(plate) && /\d/.test(plate) ? `-${plate.toLowerCase()}` : '';
    const base = /^[A-Za-z0-9-]{1,30}$/.test(number) ? `v-${number.toLowerCase()}` : `v-${slug(name) || 'vehicule'}${plateSuffix}`;
    let id = base;
    for (let n = 2; usedIds.has(id); n++) id = `${base}-${n}`;
    usedIds.add(id);

    const category = get(row, 'category') || 'Autres';
    const priceWeek = parsePrice(get(row, 'priceWeek'));
    const priceMonth = parsePrice(get(row, 'priceMonth'));
    // Équipements : séparés par des virgules ou des points-virgules dans la cellule
    const features = get(row, 'features')
      .split(/[;,]/)
      .map((f) => f.trim())
      .filter(Boolean);
    if (priceWeek) features.push(`Tarif semaine : ${priceWeek} €`);
    if (priceMonth) features.push(`Tarif mois : ${priceMonth} €`);

    const photoRaw = get(row, 'photo');
    const photo = photoRaw ? safeHttpsUrl(photoRaw) : defaultPhoto;
    if (!photo) {
      skipped.push({ line, name, reason: 'photo refusée (lien https:// obligatoire)' });
      continue;
    }
    const status = norm(get(row, 'status'));
    const turbo = ['oui', 'yes', 'x', 'true', 'vrai'].includes(norm(get(row, 'turbo')));
    const fuel = norm(get(row, 'fuel')).startsWith('elec') ? 'Électrique' : 'Thermique';

    const { car, error } = validateCar(
      {
        name,
        brand: get(row, 'brand'),
        model: get(row, 'model') || name,
        tag: get(row, 'tag'),
        category,
        collection: get(row, 'collection'),
        pricePerDay,
        pricePerWeek: priceWeek,
        pricePerMonth: priceMonth,
        tuning: {
          engineLevel: tuningLevel(get(row, 'engine')),
          transmissionLevel: tuningLevel(get(row, 'transmission')),
          brakesLevel: tuningLevel(get(row, 'brakes')),
          suspensionLevel: tuningLevel(get(row, 'suspension')),
          turbo,
        },
        seats: get(row, 'seats') || 2,
        doors: get(row, 'doors') || 2,
        luggage: get(row, 'luggage') || 1,
        fuelType: fuel,
        image: photo,
        gallery: [photo],
        features,
        rating: 5,
        reviewsCount: 0,
        depositAmount: parsePrice(get(row, 'deposit')) ?? DEPOSIT_AMOUNT,
        // Prix barré affiché seulement s'il est plus élevé que le tarif / jour
        originalPrice: (parsePrice(get(row, 'originalPrice')) ?? 0) > pricePerDay ? parsePrice(get(row, 'originalPrice')) : null,
        includedKm: get(row, 'includedKm') || 'Kilométrage illimité',
        available: status === 'disponible',
        highlightText: get(row, 'description'),
      },
      id
    );
    if (error) {
      skipped.push({ line, name, reason: error });
      continue;
    }
    cars.push(car);
    if (!categories.includes(car.category) && categories.length < 50) categories.push(car.category);
  }

  if (!cars.length) return { error: 'aucun véhicule valide dans la feuille', skipped };
  return { cars, categories, skipped };
}

// --- Synchronisation périodique ---
// getDb() renvoie une copie de la base, saveDb(db) l'enregistre.
export function createSheetSync({ getDb, saveDb }) {
  const rawUrl = process.env.GOOGLE_SHEET_CSV_URL || '';
  const url = normalizeSheetUrl(rawUrl);
  const minutes = Math.min(60, Math.max(1, Number(process.env.SHEET_SYNC_MINUTES) || 5));
  const defaultPhoto = safeHttpsUrl(process.env.SHEET_DEFAULT_PHOTO) || FALLBACK_PHOTO;

  const status = {
    enabled: Boolean(url),
    intervalMinutes: minutes,
    lastAttemptAt: null,
    lastSuccessAt: null,
    lastError: rawUrl && !url ? 'GOOGLE_SHEET_CSV_URL invalide (lien docs.google.com/spreadsheets publié attendu)' : null,
    vehicles: 0,
    skipped: [],
  };
  if (rawUrl && !url) console.error('⚠️  GOOGLE_SHEET_CSV_URL ignorée : ce n’est pas un lien Google Sheets publié valide.');

  let running = null;

  async function runOnce() {
    if (!url) return status;
    if (running) return running;
    running = (async () => {
      status.lastAttemptAt = new Date().toISOString();
      try {
        const csv = await fetchCsv(url);
        const result = carsFromCsv(csv, { defaultPhoto });
        status.skipped = (result.skipped || []).slice(0, 200);
        if (result.error) throw new Error(result.error);

        const db = getDb();
        const collections = [...db.collections];
        for (const c of result.cars) {
          if (c.collection && !collections.includes(c.collection) && collections.length < 50) collections.push(c.collection);
        }
        const changed =
          JSON.stringify(db.cars) !== JSON.stringify(result.cars) ||
          JSON.stringify(db.categories) !== JSON.stringify(result.categories) ||
          JSON.stringify(db.collections) !== JSON.stringify(collections);
        if (changed) {
          db.cars = result.cars;
          db.categories = result.categories;
          db.collections = collections;
          await saveDb(db);
          console.log(`📄 Catalogue mis à jour depuis Google Sheets : ${result.cars.length} véhicule(s), ${status.skipped.length} ligne(s) ignorée(s).`);
        }
        status.lastSuccessAt = new Date().toISOString();
        status.lastError = null;
        status.vehicles = result.cars.length;
      } catch (err) {
        status.lastError = cleanStr(err && err.message, 300) || 'erreur inconnue';
        console.error(`⚠️  Synchro Google Sheets échouée (catalogue précédent conservé) : ${status.lastError}`);
        logSecurity('sheet_sync_failed', { ip: 'server', severity: 'info', reason: status.lastError });
      } finally {
        running = null;
      }
      return status;
    })();
    return running;
  }

  function start() {
    if (!url) return;
    console.log(`📄 Catalogue géré par Google Sheets (relu toutes les ${minutes} min).`);
    runOnce();
    setInterval(runOnce, minutes * 60 * 1000).unref();
  }

  return { enabled: Boolean(url), status: () => structuredClone(status), runOnce, start };
}
