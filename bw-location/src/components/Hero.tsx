import React from 'react';
import { CalendarCheck, LayoutGrid } from 'lucide-react';
import { Car } from '../types';
import { SearchForm, TripSearch } from './SearchForm';

interface HeroProps {
  categories: string[];
  onSearch: (params: TripSearch) => void;
  onExploreClick: () => void;
  cars?: Car[];
  initialSearch?: TripSearch;
}

/** Accueil façon loueur : on arrive et on réserve tout de suite (dates, type), ou on ouvre le catalogue. */
export const Hero: React.FC<HeroProps> = ({ categories, onSearch, onExploreClick, cars = [], initialSearch }) => {
  const featured = React.useMemo(() => {
    const pool = cars.filter((c) => c.available);
    return [...(pool.length ? pool : cars)].sort((a, b) => b.rating - a.rating || b.pricePerDay - a.pricePerDay)[0];
  }, [cars]);
  const availableCount = cars.filter((c) => c.available).length;
  const minPrice = cars.length ? Math.min(...cars.map((c) => c.pricePerDay)) : null;

  return (
    <section id="hero" className="relative bg-ink-950 text-bone overflow-hidden">
      {/* Visuel : photo du véhicule à la une, fondue dans le noir */}
      {featured?.image && (
        <img
          src={featured.image}
          alt=""
          aria-hidden="true"
          onError={(e) => (e.currentTarget.style.display = 'none')}
          className="absolute inset-y-0 right-0 w-full lg:w-[70%] h-full object-cover opacity-45"
        />
      )}
      <div className="absolute inset-0 bg-carbon opacity-50 [mask-image:linear-gradient(90deg,black_30%,transparent_80%)] pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/85 to-ink-950/30 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-transparent to-transparent pointer-events-none" />
      <div className="absolute top-0 left-0 right-0 h-px hairline-gold" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 md:pt-12 pb-10 sm:pb-14">
        <div className="max-w-4xl">
          <div className="inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/55 mb-5">
            <span className="w-8 h-px bg-ember-500" />
            Location de véhicules · Los Santos
          </div>
          <h1 className="font-display text-[32px] sm:text-[44px] lg:text-[52px] text-white">
            Réservez votre <span className="text-outline">véhicule</span>
            <br />
            en une minute.
          </h1>
          <p className="mt-4 text-base text-white/60 max-w-xl leading-relaxed">
            Choisissez vos dates : on vous montre tout de suite les véhicules disponibles.
            Le lieu de retrait se fixe ensuite par téléphone, et vous payez à la remise des clés.
          </p>
        </div>

        {/* Module de réservation */}
        <div className="mt-7 rounded-lg border border-white/10 bg-ink-900/90 backdrop-blur-xl shadow-2xl shadow-black/50">
          <div className="flex border-b border-white/10 text-[13px] font-semibold">
            <span className="relative flex items-center gap-2 px-4 sm:px-5 py-4 text-white max-sm:flex-1 max-sm:justify-center">
              <CalendarCheck className="w-4 h-4 text-ember-500" />
              <span>Réserver<span className="hidden sm:inline"> un véhicule</span></span>
              <span className="absolute left-4 right-4 -bottom-px h-0.5 bg-ember-500" />
            </span>
            <button
              type="button"
              onClick={onExploreClick}
              className="flex items-center gap-2 px-4 sm:px-5 py-4 max-sm:flex-1 max-sm:justify-center text-white/50 hover:text-white transition-colors cursor-pointer"
            >
              <LayoutGrid className="w-4 h-4" />
              <span className="hidden sm:inline">Parcourir le catalogue</span>
              <span className="sm:hidden">Catalogue</span>
            </button>
          </div>
          <div className="p-3 sm:p-4">
            <SearchForm categories={categories} initial={initialSearch} onSearch={onSearch} onBrowseCatalog={onExploreClick} />
          </div>
        </div>

        {/* Chiffres clés */}
        <dl className="mt-8 sm:mt-10 grid grid-cols-2 md:grid-cols-4 border-y border-white/10 divide-x divide-white/10">
          {[
            { v: String(availableCount || cars.length || '—'), l: 'Véhicules prêts' },
            { v: minPrice !== null ? `${minPrice} €` : '—', l: 'À partir de / jour' },
            { v: String(new Set(cars.map((c) => c.brand).filter(Boolean)).size || '—'), l: 'Marques en flotte' },
            { v: 'H-2', l: 'Annulation gratuite' },
          ].map((s) => (
            <div key={s.l} className="py-4 sm:py-5 px-4 sm:px-5">
              <dt className="text-[10px] uppercase tracking-[0.18em] text-white/40">{s.l}</dt>
              <dd className="font-mono text-2xl sm:text-3xl text-white mt-1">{s.v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
};
