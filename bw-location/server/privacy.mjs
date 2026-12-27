// Données personnelles : durée de conservation, copie et effacement (RGPD, recommandations de la CNIL).
// Un dossier effacé garde le véhicule, les dates et les montants, pour que la comptabilité reste juste.
import { ownerKey } from './externalListings.mjs';

export const RETENTION_MONTHS = 12; // = src/data/privacy.ts

const ERASED_CLIENT = { civility: 'M.', firstName: 'Client', lastName: 'effacé', email: '', phone: '', licenseNumber: '' };
const ACTIVE_BOOKING = ['en_attente', 'confirmée', 'clés_remises'];
const ACTIVE_LISTING = ['en_attente', 'validée'];

const clientKey = (b) => (b.discord ? `discord:${b.discord.id}` : String(b.driver.email || '').toLowerCase());

function eraseBooking(db, booking) {
  const { bookings, reviews, accounting } = db;
  const b = bookings.find((x) => x.id === booking.id);
  b.driver = { ...ERASED_CLIENT };
  delete b.discord;
  delete b.contract; // un contrat sans client n'a plus de sens
  b.erasedAt = new Date().toISOString();
  for (const r of reviews) if (r.bookingId === b.id) r.author = 'Client';
  for (const row of [...accounting.payments, ...accounting.entries, ...accounting.deposits]) {
    if (row.bookingId !== b.id) continue;
    if (row.client) row.client = `${ERASED_CLIENT.firstName} ${ERASED_CLIENT.lastName}`;
    if (row.phone) row.phone = '';
    if (row.clientKey) row.clientKey = b.id.toLowerCase();
  }
}

// Retire la fiche du propriétaire et son nom des paiements et versements
function eraseListing(db, listing) {
  const { payments, payouts } = db.accounting;
  const paid = payments.filter((p) => p.ownerName && p.carId === listing.car.id);
  for (const p of paid) Object.assign(p, { ownerKey: listing.car.id, ownerName: 'Propriétaire effacé', ownerPhone: '' });
  for (const out of payouts) {
    if (out.kind === 'owner' && out.paymentIds.some((id) => paid.some((p) => p.id === id))) out.name = 'Propriétaire effacé';
  }
  db.externalListings = db.externalListings.filter((l) => l.id !== listing.id);
}

const ownerUnpaid = ({ accounting }, listing) =>
  accounting.payments.some((p) => p.owner > 0 && p.carId === listing.car.id && !accounting.payouts.some((o) => o.kind === 'owner' && o.paymentIds.includes(p.id)));

function monthsBefore(now, months) {
  const d = new Date(now);
  d.setUTCMonth(d.getUTCMonth() - months);
  return d.toISOString();
}

// Efface ce qui a dépassé la durée de conservation. Modifie db et renvoie true s'il y a eu un changement.
export function eraseExpired(db, now = new Date()) {
  const limit = monthsBefore(now, RETENTION_MONTHS);
  let changed = false;
  for (const b of db.bookings) {
    // Clés pas encore rendues : la location continue. Sinon, on compte depuis la plus récente des dates connues.
    if (b.erasedAt || b.status === 'clés_remises') continue;
    const last = [b.createdAt, b.endedAt, `${b.returnDate}T23:59:59.999Z`].filter(Boolean).sort().at(-1);
    if (last >= limit) continue;
    eraseBooking(db, b);
    changed = true;
  }
  for (const l of db.externalListings) {
    if (ACTIVE_LISTING.includes(l.status)) {
      if (l.closedAt) {
        delete l.closedAt;
        changed = true;
      }
    } else if (!l.closedAt) {
      l.closedAt = now.toISOString(); // refusée ou retirée : le délai commence
      changed = true;
    } else if (l.closedAt < limit && !ownerUnpaid(db, l)) {
      eraseListing(db, l);
      changed = true;
    }
  }
  return changed;
}

// Demande d'effacement d'un client, à partir d'un de ses dossiers : { erased } ou { error, status }
export function eraseClient(db, bookingId) {
  const from = db.bookings.find((b) => b.id === bookingId);
  if (!from) return { error: 'Réservation introuvable.', status: 404 };
  if (from.erasedAt) return { error: 'Les données de ce client sont déjà effacées.', status: 409 };
  const key = clientKey(from);
  const bookings = key ? db.bookings.filter((b) => !b.erasedAt && clientKey(b) === key) : [from];
  const listings = key ? db.externalListings.filter((l) => ownerKey(l.owner) === key) : [];
  if (bookings.some((b) => ACTIVE_BOOKING.includes(b.status))) {
    return { error: 'Ce client a encore une réservation en cours. Terminez-la ou annulez-la d’abord.', status: 409 };
  }
  if (listings.some((l) => ACTIVE_LISTING.includes(l.status) || ownerUnpaid(db, l))) {
    return { error: 'Ce client a un véhicule en ligne, une demande en attente ou une part à recevoir. Réglez cela d’abord.', status: 409 };
  }
  for (const b of bookings) eraseBooking(db, b);
  for (const l of listings) eraseListing(db, l);
  return { erased: bookings.length + listings.length };
}

// Copie des données d'un client connecté, à télécharger
export function clientData(db, user, toClientBooking) {
  return {
    compteDiscord: user,
    reservations: db.bookings.filter((b) => b.discord?.id === user.id).map(toClientBooking),
    vehiculesProposes: db.externalListings.filter((l) => ownerKey(l.owner) === `discord:${user.id}`),
  };
}
