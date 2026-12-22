// Comptabilité par semaine (lundi → dimanche).
// Une location se paie par semaine de location : un paiement au départ, puis un tous les 7 jours.
// Rien n'est stocké à part les dates de remise des clés et de fin (keysAt, endedAt) : les échéances
// se recalculent à partir des dossiers, donc une annulation se répercute toute seule.
import { RENTAL_OPTIONS } from './rentalOptions.mjs';

const DAY_MS = 24 * 60 * 60 * 1000;
const PICKED_UP = ['clés_remises', 'terminée'];
const ENDED = ['terminée', 'annulée'];

const parisDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' });
const dayOf = (date) => parisDate.format(date);
const addDays = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
// Lundi de la semaine d'une date AAAA-MM-JJ
const mondayOf = (day) => addDays(day, -((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7));

// À appeler pour tout changement de statut : garde la trace de la remise des clés et de la fin
export function setBookingStatus(booking, status, now = new Date()) {
  const previous = booking.status;
  if (previous === status) return;
  const at = now.toISOString();
  if ((PICKED_UP.includes(previous) || PICKED_UP.includes(status)) && !booking.keysAt) booking.keysAt = at;
  if (ENDED.includes(status)) {
    if (!ENDED.includes(previous) || !booking.endedAt) booking.endedAt = at;
  } else {
    delete booking.endedAt;
    if (!PICKED_UP.includes(status)) delete booking.keysAt; // retour à « en attente » ou « confirmée »
  }
  booking.status = status;
}

// Découpe le total en paiements hebdomadaires dont la somme retombe exactement sur le total
export function bookingInstallments(booking) {
  const total = booking.totalEstimatedPrice;
  const count = Math.max(1, Math.ceil(booking.days / 7));
  // Tarif semaine : chaque semaine entamée est due en entier. Sinon, au prorata des jours.
  const shareAfter = (i) => (booking.rateType === 'semaine' ? i / count : Math.min(1, (i * 7) / booking.days));
  const slice = (amount, i) => Math.round(amount * shareAfter(i + 1)) - Math.round(amount * shareAfter(i));

  // Les options au forfait (livraison, plein…) se paient une seule fois, au départ
  const flat = Math.min(
    total,
    RENTAL_OPTIONS.reduce((sum, o) => sum + (o.per === 'forfait' && booking.options?.[o.key] ? o.price : 0), 0)
  );
  const split = booking.split || { taxes: 0, owner: 0 };

  return Array.from({ length: count }, (_, i) => {
    const amount = slice(total - flat, i) + (i === 0 ? flat : 0);
    const taxes = slice(split.taxes, i);
    const owner = slice(split.owner, i);
    return { number: i + 1, count, dueDate: addDays(booking.pickupDate, i * 7), amount, taxes, owner, bw: amount - taxes - owner };
  });
}

// Paiements qui comptent pour un dossier, avec leur état : encaissé ou à encaisser
function countedInstallments(booking, today) {
  if (booking.status === 'en_attente') return [];
  const pickedUp = Boolean(booking.keysAt) || PICKED_UP.includes(booking.status);
  if (booking.status === 'annulée' && !pickedUp) return [];
  let list = bookingInstallments(booking);
  if (ENDED.includes(booking.status) && booking.endedAt) {
    const end = dayOf(new Date(booking.endedAt));
    list = list.filter((p) => p.number === 1 || p.dueDate <= end);
  }
  return list.map((p) => ({ ...p, collected: pickedUp && (ENDED.includes(booking.status) || p.dueDate <= today) }));
}

export function buildAccounting(bookings, now = new Date()) {
  const today = dayOf(now);
  const weeks = new Map();
  for (const booking of bookings) {
    for (const p of countedInstallments(booking, today)) {
      const start = mondayOf(p.dueDate);
      if (!weeks.has(start)) {
        weeks.set(start, { start, total: 0, collected: 0, upcoming: 0, taxes: 0, owner: 0, bw: 0, payments: [] });
      }
      const week = weeks.get(start);
      week.total += p.amount;
      week[p.collected ? 'collected' : 'upcoming'] += p.amount;
      week.taxes += p.taxes;
      week.owner += p.owner;
      week.bw += p.bw;
      week.payments.push({
        ...p,
        bookingId: booking.id,
        client: `${booking.driver.firstName} ${booking.driver.lastName}`,
        carName: booking.car.name,
        external: Boolean(booking.car.external),
        status: booking.status,
      });
    }
  }
  const sorted = [...weeks.values()].sort((a, b) => a.start.localeCompare(b.start));
  for (const w of sorted) w.payments.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  return { currentWeek: mondayOf(today), weeks: sorted };
}
