// Tarifs calculés d'un véhicule de particulier, d'après la grille de la flotte.
// Mêmes règles que server/pricing.mjs : garder les deux identiques. Le serveur recalcule toujours.
import { TuningSpecs } from '../types';

export type PricingMode = 'manual' | 'day' | 'new';

const DAYS_PER_WEEK = 4.5; // jour = semaine ÷ 4,5
const WEEKS_PER_MONTH = 2.8; // mois = 2,8 × semaine
const MIN_WEEK = 3500; // tarif plancher de la grille

// Coût de la préparation, en multiple du prix neuf, par niveau (1 = origine, 5 = maximum).
// « Full perf » (moteur max, freins 3, transmission 3, turbo) = 3,5 × le prix neuf.
const TUNING_COST = {
  engineLevel: [0, 0.65, 0.85, 1.1, 1.3],
  brakesLevel: [0, 0.3, 0.6, 0.6, 0.6],
  transmissionLevel: [0, 0.35, 0.7, 0.7, 0.7],
  suspensionLevel: [0, 0.2, 0.35, 0.45, 0.5],
};
const TURBO_COST = 0.9;

// Tarif semaine par tranches [plafond, taux], calé sur les 107 véhicules de la flotte
const WEEK_BASE = 500;
const PRICE_BANDS: [number, number][] = [[50_000, 0.235], [150_000, 0.18], [250_000, 0.14], [Infinity, 0.052]];
const TUNING_BANDS: [number, number][] = [[100_000, 0.1], [Infinity, 0.035]];

// Catégories remisées dans la grille. `tuning` : la remise porte aussi sur la préparation.
const DISCOUNTS: Record<string, { rate: number; tuning?: boolean }> = {
  'Tout-terrain / 4x4': { rate: 0.6 },
  SUV: { rate: 0.75 },
  Van: { rate: 0.8 },
  Utilitaire: { rate: 0.76 },
  'Camion / Poids lourd': { rate: 0.64, tuning: true },
  'Bus / Transport': { rate: 0.58, tuning: true },
  Remorque: { rate: 0.64, tuning: true },
};
const COLLECTOR_RATE = 1.1; // + 10 % pour les séries de collection
const COLLECTOR_COLLECTIONS = ['Cars', 'Fast & Furious'];

function byBands(value: number, bands: [number, number][]): number {
  let total = 0;
  let floor = 0;
  for (const [ceiling, rate] of bands) {
    if (value <= floor) break;
    total += (Math.min(value, ceiling) - floor) * rate;
    floor = ceiling;
  }
  return total;
}

// Arrondi à 500 comme la grille, plus fin sous le tarif plancher pour ne jamais tomber à zéro
function roundRate(value: number): number {
  const step = value >= 3000 ? 500 : value >= 300 ? 50 : 5;
  return Math.max(step, Math.round(value / step) * step);
}

const monthFromWeek = (week: number) => roundRate(week * WEEKS_PER_MONTH);

export function ratesFromDay(pricePerDay: number) {
  const pricePerWeek = roundRate(pricePerDay * DAYS_PER_WEEK);
  return { pricePerDay, pricePerWeek, pricePerMonth: monthFromWeek(pricePerWeek) };
}

export function tuningCost(newPrice: number, tuning: TuningSpecs) {
  let factor = tuning.turbo ? TURBO_COST : 0;
  for (const key of Object.keys(TUNING_COST) as (keyof typeof TUNING_COST)[]) factor += TUNING_COST[key][tuning[key] - 1] ?? 0;
  return Math.round(newPrice * factor);
}

export function ratesFromNewPrice(newPrice: number, { tuning, category, collection }: { tuning: TuningSpecs; category: string; collection: string }) {
  const discount = DISCOUNTS[category];
  const rate = discount?.rate ?? 1;
  const base = (WEEK_BASE + byBands(newPrice, PRICE_BANDS)) * rate;
  const extra = byBands(tuningCost(newPrice, tuning), TUNING_BANDS) * (discount?.tuning ? rate : 1);
  const collector = category === 'Collection' || COLLECTOR_COLLECTIONS.includes(collection) ? COLLECTOR_RATE : 1;
  const pricePerWeek = roundRate(Math.max(MIN_WEEK, (base + extra) * collector));
  return {
    pricePerDay: Math.round(pricePerWeek / DAYS_PER_WEEK / 100) * 100,
    pricePerWeek,
    pricePerMonth: monthFromWeek(pricePerWeek),
  };
}
