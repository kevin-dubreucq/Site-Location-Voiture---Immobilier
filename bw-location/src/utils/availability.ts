// Dates déjà prises d'un véhicule. Marge et règle de chevauchement identiques à server/availability.mjs :
// garder les deux identiques. Le serveur revérifie toujours à l'enregistrement.
import type { Booking, BusyPeriod } from '../types';

const TURNAROUND_MS = 60 * 60 * 1000;
/** Véhicules par demande, au maximum. */
export const MAX_CARS_PER_REQUEST = 4;
const DAY_MS = 24 * 60 * 60 * 1000;
const wallMs = (wall: string) => Date.parse(`${wall}:00Z`);

const overlaps = (a: BusyPeriod, b: BusyPeriod) =>
  wallMs(a.from) < wallMs(b.to) + TURNAROUND_MS && wallMs(b.from) < wallMs(a.to) + TURNAROUND_MS;

export const findConflict = (busy: BusyPeriod[], wanted: BusyPeriod) => busy.find((p) => overlaps(p, wanted));

export const shiftDate = (date: string, days: number) => new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);

const shiftPeriod = ({ from, to }: BusyPeriod, days: number): BusyPeriod => ({
  from: shiftDate(from.slice(0, 10), days) + from.slice(10),
  to: shiftDate(to.slice(0, 10), days) + to.slice(10),
});

/** Nombre de jours à décaler pour trouver la même durée, aux mêmes heures, sur un créneau libre. */
export const daysUntilFree = (busy: BusyPeriod[], wanted: BusyPeriod) => {
  for (let days = 1; days <= 365; days++) {
    if (!findConflict(busy, shiftPeriod(wanted, days))) return days;
  }
  return null;
};

/** Heures proposées, jour et nuit : 00:00, 01:00… 23:00 */
export const HOURS = Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, '0')}:00`);

/** Journée sans aucun départ possible, de minuit à 23 h. */
export const isDayTaken = (busy: BusyPeriod[], date: string) =>
  busy.some((p) => wallMs(p.from) - TURNAROUND_MS < wallMs(`${date}T00:00`) && wallMs(p.to) + TURNAROUND_MS > wallMs(`${date}T23:00`));

const parisClock = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris', dateStyle: 'short', timeStyle: 'short' });
/** Heure de Paris : AAAA-MM-JJTHH:MM */
export const parisNow = () => parisClock.format(new Date()).replace(' ', 'T');

/** Premier départ possible : la prochaine heure pleine, à l'heure de Paris. */
export const firstPickup = () => {
  const next = new Date(wallMs(parisNow().slice(0, 13) + ':00') + 60 * 60 * 1000).toISOString();
  return { date: next.slice(0, 10), time: next.slice(11, 16) };
};

/** Heures de départ encore possibles ce jour-là. */
export const pickupHours = (date: string) => {
  const first = firstPickup();
  return date === first.date ? HOURS.filter((h) => h >= first.time) : HOURS;
};

/** Nombre de jours (avec décimales) entre un jour à 00:00 et une heure « murale ». */
export const daysFrom = (date: string, wall: string) => (wallMs(wall) - wallMs(`${date}T00:00`)) / DAY_MS;

/** Retard d'un véhicule pas encore rendu, en texte (« 3 h », « 2 j 5 h »), ou null. */
export const lateLabel = (b: Pick<Booking, 'status' | 'returnDate' | 'returnTime'>, now = parisNow()) => {
  const minutes = b.status === 'clés_remises' ? (wallMs(now) - wallMs(`${b.returnDate}T${b.returnTime}`)) / 60_000 : 0;
  if (minutes <= 0) return null;
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (days === 0) return `${hours} h`;
  return hours % 24 === 0 ? `${days} j` : `${days} j ${hours % 24} h`;
};

export const formatWall = (wall: string) => `${wall.slice(8, 10)}/${wall.slice(5, 7)} à ${wall.slice(11, 16)}`;
