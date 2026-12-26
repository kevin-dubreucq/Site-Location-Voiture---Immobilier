// Comptabilité par semaine (lundi → dimanche).
// - Ce qui est dû se recalcule à partir des dossiers : un paiement au départ, puis un tous les 7 jours.
//   Une annulation fait donc disparaître toute seule les échéances à venir.
// - Ce qui est payé est écrit dans db.accounting, avec une copie du client et du véhicule : supprimer
//   un dossier ou changer son statut ne modifie jamais une semaine passée.
// Le CA d'une semaine = l'argent reçu cette semaine-là (date du paiement), pas la date prévue.
import crypto from 'crypto';
import { RENTAL_OPTIONS } from './rentalOptions.mjs';
import { ownerKey } from './externalListings.mjs';
import { cleanStr } from './security.mjs';

const DAY_MS = 24 * 60 * 60 * 1000;
const PICKED_UP = ['clés_remises', 'terminée'];
const ENDED = ['terminée', 'annulée'];

const parisDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' });
const dayOf = (date) => parisDate.format(date);
const isDay = (day) => /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(`${day}T00:00:00Z`)) && addDays(day, 0) === day;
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

// Écritures saisies à la main. sign : effet sur le CA ; les dépenses sont comptées à part.
// sector : activité imposée par le type ; sinon l'employé choisit (véhicules par défaut).
const ENTRY_KINDS = {
  remise: { sign: -1 },
  remboursement: { sign: -1 },
  amende: { sign: 1 },
  degats: { sign: 1 },
  ajustement_plus: { sign: 1 },
  ajustement_moins: { sign: -1 },
  loyer: { sign: 1, sector: 'immobilier' },
  vente: { sign: 1, sector: 'immobilier' },
  salaire: { expense: true },
  reparation: { expense: true },
  achat: { expense: true },
  autre: { expense: true },
};
const MAX_ENTRY = 1_000_000_000;

export function emptyLedger() {
  return { payments: [], entries: [], deposits: [], payouts: [], closedWeeks: {}, discounts: {} };
}

const clientOf = (booking) => ({
  client: `${booking.driver.firstName} ${booking.driver.lastName}`,
  phone: booking.driver.phone || '',
  clientKey: booking.discord ? `discord:${booking.discord.id}` : String(booking.driver.email || booking.id).toLowerCase(),
});
const carOf = (booking) => ({ carId: booking.car.id, carName: booking.car.name });

// Remise sur un dossier : booking.discount (en €) baisse les paiements pas encore reçus, en commençant par le plus ancien.
// totalEstimatedPrice reste le prix avant remise. Chaque paiement garde la part de remise qu'il a déjà déduite.
// Le motif et l'employé restent dans db.accounting.discounts : le client reçoit son dossier, pas la comptabilité.
const usedDiscount = (ledger, bookingId) =>
  ledger.payments.filter((p) => p.bookingId === bookingId).reduce((sum, p) => sum + (p.discount || 0), 0);

// Échéances sans paiement, au prix avant remise
function openInstallments(booking, paidKeys) {
  let list = bookingInstallments(booking);
  if (ENDED.includes(booking.status) && booking.endedAt) {
    const end = dayOf(new Date(booking.endedAt));
    list = list.filter((p) => p.number === 1 || p.dueDate <= end);
  }
  return list.filter((p) => p.amount > 0 && !paidKeys.has(`${booking.id}#${p.number}`));
}

// Échéances d'un dossier pas encore payées. state : late (en retard), due (à venir), keys (clés non remises)
function unpaidInstallments(booking, ledger, paidKeys, today) {
  if (booking.status === 'en_attente') return [];
  const pickedUp = Boolean(booking.keysAt) || PICKED_UP.includes(booking.status);
  if (booking.status === 'annulée' && !pickedUp) return [];
  let left = (booking.discount || 0) - usedDiscount(ledger, booking.id);
  return openInstallments(booking, paidKeys)
    .map((p) => {
      // Prise sur la part de B & W seulement : les taxes et la part du propriétaire ne baissent pas
      const discount = Math.min(p.bw, Math.max(0, left));
      left -= discount;
      return { ...p, discount, amount: p.amount - discount, bw: p.bw - discount };
    })
    .filter((p) => p.amount > 0)
    .map((p) => ({
      ...p,
      bookingId: booking.id,
      ...clientOf(booking),
      ...carOf(booking),
      external: Boolean(booking.car.external),
      week: mondayOf(p.dueDate),
      state: !pickedUp ? 'keys' : p.dueDate < today ? 'late' : 'due',
    }));
}

const paidKeysOf = (ledger) => new Set(ledger.payments.map((p) => `${p.bookingId}#${p.number}`));
const payoutOf = (ledger, kind, paymentId) => ledger.payouts.find((p) => p.kind === kind && p.paymentIds.includes(paymentId));

// Toutes les écritures datées, dans un seul format (affichage et export)
function buildJournal(ledger) {
  const rows = [];
  for (const p of ledger.payments) {
    rows.push({
      id: p.id, type: 'paiement', sector: 'vehicules', date: p.date, amount: p.amount, taxes: p.taxes, owner: p.owner, bw: p.bw,
      bookingId: p.bookingId, client: p.client, carId: p.carId, carName: p.carName, by: p.by,
      label: `${p.count > 1 ? `Semaine ${p.number} sur ${p.count}` : 'Location'}${p.discount ? `, remise de ${p.discount} € déduite` : ''}`,
    });
  }
  for (const e of ledger.entries) {
    const kind = ENTRY_KINDS[e.kind];
    const amount = kind.expense ? -e.amount : kind.sign * e.amount;
    rows.push({
      id: e.id, type: e.kind, sector: e.sector || 'vehicules', expense: Boolean(kind.expense), date: e.date, amount, taxes: 0, owner: 0, bw: amount,
      bookingId: e.bookingId || '', client: e.client || '', carId: e.carId || '', carName: e.carName || '', by: e.by, label: e.label,
    });
  }
  for (const d of ledger.deposits) {
    if (!d.returnedOn || !d.retained) continue;
    rows.push({
      id: d.id, type: 'caution_retenue', sector: 'vehicules', date: d.returnedOn, amount: d.retained, taxes: 0, owner: 0, bw: d.retained,
      bookingId: d.bookingId, client: d.client, carId: d.carId, carName: d.carName, by: d.returnedBy, label: d.reason,
    });
  }
  return rows.map((r) => ({ ...r, week: mondayOf(r.date) })).sort((a, b) => b.date.localeCompare(a.date));
}

// ca = caVehicles + caProperty
const emptyTotals = () => ({ ca: 0, caVehicles: 0, caProperty: 0, payments: 0, adjustments: 0, expenses: 0, taxes: 0, owner: 0, profit: 0 });
function addToTotals(t, row) {
  if (row.expense) t.expenses -= row.amount;
  else {
    t.ca += row.amount;
    t[row.sector === 'immobilier' ? 'caProperty' : 'caVehicles'] += row.amount;
    t[['paiement', 'loyer', 'vente'].includes(row.type) ? 'payments' : 'adjustments'] += row.amount;
  }
  t.taxes += row.taxes;
  t.owner += row.owner;
  t.profit += row.bw; // CA − taxes − part des propriétaires − dépenses
}

// Part B & W encaissée par véhicule (paiements de location seulement)
function rankVehicles(journal) {
  const cars = new Map();
  for (const r of journal) {
    if (r.type !== 'paiement') continue;
    if (!cars.has(r.carId)) cars.set(r.carId, { carId: r.carId, carName: r.carName, amount: 0, payments: 0 });
    const car = cars.get(r.carId);
    car.amount += r.bw;
    car.payments += 1;
  }
  return [...cars.values()].sort((a, b) => b.amount - a.amount).slice(0, 10);
}

// Parts à reverser : une ligne par propriétaire, plus une pour les taxes
function buildOutstanding(ledger) {
  const groups = new Map();
  const add = (key, base, p, amount) => {
    if (!groups.has(key)) groups.set(key, { key, ...base, amount: 0, paymentIds: [] });
    const g = groups.get(key);
    g.amount += amount;
    g.paymentIds.push(p.id);
  };
  for (const p of ledger.payments) {
    if (p.owner > 0 && !payoutOf(ledger, 'owner', p.id)) {
      add(`owner:${p.ownerKey}`, { kind: 'owner', name: p.ownerName, phone: p.ownerPhone }, p, p.owner);
    }
    if (p.taxes > 0 && !payoutOf(ledger, 'taxes', p.id)) add('taxes', { kind: 'taxes', name: 'Taxes', phone: '' }, p, p.taxes);
  }
  return [...groups.values()];
}

export function buildAccounting(db, now = new Date()) {
  const ledger = db.accounting;
  const today = dayOf(now);
  const paidKeys = paidKeysOf(ledger);
  const journal = buildJournal(ledger);
  const unpaid = db.bookings
    .flatMap((b) => unpaidInstallments(b, ledger, paidKeys, today))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const weeks = new Map();
  const weekOf = (start) => {
    if (!weeks.has(start)) weeks.set(start, { start, ...emptyTotals(), remaining: 0, closed: null });
    return weeks.get(start);
  };
  const months = new Map();
  for (const row of journal) {
    addToTotals(weekOf(row.week), row);
    const month = row.date.slice(0, 7);
    if (!months.has(month)) months.set(month, { month, ...emptyTotals(), rows: [] });
    addToTotals(months.get(month), row);
    months.get(month).rows.push(row);
  }
  for (const p of unpaid) weekOf(p.week).remaining += p.amount;
  for (const [start, closed] of Object.entries(ledger.closedWeeks)) weekOf(start).closed = closed;

  // Cautions attendues : dossiers validés dont la caution n'a pas encore été reçue
  const known = new Set(ledger.deposits.map((d) => d.bookingId));
  const expectedDeposits = db.bookings
    .filter((b) => ['confirmée', 'clés_remises'].includes(b.status) && b.car.depositAmount > 0 && !known.has(b.id))
    .map((b) => ({ bookingId: b.id, ...clientOf(b), ...carOf(b), amount: b.car.depositAmount }));

  return {
    today,
    currentWeek: mondayOf(today),
    weeks: [...weeks.values()].sort((a, b) => a.start.localeCompare(b.start)),
    months: [...months.values()]
      .sort((a, b) => b.month.localeCompare(a.month))
      .map(({ rows, ...m }) => ({ ...m, vehicles: rankVehicles(rows) })),
    vehicles: rankVehicles(journal),
    journal,
    unpaid,
    expectedDeposits,
    deposits: ledger.deposits,
    outstanding: buildOutstanding(ledger),
    payouts: ledger.payouts,
    discounts: db.bookings
      .filter((b) => b.discount > 0)
      .map((b) => ({ bookingId: b.id, ...clientOf(b), ...carOf(b), amount: b.discount, used: usedDiscount(ledger, b.id), ...ledger.discounts[b.id] })),
  };
}

const fail = (error, status = 400) => ({ error, status });
const newId = () => crypto.randomBytes(8).toString('hex');

// Écritures de l'admin : modifie db.accounting, ou renvoie { error, status } sans rien changer.
// path = morceaux de l'adresse après /api/admin/accounting/
// Un dossier qui a une écriture ne doit pas disparaître : on ne saurait plus à qui elle correspond
export function hasLedgerEntry(ledger, bookingId) {
  return [ledger.payments, ledger.entries, ledger.deposits].some((list) => list.some((x) => x.bookingId === bookingId));
}

export function applyAccounting(db, method, path, body, now = new Date()) {
  const ledger = db.accounting;
  const today = dayOf(now);
  const [resource, id] = path;
  const isClosed = (day) => Boolean(ledger.closedWeeks[mondayOf(day)]);
  const CLOSED = 'Cette semaine est clôturée. Choisissez une autre date ou rouvrez la semaine.';

  // Toute création porte le nom de l'employé, et une date passée ou du jour
  const by = cleanStr(body?.by, 60);
  const date = cleanStr(body?.date, 10);
  const checkSigned = () => (by ? null : fail('Indiquez le nom de l’employé.'));
  const checkDated = () => {
    if (!by) return checkSigned();
    if (!isDay(date) || date < '2020-01-01') return fail('Date invalide.');
    return date > today ? fail('La date ne peut pas être dans le futur.') : null;
  };
  const amountOf = (value, min) => {
    const n = Math.round(Number(value));
    return Number.isFinite(n) && n >= min && n <= MAX_ENTRY ? n : null;
  };

  if (resource === 'payments' && method === 'POST' && !id) {
    const bad = checkDated();
    if (bad) return bad;
    if (isClosed(date)) return fail(CLOSED, 409);
    const items = Array.isArray(body.items) ? body.items.slice(0, 200) : [];
    if (items.length === 0) return fail('Aucun paiement choisi.');
    const paidKeys = paidKeysOf(ledger);
    const added = [];
    // Montants vus par l'employé : la remise se répartit sur l'ensemble, pas paiement par paiement
    const open = new Map();
    for (const item of items) {
      const booking = db.bookings.find((b) => b.id === item?.bookingId);
      if (booking && !open.has(booking.id)) open.set(booking.id, unpaidInstallments(booking, ledger, paidKeys, today));
      const p = booking && !paidKeys.has(`${booking.id}#${item.number}`) && open.get(booking.id).find((x) => x.number === item.number);
      if (!p) return fail('Ce paiement n’est plus à encaisser. Rechargez la page.', 409);
      paidKeys.add(`${booking.id}#${p.number}`);
      const listing = booking.car.external && db.externalListings.find((l) => l.car.id === booking.car.id);
      added.push({
        id: newId(), bookingId: booking.id, number: p.number, count: p.count, dueDate: p.dueDate,
        amount: p.amount, taxes: p.taxes, owner: p.owner, bw: p.bw, ...(p.discount > 0 && { discount: p.discount }),
        ...clientOf(booking), ...carOf(booking), date, by, at: now.toISOString(),
        ...(p.owner > 0 && {
          ownerKey: listing ? ownerKey(listing.owner) : booking.car.id,
          ownerName: listing ? `${listing.owner.firstName} ${listing.owner.lastName}` : `Propriétaire de ${booking.car.name} (fiche supprimée)`,
          ownerPhone: listing ? listing.owner.phone : '',
        }),
      });
    }
    ledger.payments.push(...added);
    return {};
  }

  if (resource === 'payments' && method === 'DELETE') {
    const p = ledger.payments.find((x) => x.id === id);
    if (!p) return fail('Paiement introuvable.', 404);
    if (isClosed(p.date)) return fail(CLOSED, 409);
    if (payoutOf(ledger, 'owner', id) || payoutOf(ledger, 'taxes', id)) {
      return fail('Une part de ce paiement a déjà été versée. Annulez d’abord ce versement.', 409);
    }
    ledger.payments = ledger.payments.filter((x) => x.id !== id);
    return {};
  }

  // Remise sur ce qu'il reste à payer d'un dossier, en € ou en % du prix. 0 la retire.
  if (resource === 'discounts' && method === 'PUT') {
    const bad = checkSigned();
    if (bad) return bad;
    const booking = db.bookings.find((b) => b.id === id);
    if (!booking) return fail('Dossier introuvable.', 404);
    if (booking.status === 'annulée') return fail('Ce dossier est annulé.', 409);
    const percent = body.unit === 'percent';
    if (!percent && body.unit !== 'euros') return fail('Choisissez une remise en € ou en %.');
    const value = percent ? Number(body.value) : amountOf(body.value, 0);
    if (value === null || !Number.isFinite(value) || value < 0 || (percent && value > 100)) return fail('Montant de la remise invalide.');
    const amount = percent ? Math.round((booking.totalEstimatedPrice * value) / 100) : value;
    const used = usedDiscount(ledger, id);
    const open = openInstallments(booking, paidKeysOf(ledger)).reduce((sum, p) => sum + p.bw, 0);
    if (amount < used) return fail(`${used} € de remise sont déjà déduits d’un paiement reçu. Annulez d’abord ce paiement.`, 409);
    if (amount > used && open === 0) return fail('Ce dossier est déjà payé. Utilisez un remboursement.', 409);
    if (amount > used + open) return fail(`La remise ne peut pas dépasser ${used + open} €, ${booking.split ? 'la part de B & W sur ce véhicule de particulier' : 'ce qu’il reste à payer'}.`);
    if (amount === 0) {
      delete booking.discount;
      delete ledger.discounts[id];
      return {};
    }
    const reason = cleanStr(body.reason, 200);
    if (!reason) return fail('Indiquez le motif.');
    booking.discount = amount;
    ledger.discounts[id] = { reason, by, at: now.toISOString() };
    return {};
  }

  if (resource === 'entries' && method === 'POST' && !id) {
    const bad = checkDated();
    if (bad) return bad;
    if (!Object.hasOwn(ENTRY_KINDS, String(body.kind))) return fail('Type d’écriture invalide.');
    const amount = amountOf(body.amount, 1);
    if (!amount) return fail('Montant invalide.');
    const label = cleanStr(body.label, 200);
    if (!label) return fail('Indiquez le motif.');
    if (isClosed(date)) return fail(CLOSED, 409);
    const booking = body.bookingId ? db.bookings.find((b) => b.id === body.bookingId) : null;
    if (body.bookingId && !booking) return fail('Dossier introuvable.', 404);
    // Une écriture liée à un dossier de location concerne toujours un véhicule
    const sector = ENTRY_KINDS[body.kind].sector || (body.sector === 'immobilier' && !booking ? 'immobilier' : 'vehicules');
    if (booking && sector === 'immobilier') return fail('Un dossier de location de véhicule ne va pas avec l’immobilier.');
    ledger.entries.push({
      id: newId(), kind: body.kind, sector, amount, label, date, by, at: now.toISOString(),
      ...(booking && { bookingId: booking.id, ...clientOf(booking), ...carOf(booking) }),
    });
    return {};
  }

  if (resource === 'entries' && method === 'DELETE') {
    const e = ledger.entries.find((x) => x.id === id);
    if (!e) return fail('Écriture introuvable.', 404);
    if (isClosed(e.date)) return fail(CLOSED, 409);
    ledger.entries = ledger.entries.filter((x) => x.id !== id);
    return {};
  }

  if (resource === 'deposits' && method === 'POST' && !id) {
    const bad = checkDated();
    if (bad) return bad;
    const booking = db.bookings.find((b) => b.id === body.bookingId);
    if (!booking) return fail('Dossier introuvable.', 404);
    if (ledger.deposits.some((d) => d.bookingId === booking.id)) return fail('Caution déjà enregistrée pour ce dossier.', 409);
    ledger.deposits.push({
      id: newId(), bookingId: booking.id, ...clientOf(booking), ...carOf(booking),
      amount: booking.car.depositAmount, receivedOn: date, receivedBy: by,
      returnedOn: null, returnedBy: '', retained: 0, reason: '',
    });
    return {};
  }

  // Restitution de la caution, avec une retenue éventuelle (comptée dans le CA de la semaine)
  if (resource === 'deposits' && method === 'PATCH') {
    const d = ledger.deposits.find((x) => x.id === id);
    if (!d) return fail('Caution introuvable.', 404);
    if (d.returnedOn) return fail('Cette caution a déjà été rendue.', 409);
    const bad = checkDated();
    if (bad) return bad;
    if (date < d.receivedOn) return fail('La caution ne peut pas être rendue avant d’avoir été reçue.');
    const retained = amountOf(body.retained ?? 0, 0);
    if (retained === null || retained > d.amount) return fail('La retenue ne peut pas dépasser la caution.');
    const reason = cleanStr(body.reason, 200);
    if (retained > 0 && !reason) return fail('Indiquez le motif de la retenue.');
    if (retained > 0 && isClosed(date)) return fail(CLOSED, 409);
    Object.assign(d, { returnedOn: date, returnedBy: by, retained, reason });
    return {};
  }

  // Revient d'une étape : rendue → en main, puis en main → non reçue
  if (resource === 'deposits' && method === 'DELETE') {
    const d = ledger.deposits.find((x) => x.id === id);
    if (!d) return fail('Caution introuvable.', 404);
    if (d.returnedOn) {
      if (d.retained > 0 && isClosed(d.returnedOn)) return fail(CLOSED, 409);
      Object.assign(d, { returnedOn: null, returnedBy: '', retained: 0, reason: '' });
    } else {
      ledger.deposits = ledger.deposits.filter((x) => x.id !== id);
    }
    return {};
  }

  // Versement à un propriétaire ou des taxes. Le client envoie les paiements qu'il a vus :
  // un paiement arrivé entre-temps n'est pas marqué comme versé.
  if (resource === 'payouts' && method === 'POST' && !id) {
    const bad = checkDated();
    if (bad) return bad;
    const group = buildOutstanding(ledger).find((g) => g.key === body.key);
    const ids = Array.isArray(body.paymentIds) ? [...new Set(body.paymentIds)] : [];
    if (!group || ids.length === 0 || !ids.every((x) => group.paymentIds.includes(x))) {
      return fail('Ce versement a changé. Rechargez la page.', 409);
    }
    if (isClosed(date)) return fail(CLOSED, 409);
    const amount = ledger.payments.filter((p) => ids.includes(p.id)).reduce((sum, p) => sum + p[group.kind], 0);
    ledger.payouts.push({ id: newId(), kind: group.kind, name: group.name, amount, paymentIds: ids, date, by });
    return {};
  }

  if (resource === 'payouts' && method === 'DELETE') {
    const payout = ledger.payouts.find((p) => p.id === id);
    if (!payout) return fail('Versement introuvable.', 404);
    if (isClosed(payout.date)) return fail(CLOSED, 409);
    ledger.payouts = ledger.payouts.filter((p) => p.id !== id);
    return {};
  }

  // Clôture : plus aucune écriture ne peut être datée de cette semaine
  if (resource === 'weeks' && method === 'PUT') {
    if (!isDay(String(id)) || mondayOf(id) !== id) return fail('Semaine invalide.');
    if (id >= mondayOf(today)) return fail('Une semaine se clôture une fois terminée.');
    const bad = checkSigned();
    if (bad) return bad;
    if (body.closed === true) ledger.closedWeeks[id] ??= { by, at: now.toISOString() };
    else if (body.closed === false) delete ledger.closedWeeks[id];
    else return fail('Valeur invalide.');
    return {};
  }

  return fail('Route introuvable.', 404);
}
