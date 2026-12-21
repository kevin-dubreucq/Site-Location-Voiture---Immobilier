import type { Car, RateType } from '../types';
import { RATE_LABELS } from '../types';

// Même calcul que server/index.mjs (computePeriods / computeCarPrice) : garder les deux identiques
export function computePeriods(rateType: RateType, days: number): number {
  return Math.max(1, Math.ceil(days / RATE_LABELS[rateType].days));
}

export function unitPrice(car: Car, rateType: RateType): number {
  if (rateType === 'semaine' && car.pricePerWeek) return car.pricePerWeek;
  if (rateType === 'mois' && car.pricePerMonth) return car.pricePerMonth;
  return car.pricePerDay * RATE_LABELS[rateType].days;
}

export function computeCarPrice(car: Car, rateType: RateType, days: number): number {
  return unitPrice(car, rateType) * computePeriods(rateType, days);
}

export function periodLabel(rateType: RateType, n: number): string {
  const l = RATE_LABELS[rateType];
  return `${n} ${n > 1 ? l.units : l.unit}`;
}

// Libellé de durée d'une réservation (anciennes réservations : au jour)
export function bookingDurationLabel(b: { days: number; rateType?: RateType; periods?: number }): string {
  if (!b.rateType || b.rateType === 'jour') return `${b.days} jour${b.days > 1 ? 's' : ''}`;
  return `${periodLabel(b.rateType, b.periods || computePeriods(b.rateType, b.days))} (tarif au ${RATE_LABELS[b.rateType].unit})`;
}
