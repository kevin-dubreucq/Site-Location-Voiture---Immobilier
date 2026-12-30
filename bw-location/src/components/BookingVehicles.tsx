import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import type { BusyPeriod, Car } from '../types';
import { MAX_CARS_PER_REQUEST, findConflict } from '../utils/availability';
import { rentalPrice } from '../utils/pricing';
import { CarImage } from './ui/CarImage';

interface BookingVehiclesProps {
  selected: Car[];
  fleet: Car[];
  busyByCar: Record<string, BusyPeriod[]>;
  wanted: BusyPeriod;
  days: number;
  onChange: (cars: Car[]) => void;
}

const searchable = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Véhicules de la demande, et ajout d'autres véhicules libres aux mêmes dates
export const BookingVehicles: React.FC<BookingVehiclesProps> = ({ selected, fleet, busyByCar, wanted, days, onChange }) => {
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState('');
  const full = selected.length >= MAX_CARS_PER_REQUEST;
  const taken = (car: Car) => Boolean(findConflict(busyByCar[car.id] ?? [], wanted));

  const choices = adding
    ? fleet.filter(
        (car) =>
          car.available &&
          !selected.some((s) => s.id === car.id) &&
          !taken(car) &&
          searchable(`${car.name} ${car.brand} ${car.category}`).includes(searchable(query.trim())),
      )
    : [];

  const add = (car: Car) => {
    onChange([...selected, car]);
    setAdding(false);
    setQuery('');
  };

  return (
    <div className="space-y-2.5">
      <ul className="space-y-2">
        {selected.map((car) => (
          <li key={car.id} className="flex items-center gap-4 bg-sand-100/70 p-3.5 rounded-2xl border border-sand-200">
            <CarImage src={car.image} alt={car.name} className="w-20 h-14 rounded-xl shrink-0" />
            <div className="text-xs min-w-0 flex-1">
              <span className="font-bold text-petrol-950 text-sm">{car.name}</span>
              <div className="text-stone-500">{car.fuelType}{car.seats !== null && ` • ${car.seats} places`}</div>
              <div className="text-[10px] text-terracotta-800 font-mono font-bold mt-0.5">
                Config GTA : Moteur Nv.{car.tuning?.engineLevel || 3} • Trans. Nv.{car.tuning?.transmissionLevel || 3} • Freins Nv.{car.tuning?.brakesLevel || 3} • Susp. Nv.{car.tuning?.suspensionLevel || 3}
              </div>
              <div className="text-terracotta-700 font-semibold">
                {car.pricePerDay} $ / jour
                {car.pricePerWeek ? <> • <span className="whitespace-nowrap">{car.pricePerWeek} $ / semaine</span></> : ''}
                {car.pricePerMonth ? <> • <span className="whitespace-nowrap">{car.pricePerMonth} $ / mois</span></> : ''}
              </div>
              {selected.length > 1 && taken(car) && <div className="text-rose-700 font-semibold">Pas disponible à ces dates</div>}
            </div>
            {selected.length > 1 && (
              <button
                type="button"
                onClick={() => onChange(selected.filter((s) => s.id !== car.id))}
                aria-label={`Retirer ${car.name}`}
                className="shrink-0 w-9 h-9 max-sm:w-11 max-sm:h-11 rounded-xl border border-sand-300 bg-white hover:bg-sand-50 text-stone-600 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </li>
        ))}
      </ul>

      {!adding ? (
        <button
          type="button"
          onClick={() => setAdding(true)}
          disabled={full}
          className="w-full min-h-11 px-4 py-2.5 rounded-xl border border-dashed border-terracotta-500 text-terracotta-700 disabled:border-sand-300 disabled:text-stone-500 disabled:cursor-not-allowed hover:bg-terracotta-50 disabled:hover:bg-transparent text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          {!full && <Plus className="w-4 h-4" />}
          {full ? `${MAX_CARS_PER_REQUEST} véhicules au maximum par demande` : 'Ajouter un autre véhicule'}
        </button>
      ) : (
        <div className="p-3.5 rounded-2xl border border-sand-300 space-y-2.5">
          <div className="flex items-center gap-2">
            <input
              type="search"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Chercher un véhicule à ajouter"
              placeholder="Nom, marque ou catégorie"
              className="w-full p-2.5 rounded-xl border border-sand-300 text-xs sm:text-sm bg-white"
            />
            <button type="button" onClick={() => setAdding(false)} className="min-h-11 px-3 text-xs font-semibold text-stone-600 hover:text-petrol-950 cursor-pointer">
              Fermer
            </button>
          </div>
          <ul className="max-h-64 overflow-y-auto divide-y divide-sand-200">
            {choices.map((car) => (
              <li key={car.id}>
                <button type="button" onClick={() => add(car)} className="w-full py-2 flex items-center gap-3 text-left text-xs hover:bg-sand-50 cursor-pointer">
                  <CarImage src={car.image} alt="" className="w-16 h-11 rounded-lg shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold text-petrol-950">{car.name}</span>
                    <span className="block text-stone-500">{car.category}</span>
                  </span>
                  <span className="font-semibold text-terracotta-700 whitespace-nowrap">+{rentalPrice(car, days).price} $</span>
                  <Plus className="w-4 h-4 text-terracotta-600 shrink-0 mr-1" />
                </button>
              </li>
            ))}
          </ul>
          {choices.length === 0 && <p className="text-xs text-stone-600">Aucun véhicule libre à ces dates ne correspond.</p>}
        </div>
      )}
    </div>
  );
};
