// Comptabilité par semaine (lundi → dimanche).
// - Ce qui est dû se recalcule à partir des dossiers : la location se paie en une fois, au départ.
//   Une fois les clés remises, le prix entier reste dû, même si le véhicule est rendu plus tôt.
// - Ce qui est payé est écrit dans db.accounting, avec une copie du client et du véhicule : supprimer
//   un dossier ou changer son statut ne modifie jamais une semaine passée.
// Le CA d'une semaine = l'argent reçu cette semaine-là (date du paiement), pas la date prévue.
import crypto from 'crypto';
import { ownerKey } from './externalListings.mjs';
import { cleanStr } from './security.mjs';

const DAY_MS = 24 * 60 * 60 * 1000;
// Mêmes valeurs que PAYMENT_LABELS (src/utils/receipt.ts)
const PAYMENT_METHODS = { cash_los_santos: 'espèces', maze_bank: 'virement', facture_entreprise: 'facture entreprise' };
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
  prime: { expense: true },
  salaire: { expense: true },
  reparation: { expense: true },
  achat: { expense: true },
  autre: { expense: true },
};
// Commission de l'employé qui encaisse une location, prise sur la part de B & W (après taxes et part du propriétaire).
// Le montant est enregistré avec le paiement : changer ce taux ne modifie pas les commissions passées.
const COMMISSION_RATE = 0.7;
const MAX_ENTRY = 1_000_000_000;

export function emptyLedger() {
  return { payments: [], entries: [], deposits: [], payouts: [], closedWeeks: {}, discounts: {}, lateAlerts: {}, weekReports: {} };
}

const clientOf = (booking) => ({
  client: `${booking.driver.firstName} ${booking.driver.lastName}`,
  phone: booking.driver.phone || '',
  clientKey: booking.discord ? `discord:${booking.discord.id}` : String(booking.driver.email || booking.id).toLowerCase(),
});
const carOf = (booking) => ({ carId: booking.car.id, carName: booking.car.name });

// Remise sur un dossier : booking.discount (en $) baisse ce qu'il reste à payer.
// totalEstimatedPrice reste le prix avant remise. Chaque paiement garde la part de remise qu'il a déjà déduite.
// Le motif et l'employé restent dans db.accounting.discounts : le client reçoit son dossier, pas la comptabilité.
const usedDiscount = (ledger, bookingId) =>
  ledger.payments.filter((p) => p.bookingId === bookingId).reduce((sum, p) => sum + (p.discount || 0), 0);

// Ce qu'il reste à payer sur un dossier, au prix avant remise. null si tout est payé.
// Les dossiers d'avant le 26/12/2026 ont pu être payés en partie, à la semaine : le solde est alors dû en une fois.
// number : différent de ceux déjà payés, pour refuser un paiement enregistré deux fois.
function openBalance(booking, ledger) {
  const paid = ledger.payments.filter((p) => p.bookingId === booking.id);
  const left = (total, paidOf) => Math.max(0, total - paid.reduce((sum, p) => sum + paidOf(p), 0));
  const amount = left(booking.totalEstimatedPrice, (p) => p.amount + (p.discount || 0));
  if (amount === 0) return null;
  const taxes = left(booking.split?.taxes || 0, (p) => p.taxes);
  const owner = left(booking.split?.owner || 0, (p) => p.owner);
  return { number: Math.max(0, ...paid.map((p) => p.number)) + 1, dueDate: booking.pickupDate, amount, taxes, owner, bw: amount - taxes - owner };
}

// Même chose, remise déduite
function discountedBalance(booking, ledger) {
  const p = openBalance(booking, ledger);
  if (!p) return null;
  // Prise sur la part de B & W seulement : les taxes et la part du propriétaire ne baissent pas
  const discount = Math.min(p.bw, Math.max(0, (booking.discount || 0) - usedDiscount(ledger, booking.id)));
  return p.amount === discount ? null : { ...p, discount, amount: p.amount - discount, bw: p.bw - discount };
}

// Ce que le client voit sur son reçu : montants et dates seulement, jamais l'employé ni le motif d'une retenue
export function settlementOf(booking, ledger) {
  const payments = ledger.payments.filter((p) => p.bookingId === booking.id);
  const deposit = ledger.deposits.find((d) => d.bookingId === booking.id);
  return {
    paid: payments.reduce((sum, p) => sum + p.amount, 0),
    paidOn: payments.map((p) => p.date).sort().at(-1) ?? null,
    remaining: discountedBalance(booking, ledger)?.amount ?? 0,
    refunded: ledger.entries.filter((e) => e.bookingId === booking.id && e.kind === 'remboursement').reduce((sum, e) => sum + e.amount, 0),
    deposit: deposit
      ? { amount: deposit.amount, receivedOn: deposit.receivedOn, returnedOn: deposit.returnedOn, retained: deposit.retained }
      : null,
  };
}

// Paiement attendu d'un dossier, remise déduite. state : late (en retard), due (à encaisser), keys (clés non remises)
function unpaidPayment(booking, ledger, today) {
  if (booking.status === 'en_attente') return null;
  const pickedUp = Boolean(booking.keysAt) || PICKED_UP.includes(booking.status);
  if (booking.status === 'annulée' && !pickedUp) return null;
  const p = discountedBalance(booking, ledger);
  if (!p) return null;
  return {
    ...p,
    bookingId: booking.id,
    ...clientOf(booking),
    ...carOf(booking),
    external: Boolean(booking.car.external),
    week: mondayOf(p.dueDate),
    state: !pickedUp ? 'keys' : p.dueDate < today ? 'late' : 'due',
  };
}

const payoutOf = (ledger, kind, paymentId) => ledger.payouts.find((p) => p.kind === kind && p.paymentIds.includes(paymentId));

// count n'existe que sur les paiements à la semaine enregistrés avant le 26/12/2026
const paymentLabel = (p) => (p.count > 1 ? `Semaine ${p.number} sur ${p.count}` : p.number > 1 ? 'Solde de la location' : 'Location');

// Toutes les écritures datées, dans un seul format (affichage et export)
function buildJournal(ledger) {
  const rows = [];
  for (const p of ledger.payments) {
    rows.push({
      id: p.id, type: 'paiement', sector: 'vehicules', date: p.date, amount: p.amount, taxes: p.taxes, owner: p.owner, bw: p.bw, commission: p.commission || 0,
      bookingId: p.bookingId, client: p.client, carId: p.carId, carName: p.carName, by: p.by,
      label: `${paymentLabel(p)}${p.method ? `, ${PAYMENT_METHODS[p.method]}` : ''}${p.discount ? `, remise de ${p.discount} $ déduite` : ''}`,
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
const emptyTotals = () => ({ ca: 0, caVehicles: 0, caProperty: 0, payments: 0, adjustments: 0, expenses: 0, taxes: 0, owner: 0, commissions: 0, bonuses: 0, profit: 0 });
function addToTotals(t, row) {
  if (row.expense) {
    t.expenses -= row.amount;
    if (row.type === 'prime') t.bonuses -= row.amount;
  } else {
    t.ca += row.amount;
    t[row.sector === 'immobilier' ? 'caProperty' : 'caVehicles'] += row.amount;
    t[['paiement', 'loyer', 'vente'].includes(row.type) ? 'payments' : 'adjustments'] += row.amount;
  }
  t.taxes += row.taxes;
  t.owner += row.owner;
  t.commissions += row.commission || 0;
  t.profit += row.bw - (row.commission || 0); // CA − taxes − part des propriétaires − commissions − dépenses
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

// Locations encaissées par employé. Les paiements d'avant les commissions gardent le nom tapé à la main, sans commission.
function rankEmployees(journal) {
  const employees = new Map();
  for (const r of journal) {
    if (r.type !== 'paiement') continue;
    if (!employees.has(r.by)) employees.set(r.by, { name: r.by, amount: 0, payments: 0, commission: 0 });
    const e = employees.get(r.by);
    e.amount += r.amount;
    e.payments += 1;
    e.commission += r.commission;
  }
  return [...employees.values()].sort((a, b) => b.amount - a.amount);
}

// À reverser : une ligne par propriétaire, une par employé (commissions), plus une pour les taxes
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
    if (p.commission > 0 && !payoutOf(ledger, 'commission', p.id)) {
      add(`commission:${p.by}`, { kind: 'commission', name: p.by, phone: '' }, p, p.commission);
    }
    if (p.taxes > 0 && !payoutOf(ledger, 'taxes', p.id)) add('taxes', { kind: 'taxes', name: 'Taxes', phone: '' }, p, p.taxes);
  }
  return [...groups.values()];
}

export function buildAccounting(db, now = new Date()) {
  const ledger = db.accounting;
  const today = dayOf(now);
  const journal = buildJournal(ledger);
  const unpaid = db.bookings
    .map((b) => unpaidPayment(b, ledger, today))
    .filter(Boolean)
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
    weeks: [...weeks.values()]
      .sort((a, b) => a.start.localeCompare(b.start))
      .map((w) => ({ ...w, employees: rankEmployees(journal.filter((r) => r.week === w.start)) })),
    months: [...months.values()]
      .sort((a, b) => b.month.localeCompare(a.month))
      .map(({ rows, ...m }) => ({ ...m, vehicles: rankVehicles(rows), employees: rankEmployees(rows) })),
    vehicles: rankVehicles(journal),
    employees: rankEmployees(journal),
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

// Paiements en retard dont l'équipe n'a pas encore été prévenue. lateAlerts : dossier → numéro du paiement signalé
export const newLatePayments = (db, now = new Date()) =>
  buildAccounting(db, now).unpaid.filter((p) => p.state === 'late' && db.accounting.lateAlerts[p.bookingId] !== p.number);

const fail = (error, status = 400) => ({ error, status });
const newId = () => crypto.randomBytes(8).toString('hex');

// Écritures de l'admin : modifie db.accounting, ou renvoie { error, status } sans rien changer.
// path = morceaux de l'adresse après /api/admin/accounting/
// Un dossier qui a une écriture ne doit pas disparaître : on ne saurait plus à qui elle correspond
export function hasLedgerEntry(ledger, bookingId) {
  return [ledger.payments, ledger.entries, ledger.deposits].some((list) => list.some((x) => x.bookingId === bookingId));
}

// by = compte admin connecté : il signe chaque écriture, le navigateur ne peut pas en choisir un autre
export function applyAccounting(db, method, path, body, by, now = new Date()) {
  const ledger = db.accounting;
  const today = dayOf(now);
  const [resource, id] = path;
  const isClosed = (day) => Boolean(ledger.closedWeeks[mondayOf(day)]);
  const CLOSED = 'Cette semaine est clôturée. Choisissez une autre date ou rouvrez la semaine.';

  // Toute création porte une date passée ou du jour
  const date = cleanStr(body?.date, 10);
  const checkDated = () => {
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
    const { method: paidWith } = body;
    if (!Object.hasOwn(PAYMENT_METHODS, String(paidWith))) return fail('Choisissez le moyen de paiement.');
    const items = Array.isArray(body.items) ? body.items.slice(0, 200) : [];
    if (items.length === 0) return fail('Aucun paiement choisi.');
    const added = [];
    for (const item of items) {
      const booking = db.bookings.find((b) => b.id === item?.bookingId);
      const p = booking && !added.some((x) => x.bookingId === booking.id) && unpaidPayment(booking, ledger, today);
      if (!p || p.number !== item.number) return fail('Ce paiement n’est plus à encaisser. Rechargez la page.', 409);
      const listing = booking.car.external && db.externalListings.find((l) => l.car.id === booking.car.id);
      added.push({
        id: newId(), bookingId: booking.id, number: p.number, dueDate: p.dueDate,
        amount: p.amount, taxes: p.taxes, owner: p.owner, bw: p.bw, commission: Math.round(p.bw * COMMISSION_RATE), ...(p.discount > 0 && { discount: p.discount }),
        ...clientOf(booking), ...carOf(booking), date, by, at: now.toISOString(), method: paidWith,
        ...(p.owner > 0 && {
          ownerKey: listing ? ownerKey(listing.owner) : booking.car.id,
          ownerName: listing ? `${listing.owner.firstName} ${listing.owner.lastName}` : `Propriétaire de ${booking.car.name} (fiche supprimée)`,
          ownerPhone: listing ? listing.owner.phone : '',
        }),
      });
    }
    ledger.payments.push(...added);
    // Copié sur le dossier : le client le voit sur son reçu
    for (const { bookingId } of added) db.bookings.find((b) => b.id === bookingId).paidWith = paidWith;
    return {};
  }

  if (resource === 'payments' && method === 'DELETE') {
    const p = ledger.payments.find((x) => x.id === id);
    if (!p) return fail('Paiement introuvable.', 404);
    if (isClosed(p.date)) return fail(CLOSED, 409);
    if (['owner', 'taxes', 'commission'].some((kind) => payoutOf(ledger, kind, id))) {
      return fail('Une part de ce paiement a déjà été versée. Annulez d’abord ce versement.', 409);
    }
    ledger.payments = ledger.payments.filter((x) => x.id !== id);
    const booking = db.bookings.find((b) => b.id === p.bookingId);
    if (booking) {
      booking.paidWith = ledger.payments.filter((x) => x.bookingId === booking.id).at(-1)?.method;
      if (!booking.paidWith) delete booking.paidWith;
    }
    return {};
  }

  // Remise sur ce qu'il reste à payer d'un dossier, en $ ou en % du prix. 0 la retire.
  if (resource === 'discounts' && method === 'PUT') {
    const booking = db.bookings.find((b) => b.id === id);
    if (!booking) return fail('Dossier introuvable.', 404);
    if (booking.status === 'annulée') return fail('Ce dossier est annulé.', 409);
    const percent = body.unit === 'percent';
    if (!percent && body.unit !== 'dollars') return fail('Choisissez une remise en $ ou en %.');
    const value = percent ? Number(body.value) : amountOf(body.value, 0);
    if (value === null || !Number.isFinite(value) || value < 0 || (percent && value > 100)) return fail('Montant de la remise invalide.');
    const amount = percent ? Math.round((booking.totalEstimatedPrice * value) / 100) : value;
    const used = usedDiscount(ledger, id);
    const open = openBalance(booking, ledger)?.bw ?? 0;
    if (amount < used) return fail(`${used} $ de remise sont déjà déduits d’un paiement reçu. Annulez d’abord ce paiement.`, 409);
    if (amount > used && open === 0) return fail('Ce dossier est déjà payé. Utilisez un remboursement.', 409);
    if (amount > used + open) return fail(`La remise ne peut pas dépasser ${used + open} $, ${booking.split ? 'la part de B & W sur ce véhicule de particulier' : 'ce qu’il reste à payer'}.`);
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

  // Versement à un propriétaire, à un employé ou des taxes. Le client envoie les paiements qu'il a vus :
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
    if (body.closed === true) ledger.closedWeeks[id] ??= { by, at: now.toISOString() };
    else if (body.closed === false) delete ledger.closedWeeks[id];
    else return fail('Valeur invalide.');
    return {};
  }

  return fail('Route introuvable.', 404);
}
