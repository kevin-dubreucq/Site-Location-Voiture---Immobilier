import type { BilledPeriods, Booking, Car, RateType } from '../types';
import { RATE_LABELS } from '../types';

/** Découpage le moins cher en mois, semaines et jours. Même calcul que server/pricing.mjs : garder les deux identiques. */
export function rentalPrice(car: Car, days: number): { billed: BilledPeriods; price: number } {
  const { pricePerDay, pricePerWeek, pricePerMonth } = car;
  let best = { billed: { mois: 0, semaine: 0, jour: days }, price: days * pricePerDay };
  for (let mois = 0; mois <= (pricePerMonth ? Math.ceil(days / 30) : 0); mois++) {
    const afterMonths = Math.max(0, days - mois * 30);
    for (let semaine = 0; semaine <= (pricePerWeek ? Math.ceil(afterMonths / 7) : 0); semaine++) {
      const jour = Math.max(0, afterMonths - semaine * 7);
      const price = mois * (pricePerMonth || 0) + semaine * (pricePerWeek || 0) + jour * pricePerDay;
      if (price < best.price) best = { billed: { mois, semaine, jour }, price };
    }
  }
  return best;
}

/** « 1 semaine + 3 jours », ou null si tout est au tarif jour. */
export function billedLabel(billed: BilledPeriods): string | null {
  if (!billed.mois && !billed.semaine) return null;
  return (['mois', 'semaine', 'jour'] as const).filter((t) => billed[t] > 0).map((t) => periodLabel(t, billed[t])).join(' + ');
}

/** « 10 jours (1 semaine + 3 jours) », « 5 jours (facturés 1 semaine) » */
export function durationLabel(days: number, billed: BilledPeriods): string {
  const base = periodLabel('jour', days);
  const label = billedLabel(billed);
  if (!label) return base;
  const exact = billed.mois * 30 + billed.semaine * 7 + billed.jour === days;
  return `${base} (${exact ? '' : 'facturés '}${label})`;
}

function computePeriods(rateType: RateType, days: number): number {
  return Math.max(1, Math.ceil(days / RATE_LABELS[rateType].days));
}

export function unitPrice(car: Car, rateType: RateType): number {
  if (rateType === 'semaine' && car.pricePerWeek) return car.pricePerWeek;
  if (rateType === 'mois' && car.pricePerMonth) return car.pricePerMonth;
  return car.pricePerDay * RATE_LABELS[rateType].days;
}

/** Prix du véhicule seul. Les dossiers d'avant la conversion automatique gardent leur calcul (formule choisie). */
export function bookingCarPrice(b: Booking): number {
  if (b.billed) return rentalPrice(b.car, b.days).price;
  const rateType = b.rateType || 'jour';
  return unitPrice(b.car, rateType) * computePeriods(rateType, b.days);
}

export function periodLabel(rateType: RateType, n: number): string {
  const l = RATE_LABELS[rateType];
  return `${n} ${n > 1 ? l.units : l.unit}`;
}

// Libellé de durée d'une réservation (les anciennes gardent leur formule)
export function bookingDurationLabel(b: Booking): string {
  if (b.billed) return durationLabel(b.days, b.billed);
  if (!b.rateType || b.rateType === 'jour') return `${b.days} jour${b.days > 1 ? 's' : ''}`;
  return `${periodLabel(b.rateType, b.periods || computePeriods(b.rateType, b.days))} (tarif au ${RATE_LABELS[b.rateType].unit})`;
}
