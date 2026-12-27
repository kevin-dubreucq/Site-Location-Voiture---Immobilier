// Un véhicule ne peut pas être loué deux fois en même temps.
// Les heures des dossiers sont des heures de Paris : on les compare entre elles comme des heures « murales ».
// Marge et règle de chevauchement identiques à src/utils/availability.ts : garder les deux identiques.
const HOUR_MS = 60 * 60 * 1000;
export const TURNAROUND_MS = HOUR_MS; // temps de préparation entre deux locations
export const PENDING_HOLD_MS = 3 * 24 * HOUR_MS; // une demande sans réponse libère les dates après ce délai
// Une demande pas encore validée ne bloque que ses 14 premiers jours : une seule personne ne peut pas
// rendre un véhicule indisponible pendant des mois avec une fausse demande.
const PENDING_HOLD_MAX_MS = 14 * 24 * HOUR_MS;
export const MAX_CARS_PER_REQUEST = 4; // identique à src/utils/availability.ts
// Véhicules en attente qui bloquent des dates, par compte Discord : personne ne peut bloquer toute la flotte
export const MAX_PENDING_PER_CLIENT = 4;

const parisClock = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris', dateStyle: 'short', timeStyle: 'short' });
export const parisNow = (now = new Date()) => parisClock.format(now).replace(' ', 'T'); // AAAA-MM-JJTHH:MM
export const wallMs = (wall) => Date.parse(`${wall}:00Z`);

// Départ dépassé de plus d'une heure : on laisse le temps de remplir le formulaire ou de remettre les clés
const PICKUP_GRACE_MS = HOUR_MS;
export const pickupPassed = (b, now = new Date()) => wallMs(parisNow(now)) - wallMs(pickupOf(b)) > PICKUP_GRACE_MS;

const pickupOf = (b) => `${b.pickupDate}T${b.pickupTime}`;
const returnOf = (b) => `${b.returnDate}T${b.returnTime}`;

function periodOf(booking, now) {
  const to = returnOf(booking);
  const current = parisNow(now);
  // Clés remises et pas encore rendu : le véhicule est toujours dehors, même après la date prévue
  return { from: pickupOf(booking), to: booking.status === 'clés_remises' && current > to ? current : to };
}

const wallOf = (ms) => new Date(ms).toISOString().slice(0, 16);
const capPendingEnd = (from, to) => (wallMs(to) - wallMs(from) > PENDING_HOLD_MAX_MS ? wallOf(wallMs(from) + PENDING_HOLD_MAX_MS) : to);

// Véhicules en attente d'un compte Discord qui bloquent encore des dates (un dossier par véhicule)
export const pendingHoldsOf = (bookings, discordId, now = new Date()) =>
  bookings.filter((b) => b.status === 'en_attente' && b.discord?.id === discordId && holdsDates(b, now)).length;

const overlaps = (a, b) => wallMs(a.from) < wallMs(b.to) + TURNAROUND_MS && wallMs(b.from) < wallMs(a.to) + TURNAROUND_MS;

function holdsDates(booking, now) {
  if (booking.status === 'confirmée' || booking.status === 'clés_remises') return true;
  return booking.status === 'en_attente' && now - new Date(booking.createdAt) < PENDING_HOLD_MS;
}

// Périodes prises par véhicule (locations et blocages), sans client ni motif : { idVéhicule: [{ from, to }] }
export function busyPeriods({ bookings, blocks }, now = new Date()) {
  const current = parisNow(now);
  const busy = {};
  for (const b of bookings) {
    if (!holdsDates(b, now)) continue;
    const period = periodOf(b, now);
    if (b.status === 'en_attente') period.to = capPendingEnd(period.from, period.to);
    if (period.to >= current) (busy[b.car.id] ??= []).push(period);
  }
  for (const { carId, from, to } of blocks) {
    if (to >= current) (busy[carId] ??= []).push({ from, to });
  }
  for (const periods of Object.values(busy)) periods.sort((a, b) => a.from.localeCompare(b.from));
  return busy;
}

// Période déjà prise qui empêche cette nouvelle réservation, ou undefined
export function busyConflict(db, booking, now = new Date()) {
  const wanted = { from: pickupOf(booking), to: returnOf(booking) };
  return busyPeriods(db, now)[booking.car.id]?.find((p) => overlaps(p, wanted));
}

// Dossiers non terminés du même véhicule qui chevauchent celui-ci (vue admin), demandes anciennes comprises
const OPEN = ['en_attente', 'confirmée', 'clés_remises'];
export function overlappingBookings(bookings, booking, now = new Date()) {
  const period = periodOf(booking, now);
  return bookings
    .filter((b) => b.id !== booking.id && b.car.id === booking.car.id && OPEN.includes(b.status) && overlaps(periodOf(b, now), period))
    .map((b) => ({ id: b.id, status: b.status, client: `${b.driver.firstName} ${b.driver.lastName}`, ...periodOf(b, now) }));
}

// Blocages posés par l'admin (réparation, prêt…) : du premier jour à 00:00 au dernier jour à 23:59
const MAX_BLOCKS = 300;
const MAX_BLOCK_DAYS = 365;
const KEEP_ENDED_MS = 60 * 24 * HOUR_MS;

const isDate = (value) =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value);

export function buildBlock({ firstDay, lastDay }, now = new Date()) {
  if (!isDate(firstDay) || !isDate(lastDay)) return { error: 'Dates invalides.' };
  if (lastDay < firstDay) return { error: 'Le dernier jour doit être après le premier.' };
  if (lastDay < parisNow(now).slice(0, 10)) return { error: 'Ces dates sont déjà passées.' };
  if (Date.parse(lastDay) - Date.parse(firstDay) > MAX_BLOCK_DAYS * 24 * HOUR_MS) return { error: 'Un blocage dure un an au maximum.' };
  return { period: { from: `${firstDay}T00:00`, to: `${lastDay}T23:59` } };
}

// Blocages encore utiles : ceux finis depuis plus de 60 jours sont oubliés
export const recentBlocks = (blocks, now = new Date()) => blocks.filter((b) => wallMs(b.to) > wallMs(parisNow(now)) - KEEP_ENDED_MS);
export const tooManyBlocks = (blocks) => blocks.length >= MAX_BLOCKS;

export const overlappingBlocks = (blocks, booking, now = new Date()) =>
  blocks.filter((b) => b.carId === booking.car.id && overlaps(b, periodOf(booking, now)));

// Locations en cours ou à venir qui tombent pendant un blocage
export const bookingsDuring = (bookings, block, now = new Date()) =>
  bookings.filter((b) => b.car.id === block.carId && OPEN.includes(b.status) && overlaps(periodOf(b, now), block));

// Prolongation sans supplément : le retour change, ni le prix ni les paiements.
// Le retour prévu au départ est gardé dans booking.originalReturn ; on peut revenir jusqu'à lui, pas avant.
const MAX_EXTENSION_MS = 365 * 24 * HOUR_MS;
const isTime = (value) => typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

export function extendBooking(db, booking, { returnDate, returnTime }, now = new Date()) {
  if (booking.status !== 'confirmée' && booking.status !== 'clés_remises') return { status: 400, error: 'Seul un dossier validé ou avec les clés remises peut être prolongé.' };
  if (!isDate(returnDate) || !isTime(returnTime)) return { status: 400, error: 'Date ou heure de retour invalide.' };
  const original = booking.originalReturn || returnOf(booking);
  const wanted = `${returnDate}T${returnTime}`;
  if (wanted === returnOf(booking)) return { status: 400, error: 'C’est déjà la date de retour prévue.' };
  if (wanted < original) return { status: 400, error: 'Le nouveau retour doit être après le retour prévu au départ.' };
  if (wallMs(wanted) - wallMs(original) > MAX_EXTENSION_MS) return { status: 400, error: 'Une prolongation dure un an au maximum.' };
  if (wanted > returnOf(booking)) {
    const others = { bookings: db.bookings.filter((b) => b.id !== booking.id), blocks: db.blocks };
    const added = { car: booking.car, pickupDate: booking.returnDate, pickupTime: booking.returnTime, returnDate, returnTime };
    const taken = busyConflict(others, added, now);
    if (taken) return { status: 409, taken };
  }
  Object.assign(booking, { returnDate, returnTime, originalReturn: original });
  if (wanted === original) delete booking.originalReturn;
  return {};
}

// Demande acceptée après la date de départ prévue : tout le séjour glisse, la durée et le prix ne changent pas.
export function moveBooking(db, booking, { pickupDate, pickupTime }, now = new Date()) {
  if (booking.status !== 'en_attente' && booking.status !== 'confirmée') return { status: 400, error: 'Le départ ne change plus une fois les clés remises.' };
  if (!isDate(pickupDate) || !isTime(pickupTime)) return { status: 400, error: 'Date ou heure de départ invalide.' };
  if (pickupPassed({ pickupDate, pickupTime }, now)) return { status: 400, error: 'Le nouveau départ est déjà passé.' };
  if (Date.parse(pickupDate) - Date.parse(parisNow(now).slice(0, 10)) > 365 * 24 * HOUR_MS) return { status: 400, error: 'Le départ doit être dans moins d’un an.' };
  const shift = wallMs(`${pickupDate}T${pickupTime}`) - wallMs(pickupOf(booking));
  const [returnDate, returnTime] = wallOf(wallMs(returnOf(booking)) + shift).split('T');
  const moved = { pickupDate, pickupTime, returnDate, returnTime };
  const others = { bookings: db.bookings.filter((b) => b.id !== booking.id), blocks: db.blocks };
  const taken = busyConflict(others, { car: booking.car, ...moved }, now);
  if (taken) return { status: 409, taken };
  if (booking.originalReturn) booking.originalReturn = wallOf(wallMs(booking.originalReturn) + shift);
  Object.assign(booking, moved);
  return {};
}
