// Recensement des véhicules de particuliers dans l'onglet « Location Externe » de la feuille Google.
// Le site envoie la liste complète au script Google (google-apps-script/LocationExterne.gs) après chaque
// changement : le script met à jour les lignes existantes et ajoute les nouvelles, donc un envoi répété est sans effet.
// L'adresse du script (EXTERNAL_SHEET_SCRIPT_URL) permet d'écrire dans l'onglet : c'est un secret, jamais envoyé au navigateur.
import { cleanStr, logSecurity } from './security.mjs';
import { splitPrice } from './externalListings.mjs';

const TIMEOUT_MS = 30_000;
const RETRY_MS = 10 * 60 * 1000;

export function normalizeScriptUrl(raw) {
  const s = String(raw || '').trim();
  return /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{20,200}\/exec$/.test(s) ? s : null;
}

const day = (iso) => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : '');

function sheetStatus(l) {
  if (l.status !== 'validée') return 'Retiré du site';
  return l.car.available ? 'En ligne' : 'Indisponible';
}

// Le nom, la marque… viennent d'un formulaire public : un texte qui commence comme une formule
// (=IMAGE(…) enverrait les coordonnées ailleurs) est précédé d'une apostrophe. Un téléphone en +33 passe tel quel.
const asText = (value) => (/^[=+-]/.test(value) && !/^\+?[\d .()-]+$/.test(value) ? `'${value}` : value);

// Une demande jamais validée n'est pas recensée
export function sheetRows(listings) {
  return listings
    .filter((l) => l.validatedAt)
    .map((l) => {
      const { car, owner } = l;
      const share = splitPrice(car.pricePerDay);
      return {
        'Référence': l.id,
        'Statut': sheetStatus(l),
        'Nom du véhicule': asText(car.name),
        'Marque': asText(car.brand),
        'Catégorie': car.category,
        'Collection': car.collection,
        'Plaque': asText(l.plate),
        'Propriétaire': asText(`${owner.firstName} ${owner.lastName}`),
        'Téléphone': asText(owner.phone),
        'Email / Discord': asText(owner.discord ? `${owner.discord.username} (${owner.discord.id})` : owner.email),
        'Tarif / Jour': car.pricePerDay,
        'Taxes 20 %': share.taxes,
        'Part propriétaire 40 %': share.owner,
        'Part B&W 40 %': share.bw,
        'Tarif / Semaine': car.pricePerWeek || '',
        'Tarif / Mois': car.pricePerMonth || '',
        'Caution': car.depositAmount,
        'Moteur': car.tuning.engineLevel,
        'Freins': car.tuning.brakesLevel,
        'Transmission': car.tuning.transmissionLevel,
        'Suspension': car.tuning.suspensionLevel,
        'Turbo': car.tuning.turbo ? 'Oui' : 'Non',
        'Validé le': day(l.validatedAt),
      };
    });
}

async function send(url, token, payload) {
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  let res = await fetch(url, {
    method: 'POST',
    redirect: 'manual',
    signal,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(token ? { token, ...payload } : payload),
  });
  // Apps Script répond par une redirection vers la page qui contient le résultat
  if (res.status >= 300 && res.status < 400) {
    const next = new URL(res.headers.get('location') || '', url);
    if (next.protocol !== 'https:' || next.hostname !== 'script.googleusercontent.com') {
      throw new Error('le script Google demande une connexion : il doit être déployé avec l’accès « Tout le monde »');
    }
    res = await fetch(next, { redirect: 'error', signal });
  }
  const answer = await res.json().catch(() => null);
  if (!res.ok || !answer) throw new Error(`réponse inattendue du script Google (HTTP ${res.status})`);
  if (answer.ok !== true) throw new Error(cleanStr(answer.error, 200) || 'refus du script Google');
}

export function createExternalSheet({ getListings }) {
  const raw = process.env.EXTERNAL_SHEET_SCRIPT_URL || '';
  const url = normalizeScriptUrl(raw);
  const token = String(process.env.EXTERNAL_SHEET_TOKEN || '').trim(); // même valeur que la propriété JETON du script
  const status = {
    enabled: Boolean(url),
    lastSuccessAt: null,
    lastError: raw && !url ? 'EXTERNAL_SHEET_SCRIPT_URL invalide (adresse script.google.com/macros/s/…/exec attendue)' : null,
  };
  if (status.lastError) console.error(`⚠️  ${status.lastError}`);

  let running = false;
  let again = false;

  // N'échoue jamais : une panne de Google ne doit pas bloquer la validation d'un véhicule
  async function push() {
    if (!url) return;
    if (running) {
      again = true;
      return;
    }
    running = true;
    do {
      again = false;
      try {
        await send(url, token, { rows: sheetRows(getListings()) });
        status.lastSuccessAt = new Date().toISOString();
        status.lastError = null;
      } catch (err) {
        status.lastError = cleanStr(err && err.message, 300) || 'erreur inconnue';
        logSecurity('external_sheet_failed', { ip: 'server', severity: 'info', reason: status.lastError });
      }
    } while (again);
    running = false;
  }

  function start() {
    if (!url) return;
    push();
    setInterval(() => {
      if (status.lastError) push();
    }, RETRY_MS).unref();
  }

  // PDF de comptabilité d'une semaine : le script le range dans un dossier Drive privé et met son lien dans l'onglet « Comptabilité »
  async function sendWeekPdf(start, name, pdf) {
    await send(url, token, { compta: { start, name, pdf: pdf.toString('base64') } }).catch((err) => {
      // Réponse de l'ancien script, qui ne connaît que la liste des véhicules
      throw err.message === 'liste invalide' ? new Error('le script Google est à mettre à jour (voir DEPLOIEMENT.md)') : err;
    });
  }

  return { push, sendWeekPdf, start, status: () => ({ ...status }) };
}
