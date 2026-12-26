import React, { useState } from 'react';
import { Calendar, Search, Car as CarIcon, LayoutGrid } from 'lucide-react';
import { LOCATION_TBD_ID } from '../data/agencies';
import { CarCategory } from '../types';
import { HOURS, firstPickup, pickupHours } from '../utils/availability';

export interface TripSearch {
  pickupAgency: string;
  returnAgency: string;
  pickupDate: string;
  pickupTime: string;
  returnDate: string;
  returnTime: string;
  category: CarCategory;
}

const toIso = (dt: Date) =>
  `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;

const shift = (dateStr: string, delta: number) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  return toIso(dt);
};

/** Recherche par défaut : départ demain, retour le lendemain (le client peut allonger librement). */
export const defaultTripSearch = (): TripSearch => {
  const dep = new Date();
  dep.setDate(dep.getDate() + 1);
  const pickupDate = toIso(dep);
  const returnDate = shift(pickupDate, 1);
  return {
    pickupAgency: LOCATION_TBD_ID,
    returnAgency: LOCATION_TBD_ID,
    pickupDate,
    pickupTime: '10:00',
    returnDate,
    returnTime: '18:00',
    category: 'Toutes',
  };
};

/** Durée en jours, même calcul que la fenêtre de réservation. */
export const tripDays = (s: Pick<TripSearch, 'pickupDate' | 'pickupTime' | 'returnDate' | 'returnTime'>) => {
  const diff = new Date(`${s.returnDate}T${s.returnTime}Z`).getTime() - new Date(`${s.pickupDate}T${s.pickupTime}Z`).getTime();
  if (!(diff > 0)) return 1;
  return Math.max(1, Math.ceil(diff / 86400000));
};


export const formatDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
};

interface SearchFormProps {
  categories: string[];
  initial?: TripSearch;
  onSearch: (params: TripSearch) => void;
  onBrowseCatalog?: () => void;
  submitLabel?: string;
}

export const SearchForm: React.FC<SearchFormProps> = ({ categories, initial, onSearch, onBrowseCatalog, submitLabel = 'Afficher les véhicules' }) => {
  const start = initial ?? defaultTripSearch();
  const [pickupDate, setPickupDate] = useState(start.pickupDate);
  const [chosenPickupTime, setPickupTime] = useState(start.pickupTime);
  // Une heure déjà passée laisse la place à la première encore possible
  const pickupTimes = pickupHours(pickupDate);
  const pickupTime = pickupTimes.includes(chosenPickupTime) ? chosenPickupTime : pickupTimes[0];
  const [returnDate, setReturnDate] = useState(start.returnDate);
  const [returnTime, setReturnTime] = useState(start.returnTime);
  const [category, setCategory] = useState<CarCategory>(start.category);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch({
      pickupAgency: LOCATION_TBD_ID,
      returnAgency: LOCATION_TBD_ID,
      pickupDate,
      pickupTime,
      returnDate,
      returnTime,
      category,
    });
  };

  const box = 'relative bg-ink-950 border border-white/10 hover:border-white/20 focus-within:border-ember-500 rounded-md px-4 pt-3 pb-2.5 transition-colors';
  const label = 'flex items-center gap-1.5 text-[10px] font-semibold text-white/45 uppercase tracking-[0.16em] mb-1.5';
  const input = 'w-full min-w-0 bg-transparent text-white font-medium text-[15px] focus:outline-hidden cursor-pointer';
  const opt = 'bg-ink-900 text-white';
  const days = tripDays({ pickupDate, pickupTime, returnDate, returnTime });

  return (
    <form onSubmit={handleSubmit} className="dark-inputs">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] gap-2">
        <div className={box}>
          <label className={label} htmlFor="sf-pdate">
            <Calendar className="w-3 h-3 text-ember-500" />
            Départ
          </label>
          <div className="flex items-center gap-2">
            <input
              id="sf-pdate"
              type="date"
              value={pickupDate}
              min={firstPickup().date}
              onChange={(e) => {
                const v = e.target.value;
                if (!v) return;
                setPickupDate(v);
                if (returnDate <= v) setReturnDate(shift(v, 1));
              }}
              className={input}
            />
            <select value={pickupTime} onChange={(e) => setPickupTime(e.target.value)} className="bg-transparent text-white/70 text-sm font-mono focus:outline-hidden" aria-label="Heure de départ">
              {pickupTimes.map((t) => <option key={t} value={t} className={opt}>{t}</option>)}
            </select>
          </div>
        </div>

        <div className={box}>
          <label className={label} htmlFor="sf-rdate">
            <Calendar className="w-3 h-3 text-ember-500" />
            Retour
          </label>
          <div className="flex items-center gap-2">
            <input
              id="sf-rdate"
              type="date"
              value={returnDate}
              min={shift(pickupDate, 1)}
              onChange={(e) => e.target.value && setReturnDate(e.target.value)}
              className={input}
            />
            <select value={returnTime} onChange={(e) => setReturnTime(e.target.value)} className="bg-transparent text-white/70 text-sm font-mono focus:outline-hidden" aria-label="Heure de retour">
              {HOURS.map((t) => <option key={t} value={t} className={opt}>{t}</option>)}
            </select>
          </div>
        </div>

        <div className={box}>
          <label className={label} htmlFor="sf-cat">
            <CarIcon className="w-3 h-3 text-ember-500" />
            Type de véhicule
          </label>
          <select id="sf-cat" value={category} onChange={(e) => setCategory(e.target.value)} className={input}>
            <option value="Toutes" className={opt}>Tous les véhicules</option>
            {categories.map((c) => <option key={c} value={c} className={opt}>{c}</option>)}
          </select>
        </div>

        <button
          type="submit"
          className="min-h-[62px] px-7 rounded-md bg-ember-500 hover:bg-ember-400 text-ink-950 font-bold text-[15px] flex items-center justify-center gap-2 transition-colors cursor-pointer sm:col-span-2 lg:col-span-1"
        >
          <Search className="w-4 h-4" />
          {submitLabel}
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-[12px] text-white/45">
        <span>
          Durée : <span className="font-mono text-white/80">{days} jour{days > 1 ? 's' : ''}</span> · lieu de retrait à définir lors de l’appel avec notre équipe
        </span>
        {onBrowseCatalog && (
          <button type="button" onClick={onBrowseCatalog} className="max-sm:min-h-11 flex items-center gap-1.5 text-ember-400 hover:text-ember-300 font-semibold cursor-pointer">
            <LayoutGrid className="w-3.5 h-3.5" />
            Voir tout le catalogue sans dates
          </button>
        )}
      </div>
    </form>
  );
};
