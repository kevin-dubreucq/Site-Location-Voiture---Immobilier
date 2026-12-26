import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { BusyPeriod } from '../types';
import { isDayTaken, shiftDate } from '../utils/availability';

interface AvailabilityCalendarProps {
  busy: BusyPeriod[];
  today: string; // AAAA-MM-JJ
  pickupDate: string;
  returnDate: string;
  onPickDay: (date: string) => void;
}

const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const monthOf = (date: string) => date.slice(0, 7);

/** Mois affiché avec les jours déjà pris grisés. Toucher un jour libre change la date de départ. */
export const AvailabilityCalendar: React.FC<AvailabilityCalendarProps> = ({ busy, today, pickupDate, returnDate, onPickDay }) => {
  const [month, setMonth] = useState(monthOf(pickupDate));
  // Une date choisie ailleurs (champ, créneau proposé) ramène le calendrier sur son mois
  const [shownFor, setShownFor] = useState(pickupDate);
  if (shownFor !== pickupDate) {
    setShownFor(pickupDate);
    setMonth(monthOf(pickupDate));
  }

  const first = `${month}-01`;
  const title = new Date(`${first}T00:00:00Z`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const offset = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7;
  const days: string[] = [];
  for (let d = first; monthOf(d) === month; d = shiftDate(d, 1)) days.push(d);

  const arrow = 'w-11 h-11 sm:w-8 sm:h-8 rounded-lg border border-sand-300 flex items-center justify-center text-stone-600 enabled:hover:bg-sand-100 disabled:opacity-30 enabled:cursor-pointer';

  return (
    <div className="p-3.5 rounded-2xl border border-sand-200 bg-white">
      <div className="flex items-center justify-between mb-2">
        <button type="button" aria-label="Mois précédent" disabled={month <= monthOf(today)} onClick={() => setMonth(monthOf(shiftDate(first, -1)))} className={arrow}>
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="text-xs font-bold text-petrol-950 capitalize">{title}</span>
        <button type="button" aria-label="Mois suivant" onClick={() => setMonth(monthOf(shiftDate(first, 31)))} className={arrow}>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px]">
        {WEEKDAYS.map((d, i) => (
          <span key={i} className="text-stone-400 font-semibold py-1">{d}</span>
        ))}
        {Array.from({ length: offset }, (_, i) => <span key={`vide-${i}`} />)}
        {days.map((date) => {
          const past = date < today;
          const taken = !past && isDayTaken(busy, date);
          const selected = date >= pickupDate && date <= returnDate;
          return (
            <button
              key={date}
              type="button"
              disabled={past || taken}
              onClick={() => onPickDay(date)}
              aria-label={`${date.split('-').reverse().join('/')}${taken ? ', pas disponible' : ''}`}
              className={`h-9 max-sm:h-11 rounded-lg font-semibold ${
                taken
                  ? 'bg-stone-200 text-stone-400 line-through'
                  : past
                    ? 'text-stone-300'
                    : selected
                      ? 'bg-terracotta-500 text-white cursor-pointer'
                      : 'text-stone-700 hover:bg-sand-100 cursor-pointer'
              }`}
            >
              {Number(date.slice(8))}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-[11px] text-stone-500">Jours grisés et barrés : pas disponibles. Touchez un jour libre pour partir ce jour-là.</p>
    </div>
  );
};
