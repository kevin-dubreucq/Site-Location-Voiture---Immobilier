// Alertes dans un salon Discord : réservation, annulation par le client, véhicule proposé par un particulier, paiement en retard.
// Le lien du webhook (DISCORD_WEBHOOK_URL) permet d'écrire dans le salon : c'est un secret, jamais envoyé au navigateur.
// Le message ne contient ni nom, ni téléphone, ni email : ces données restent dans l'admin.
import { cleanStr, logSecurity } from './security.mjs';

const TIMEOUT_MS = 10_000;
const MAX_WAIT_MS = 30_000;
const COLORS = { new: 0xd4a24e, cancelled: 0xc0392b, listing: 0x2e86c1, late: 0xe67e22 };

export function normalizeWebhookUrl(raw) {
  const s = String(raw || '').trim();
  return /^https:\/\/(?:(?:ptb|canary)\.)?discord(?:app)?\.com\/api\/webhooks\/\d{5,30}\/[\w-]{20,200}$/.test(s) ? s : null;
}

// Les textes viennent de formulaires publics : pas de mise en forme, de lien ni de mention
const plain = (value) => cleanStr(value, 200).replace(/([\\*_`~|<>[\]()#@:])/g, '\\$1');
const dollars = (n) => `${n.toLocaleString('fr-FR')} $`;
const day = (iso) => iso.split('-').reverse().join('/');
const field = (name, value) => ({ name, value, inline: true });

export const bookingFields = (b) => [
  field('Véhicule', plain(b.car.name)),
  field('Départ', `${day(b.pickupDate)} à ${b.pickupTime}`),
  field('Retour', `${day(b.returnDate)} à ${b.returnTime}`),
  field('Montant', dollars(b.totalEstimatedPrice - (b.discount || 0))),
  ...(b.car.external ? [field('Véhicule de particulier', 'Oui')] : []),
];

// Une seule alerte par demande, même avec plusieurs véhicules
export const bookingAlert = (bookings) => {
  const [b] = bookings;
  if (bookings.length === 1) return { title: `Nouvelle réservation ${b.id}`, color: COLORS.new, fields: bookingFields(b) };
  return {
    title: `Nouvelle réservation de ${bookings.length} véhicules`,
    color: COLORS.new,
    fields: [
      field('Départ', `${day(b.pickupDate)} à ${b.pickupTime}`),
      field('Retour', `${day(b.returnDate)} à ${b.returnTime}`),
      field('Montant total', dollars(bookings.reduce((sum, { totalEstimatedPrice }) => sum + totalEstimatedPrice, 0))),
      ...bookings.map(({ id, car, totalEstimatedPrice }) => ({
        name: id,
        value: `${plain(car.name)}${car.external ? ' (véhicule de particulier)' : ''} · ${dollars(totalEstimatedPrice)}`,
      })),
    ],
  };
};
export const cancelAlert = (b) => ({ title: `Réservation ${b.id} annulée par le client`, color: COLORS.cancelled, fields: bookingFields(b) });
export const listingAlert = (l) => ({
  title: `Véhicule proposé par un particulier ${l.id}`,
  color: COLORS.listing,
  fields: [field('Véhicule', plain(l.car.name)), field('Catégorie', plain(l.car.category)), field('Tarif / jour', dollars(l.car.pricePerDay))],
});
// Un seul message pour tous les nouveaux retards. Discord accepte 25 lignes au maximum
export const MAX_LATE_PER_ALERT = 25;
export const lateAlert = (payments) => ({
  title: payments.length > 1 ? `${payments.length} paiements en retard` : 'Paiement en retard',
  color: COLORS.late,
  fields: payments.map((p) => ({ name: p.bookingId, value: `${plain(p.carName)} · départ le ${day(p.dueDate)} · ${dollars(p.amount)} à encaisser` })),
});
export const testAlert = () => ({ title: 'Test : les alertes du site arrivent bien ici', color: COLORS.new });

export function createDiscord() {
  const raw = process.env.DISCORD_WEBHOOK_URL || '';
  const url = normalizeWebhookUrl(raw);
  const status = {
    enabled: Boolean(url),
    lastSuccessAt: null,
    lastError: raw && !url ? 'DISCORD_WEBHOOK_URL invalide (adresse discord.com/api/webhooks/… attendue)' : null,
  };
  if (status.lastError) console.error(`⚠️  ${status.lastError}`);

  const post = (embed) =>
    fetch(url, {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'B & W', embeds: [embed], allowed_mentions: { parse: [] } }),
    });

  async function deliver(embed) {
    try {
      let res = await post(embed);
      if (res.status === 429) {
        const wait = Number(res.headers.get('retry-after')) * 1000 || 1000;
        await new Promise((resolve) => setTimeout(resolve, Math.min(wait, MAX_WAIT_MS)));
        res = await post(embed);
      }
      if (!res.ok) throw new Error(res.status === 404 ? 'le webhook n’existe plus dans Discord' : `Discord a répondu HTTP ${res.status}`);
      status.lastSuccessAt = new Date().toISOString();
      status.lastError = null;
      return true;
    } catch (err) {
      status.lastError = cleanStr(err && err.message, 200) || 'erreur inconnue';
      logSecurity('discord_alert_failed', { ip: 'server', severity: 'info', reason: status.lastError });
      return false;
    }
  }

  // Une alerte à la fois. Répond true si elle est partie. N'échoue jamais : une panne de Discord ne doit pas bloquer une réservation
  let queue = Promise.resolve();
  function notify(embed) {
    if (url) queue = queue.then(() => deliver(embed));
    return queue;
  }

  return { notify, status: () => ({ ...status }) };
}
