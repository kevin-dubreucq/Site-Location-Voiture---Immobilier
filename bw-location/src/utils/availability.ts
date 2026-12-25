// Dates déjà prises d'un véhicule. Marge et règle de chevauchement identiques à server/availability.mjs :
// garder les deux identiques. Le serveur revérifie toujours à l'enregistrement.
import type { BusyPeriod } from '../types';

const TURNAROUND_MS = 60 * 60 * 1000;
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

/** Journée sans aucun départ possible entre 8 h et 20 h. */
export const isDayTaken = (busy: BusyPeriod[], date: string) =>
  busy.some((p) => wallMs(p.from) - TURNAROUND_MS < wallMs(`${date}T08:00`) && wallMs(p.to) + TURNAROUND_MS > wallMs(`${date}T20:00`));

const parisClock = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris', dateStyle: 'short', timeStyle: 'short' });
/** Heure de Paris : AAAA-MM-JJTHH:MM */
export const parisNow = () => parisClock.format(new Date()).replace(' ', 'T');

/** Nombre de jours (avec décimales) entre un jour à 00:00 et une heure « murale ». */
export const daysFrom = (date: string, wall: string) => (wallMs(wall) - wallMs(`${date}T00:00`)) / DAY_MS;

export const formatWall = (wall: string) => `${wall.slice(8, 10)}/${wall.slice(5, 7)} à ${wall.slice(11, 16)}`;
