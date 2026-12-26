import { DEPOSIT_AMOUNT } from '../data/deposit';
import { RENTAL_OPTIONS, computeOptionsPrice, optionPrice, selectedOptionLabels } from '../data/rentalOptions';
import type { Booking, PaymentMethod } from '../types';
import { bookingDurationLabel, bookingCarPrice } from './pricing';

// Contenu du reçu, commun à la fenêtre (BookingConfirmationModal) et au PDF (receiptPdf)

// Le reçu dit où en est vraiment le dossier : une demande n'est confirmée qu'après l'appel de l'équipe
export const RECEIPT_STATES: Record<Booking['status'], { badge: string; title: (name: string) => string; text: string }> = {
  en_attente: {
    badge: 'DEMANDE ENVOYÉE',
    title: (name) => `Merci ${name} !`,
    text: 'Votre demande est bien reçue, elle reste à valider. Nous vous gardons ces dates 3 jours, le temps de vous appeler pour confirmer et fixer le lieu de retrait.',
  },
  'confirmée': {
    badge: 'RÉSERVATION CONFIRMÉE',
    title: (name) => `C’est confirmé, ${name} !`,
    text: 'Le véhicule est réservé à votre nom. Présentez ce reçu pour récupérer les clés et régler sur place.',
  },
  'clés_remises': {
    badge: 'LOCATION EN COURS',
    title: (name) => `Bonne route, ${name} !`,
    text: 'Les clés vous ont été remises. Pensez à la date et à l’heure de restitution ci-dessous.',
  },
  'terminée': {
    badge: 'LOCATION TERMINÉE',
    title: (name) => `Merci ${name} !`,
    text: 'Le véhicule a été restitué. Vous pouvez laisser un avis depuis « Mes réservations ».',
  },
  'annulée': {
    badge: 'RÉSERVATION ANNULÉE',
    title: () => 'Réservation annulée',
    text: 'Ce reçu n’est plus valable. Aucun montant n’est dû.',
  },
};

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  cash_los_santos: 'Espèces',
  maze_bank: 'Virement',
  facture_entreprise: 'Facture entreprise',
};

const formatDate = (date: string) => date.split('-').reverse().join('/');

/** AAAA-MM-JJ + HH:MM → « 28/12/2026 à 10:00 » */
export const formatDateTime = (date: string, time: string) => `${formatDate(date)} à ${time}`;

/** Retour prévu au départ, si la location a été prolongée. */
export const extensionNote = (b: Booking) => {
  if (!b.originalReturn) return null;
  const [date, time] = b.originalReturn.split('T');
  return `Prolongée (retour initial : ${formatDateTime(date, time)})`;
};

/** Encore à venir : le client doit présenter son reçu et ses documents. */
export const isUpcoming = (b: Booking) => b.status === 'en_attente' || b.status === 'confirmée';

/** Règle rappelée sur le reçu tant que la location n'est ni terminée ni annulée. */
export const NO_REFUND = 'Une fois les clés remises, la location n’est plus annulable ni remboursable, même si le véhicule est rendu plus tôt.';
export const showNoRefund = (b: Booking) => isUpcoming(b) || b.status === 'clés_remises';

export const receiptDeposit = (b: Booking) => b.car.depositAmount || DEPOSIT_AMOUNT;

/** Paiement et caution, sous le total. Un dossier annulé ne montre que l'argent vraiment reçu ou rendu. */
export function settlementLines(b: Booking): { label: string; amount: number }[] {
  const lines: { label: string; amount: number }[] = [];
  const cancelled = b.status === 'annulée';
  const s = b.settlement;
  if (s && s.paid > 0 && s.paidOn) {
    const how = b.paidWith ? ` ${b.paidWith === 'cash_los_santos' ? 'en' : 'par'} ${PAYMENT_LABELS[b.paidWith].toLowerCase()}` : '';
    const partial = s.remaining > 0 && !cancelled;
    lines.push({ label: `${partial ? 'Payé en partie, dernier paiement' : 'Payé'} le ${formatDate(s.paidOn)}${how}`, amount: s.paid });
  }
  if (s && s.remaining > 0 && !cancelled && b.status !== 'en_attente') lines.push({ label: 'Reste à payer', amount: s.remaining });
  if (s && s.refunded > 0) lines.push({ label: 'Remboursé', amount: s.refunded });

  const deposit = s?.deposit;
  if (!deposit) {
    if (!cancelled) lines.push({ label: 'Caution, en plus du total', amount: receiptDeposit(b) });
    return lines;
  }
  lines.push({ label: `Caution reçue le ${formatDate(deposit.receivedOn)}`, amount: deposit.amount });
  if (deposit.returnedOn) {
    const returned = deposit.amount - deposit.retained;
    if (returned > 0) lines.push({ label: `Caution rendue le ${formatDate(deposit.returnedOn)}`, amount: returned });
    if (deposit.retained > 0) lines.push({ label: `Retenue sur la caution le ${formatDate(deposit.returnedOn)}`, amount: deposit.retained });
  }
  return lines;
}

export interface PriceLine {
  label: string;
  amount: number | null; // null : prix non détaillé
}

/** Détail du prix. Le total enregistré fait foi : s'il ne tombe pas juste (ancienne grille), aucun prix par ligne. */
export function priceLines(b: Booking): PriceLine[] {
  const rental = bookingCarPrice(b);
  const exact = rental + computeOptionsPrice(b.options || {}, b.days) === b.totalEstimatedPrice;
  const rentalLabel = `Location, ${bookingDurationLabel(b)}`;
  if (!exact) return [rentalLabel, ...selectedOptionLabels(b.options)].map((label) => ({ label, amount: null }));
  return [
    { label: rentalLabel, amount: rental },
    ...RENTAL_OPTIONS.filter((o) => b.options?.[o.key]).map((o) => ({ label: o.label, amount: optionPrice(o, b.days) })),
  ];
}
