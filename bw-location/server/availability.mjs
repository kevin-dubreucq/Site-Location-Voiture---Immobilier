// Un véhicule ne peut pas être loué deux fois en même temps.
// Les heures des dossiers sont des heures de Paris : on les compare entre elles comme des heures « murales ».
// Marge et règle de chevauchement identiques à src/utils/availability.ts : garder les deux identiques.
const HOUR_MS = 60 * 60 * 1000;
export const TURNAROUND_MS = HOUR_MS; // temps de préparation entre deux locations
const PENDING_HOLD_MS = 24 * HOUR_MS; // une demande sans réponse libère les dates après ce délai

const parisClock = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris', dateStyle: 'short', timeStyle: 'short' });
export const parisNow = (now = new Date()) => parisClock.format(now).replace(' ', 'T'); // AAAA-MM-JJTHH:MM
export const wallMs = (wall) => Date.parse(`${wall}:00Z`);

const pickupOf = (b) => `${b.pickupDate}T${b.pickupTime}`;
const returnOf = (b) => `${b.returnDate}T${b.returnTime}`;

function periodOf(booking, now) {
  const to = returnOf(booking);
  const current = parisNow(now);
  // Clés remises et pas encore rendu : le véhicule est toujours dehors, même après la date prévue
  return { from: pickupOf(booking), to: booking.status === 'clés_remises' && current > to ? current : to };
}

const overlaps = (a, b) => wallMs(a.from) < wallMs(b.to) + TURNAROUND_MS && wallMs(b.from) < wallMs(a.to) + TURNAROUND_MS;

function holdsDates(booking, now) {
  if (booking.status === 'confirmée' || booking.status === 'clés_remises') return true;
  return booking.status === 'en_attente' && now - new Date(booking.createdAt) < PENDING_HOLD_MS;
}

// Périodes prises par véhicule, sans aucune donnée client : { idVéhicule: [{ from, to }] }
export function busyPeriods(bookings, now = new Date()) {
  const current = parisNow(now);
  const busy = {};
  for (const b of bookings) {
    if (!holdsDates(b, now)) continue;
    const period = periodOf(b, now);
    if (period.to >= current) (busy[b.car.id] ??= []).push(period);
  }
  for (const periods of Object.values(busy)) periods.sort((a, b) => a.from.localeCompare(b.from));
  return busy;
}

// Période déjà prise qui empêche cette nouvelle réservation, ou undefined
export function busyConflict(bookings, booking, now = new Date()) {
  const wanted = { from: pickupOf(booking), to: returnOf(booking) };
  return busyPeriods(bookings, now)[booking.car.id]?.find((p) => overlaps(p, wanted));
}

// Dossiers non terminés du même véhicule qui chevauchent celui-ci (vue admin), demandes anciennes comprises
const OPEN = ['en_attente', 'confirmée', 'clés_remises'];
export function overlappingBookings(bookings, booking, now = new Date()) {
  const period = periodOf(booking, now);
  return bookings
    .filter((b) => b.id !== booking.id && b.car.id === booking.car.id && OPEN.includes(b.status) && overlaps(periodOf(b, now), period))
    .map((b) => ({ id: b.id, status: b.status, client: `${b.driver.firstName} ${b.driver.lastName}`, ...periodOf(b, now) }));
}
