import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Calendar, Check, Fuel, MapPin, PencilLine, SlidersHorizontal, Users, Briefcase, DoorOpen, Zap, Star, X, LayoutGrid } from 'lucide-react';
import { Car } from '../types';
import { billedLabel, rentalPrice } from '../utils/pricing';
import { CarImage } from './ui/CarImage';
import { SearchForm, TripSearch, formatDate, tripDays } from './SearchForm';

interface SearchResultsProps {
  cars: Car[];
  categories: string[];
  search: TripSearch;
  onSearch: (params: TripSearch) => void;
  onBook: (car: Car) => void;
  onDetails: (car: Car) => void;
  onBrowseCatalog: () => void;
  onBackHome: () => void;
}

type Sort = 'price_asc' | 'price_desc' | 'rating' | 'popular';

/** Page de résultats après une recherche : véhicules disponibles pour les dates choisies. */
export const SearchResults: React.FC<SearchResultsProps> = ({ cars, categories, search, onSearch, onBook, onDetails, onBrowseCatalog, onBackHome }) => {
  const [editing, setEditing] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [fuel, setFuel] = useState<'Tous' | 'Thermique' | 'Électrique'>('Tous');
  // null = pas de limite : le curseur suit les prix réels de la flotte.
  const [maxPriceChoice, setMaxPriceChoice] = useState<number | null>(null);
  const priceCeiling = useMemo(() => {
    const top = cars.reduce((m, c) => Math.max(m, c.pricePerDay || 0), 0);
    return Math.max(500, Math.ceil(top / 100) * 100);
  }, [cars]);
  const priceFloor = useMemo(() => {
    const low = cars.reduce((m, c) => Math.min(m, c.pricePerDay || m), Infinity);
    return Number.isFinite(low) ? Math.max(0, Math.floor(low / 100) * 100) : 0;
  }, [cars]);
  const maxPrice = maxPriceChoice === null ? priceCeiling : Math.min(maxPriceChoice, priceCeiling);
  const setMaxPrice = (v: number) => setMaxPriceChoice(v >= priceCeiling ? null : v);
  const [sort, setSort] = useState<Sort>('price_asc');
  const [showUnavailable, setShowUnavailable] = useState(false);

  const days = tripDays(search);
  const category = search.category;
  const setCategory = (c: string) => onSearch({ ...search, category: c });

  const countByCategory = useMemo(() => {
    const m = new Map<string, number>();
    cars.filter((c) => c.available).forEach((c) => m.set(c.category, (m.get(c.category) ?? 0) + 1));
    return m;
  }, [cars]);

  const { results, hiddenUnavailable } = useMemo(() => {
    const base = cars.filter(
      (c) => (category === 'Toutes' || c.category === category) && (fuel === 'Tous' || c.fuelType === fuel) && c.pricePerDay <= maxPrice
    );
    const visible = base.filter((c) => showUnavailable || c.available);
    visible.sort((a, b) => {
      if (a.available !== b.available) return a.available ? -1 : 1;
      if (sort === 'price_asc') return a.pricePerDay - b.pricePerDay;
      if (sort === 'price_desc') return b.pricePerDay - a.pricePerDay;
      if (sort === 'rating') return b.rating - a.rating || b.reviewsCount - a.reviewsCount;
      return b.reviewsCount - a.reviewsCount;
    });
    return { results: visible, hiddenUnavailable: base.filter((c) => !c.available).length };
  }, [cars, category, fuel, maxPrice, sort, showUnavailable]);

  const activeFilters = (fuel === 'Tous' ? 0 : 1) + (maxPriceChoice === null ? 0 : 1);
  const availableTotal = results.filter((c) => c.available).length;
  const chip = (active: boolean) =>
    `w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-md text-[13px] text-left transition-colors cursor-pointer ${
      active ? 'bg-white text-ink-950 font-semibold' : 'text-white/65 hover:bg-white/5 hover:text-white'
    }`;

  // Énergie et budget : dans la colonne de gauche sur ordinateur, sous le bouton « Filtres » sur téléphone
  const energyAndBudget = (
    <>
      <div>
        <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40 mb-3">Énergie</div>
        <div className="grid grid-cols-3 gap-1 p-1 rounded-md bg-white/5">
          {(['Tous', 'Thermique', 'Électrique'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFuel(f)}
              className={`py-2 rounded text-[12px] font-semibold cursor-pointer ${fuel === f ? 'bg-white text-ink-950' : 'text-white/60 hover:text-white'}`}
            >
              {f === 'Électrique' ? 'Élec.' : f}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40 mb-3">
          Budget / jour
          <span className="font-mono text-[12px] normal-case tracking-normal text-white">{maxPriceChoice === null ? 'sans limite' : `≤ ${maxPrice.toLocaleString('fr-FR')} $`}</span>
        </div>
        <input
          type="range"
          min={priceFloor}
          max={priceCeiling}
          step="100"
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-ember-500 cursor-pointer"
          aria-label="Budget maximum par jour"
        />
      </div>
    </>
  );

  return (
    <section className="bg-ink-950 text-bone min-h-[70vh]">
      {/* Récapitulatif du trajet */}
      <div className="sticky top-[72px] z-30 max-sm:max-h-[calc(100dvh-72px)] max-sm:overflow-y-auto bg-ink-900/95 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 sm:py-3 flex sm:flex-wrap items-center gap-x-2 sm:gap-x-6 gap-y-2 text-[13px]">
          <button onClick={onBackHome} className="max-sm:w-11 max-sm:h-11 max-sm:-ml-3 max-sm:shrink-0 max-sm:justify-center flex items-center gap-1.5 text-white/50 hover:text-white cursor-pointer" aria-label="Retour à l’accueil">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span className="flex items-center gap-1.5 sm:gap-2 text-white max-sm:whitespace-nowrap">
            <Calendar className="hidden sm:block w-4 h-4 text-ember-500" />
            {formatDate(search.pickupDate)} <span className="hidden sm:inline font-mono text-white/50">{search.pickupTime}</span>
            <ArrowRight className="w-3.5 h-3.5 text-white/30" />
            {formatDate(search.returnDate)} <span className="hidden sm:inline font-mono text-white/50">{search.returnTime}</span>
          </span>
          <span className="font-mono text-white/60 whitespace-nowrap">{days} j</span>
          <span className="hidden md:flex items-center gap-1.5 text-white/45">
            <MapPin className="w-3.5 h-3.5" />
            Lieu à définir lors de l’appel
          </span>
          <button
            onClick={() => setEditing(!editing)}
            aria-label={editing ? 'Fermer' : 'Modifier les dates'}
            className="ml-auto h-11 sm:h-9 max-sm:w-11 max-sm:shrink-0 max-sm:justify-center sm:px-4 rounded-md border border-white/15 hover:border-white/35 text-white font-semibold flex items-center gap-2 cursor-pointer"
          >
            {editing ? <X className="w-4 h-4" /> : <PencilLine className="w-4 h-4" />}
            <span className="hidden sm:inline">{editing ? 'Fermer' : 'Modifier'}</span>
          </button>
        </div>
        {editing && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-4 animate-slideUp">
            <SearchForm
              key={JSON.stringify(search)}
              categories={categories}
              initial={search}
              submitLabel="Mettre à jour"
              onSearch={(p) => {
                setEditing(false);
                onSearch(p);
              }}
            />
          </div>
        )}
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-10 grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-8">
        {/* Filtres */}
        <aside className="hidden lg:block space-y-8 lg:sticky lg:top-[150px] lg:self-start">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40 mb-3">Type de véhicule</div>
            <div className="space-y-0.5">
              <button className={chip(category === 'Toutes')} onClick={() => setCategory('Toutes')}>
                Tous <span className="font-mono text-[11px] opacity-60">{cars.filter((c) => c.available).length}</span>
              </button>
              {categories.map((c) => (
                <button key={c} className={chip(category === c)} onClick={() => setCategory(c)}>
                  {c} <span className="font-mono text-[11px] opacity-60">{countByCategory.get(c) ?? 0}</span>
                </button>
              ))}
            </div>
          </div>

          {energyAndBudget}

          <button onClick={onBrowseCatalog} className="flex items-center gap-2 text-[13px] text-ember-400 hover:text-ember-300 font-semibold cursor-pointer">
            <LayoutGrid className="w-4 h-4" />
            Voir tout le catalogue
          </button>
        </aside>

        {/* Résultats */}
        <div className="min-w-0">
          {/* Filtres rapides sur mobile */}
          <div className="lg:hidden -mx-4 px-4 mb-5 sm:mb-6 flex gap-1.5 overflow-x-auto no-scrollbar">
            {['Toutes', ...categories].map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`shrink-0 h-10 sm:h-9 px-3.5 rounded-md text-[12px] font-semibold cursor-pointer ${
                  category === c ? 'bg-white text-ink-950' : 'border border-white/10 text-white/65'
                }`}
              >
                {c === 'Toutes' ? 'Tous' : c}
              </button>
            ))}
            <button onClick={onBrowseCatalog} className="shrink-0 h-10 sm:h-9 px-3.5 rounded-md text-[12px] font-semibold text-ember-400 border border-ember-500/30">
              Catalogue
            </button>
          </div>
          <div className="flex flex-wrap items-end justify-between gap-4 mb-5 sm:mb-6">
            <div>
              <h1 className="font-display text-[26px] sm:text-4xl text-white">
                {availableTotal} véhicule{availableTotal > 1 ? 's' : ''} disponible{availableTotal > 1 ? 's' : ''}
              </h1>
              <p className="text-[13px] text-white/50 mt-2">
                {category === 'Toutes' ? 'Toutes catégories' : category} · prix total calculé pour {days} jour{days > 1 ? 's' : ''}
              </p>
            </div>
            <div className="flex gap-2 max-lg:w-full">
            <button
              type="button"
              onClick={() => setFiltersOpen(!filtersOpen)}
              aria-expanded={filtersOpen}
              className={`lg:hidden flex-1 h-11 px-3 rounded-md border text-[14px] font-semibold flex items-center justify-center gap-2 cursor-pointer ${
                filtersOpen || activeFilters > 0 ? 'border-ember-500 text-ember-400' : 'border-white/10 text-white'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filtres{activeFilters > 0 && ` (${activeFilters})`}
            </button>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              className="h-11 lg:h-10 max-lg:flex-1 max-lg:min-w-0 px-3 rounded-md border border-white/10 bg-ink-900 text-[13px] text-white focus:outline-hidden focus:border-ember-500 cursor-pointer"
              aria-label="Trier"
            >
              <option value="price_asc">Prix croissant</option>
              <option value="price_desc">Prix décroissant</option>
              <option value="rating">Mieux notés</option>
              <option value="popular">Les plus loués</option>
            </select>
            </div>
            {filtersOpen && (
              <div className="lg:hidden w-full rounded-lg border border-white/10 bg-ink-900 p-4 space-y-6">
                {energyAndBudget}
                <button
                  type="button"
                  onClick={() => setFiltersOpen(false)}
                  className="w-full h-11 rounded-md bg-white text-ink-950 text-[14px] font-bold cursor-pointer"
                >
                  Voir les {results.length} véhicules
                </button>
              </div>
            )}
          </div>

          {results.length === 0 ? (
            <div className="text-center py-16 rounded-lg border border-dashed border-white/15">
              <h2 className="font-display text-2xl text-white">Rien pour ces critères</h2>
              <p className="text-white/50 text-sm mt-2">Essayez une autre catégorie ou un budget plus large.</p>
              <div className="mt-6 flex justify-center gap-2">
                <button onClick={() => { setCategory('Toutes'); setMaxPriceChoice(null); setFuel('Tous'); }} className="h-10 px-5 rounded-md bg-white text-ink-950 text-[13px] font-bold cursor-pointer">
                  Tout afficher
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {results.map((car) => {
                const t = car.tuning;
                const { billed, price: total } = rentalPrice(car, days);
                const converted = billedLabel(billed);
                return (
                  <article
                    key={car.id}
                    className={`group grid grid-cols-1 md:grid-cols-[300px_1fr_210px] rounded-lg border border-white/10 hover:border-white/25 bg-ink-900 overflow-hidden transition-colors ${
                      car.available ? '' : 'opacity-60'
                    }`}
                  >
                    <button type="button" onClick={() => onDetails(car)} className="relative flex items-center bg-ink-950 cursor-pointer" aria-label={`Voir la fiche ${car.name}`}>
                      <CarImage src={car.image} alt={car.name} className="w-full aspect-[16/10]" />
                      {car.tag && (
                        <span className="absolute top-3 left-3 px-2 py-1 rounded-sm bg-ink-950/75 backdrop-blur-sm border border-white/10 text-[10px] font-semibold uppercase tracking-[0.12em] text-white">
                          {car.tag}
                        </span>
                      )}
                    </button>

                    <div className="p-4 sm:p-5 min-w-0">
                      <div className="flex items-center gap-2 text-[11px] text-white/45">
                        <span className="text-ember-400 font-semibold">{car.category}</span>
                        <span className="w-1 h-1 rounded-full bg-white/20" />
                        <span className="flex items-center gap-1"><Star className="w-3 h-3 fill-ember-500 text-ember-500" />{car.reviewsCount > 0 ? <><span className="font-mono text-white/70">{car.rating.toLocaleString('fr-FR')}</span> ({car.reviewsCount})</> : 'Pas encore noté'}</span>
                      </div>
                      <h2 className="font-display text-2xl text-white mt-1.5">{car.name}</h2>
                      <p className="text-[13px] text-white/50 mt-1 line-clamp-1">{car.highlightText}</p>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-white/60 mt-4">
                        {car.seats !== null && <span className="flex items-center gap-1.5"><Users className="w-3.5 h-3.5 text-white/35" />{car.seats} places</span>}
                        {car.doors !== null && <span className="flex items-center gap-1.5"><DoorOpen className="w-3.5 h-3.5 text-white/35" />{car.doors} portes</span>}
                        {car.luggage !== null && <span className="flex items-center gap-1.5"><Briefcase className="w-3.5 h-3.5 text-white/35" />{car.luggage} bagages</span>}
                        <span className="flex items-center gap-1.5">
                          {car.fuelType === 'Électrique' ? <Zap className="w-3.5 h-3.5 text-ember-400" /> : <Fuel className="w-3.5 h-3.5 text-white/35" />}
                          {car.fuelType}
                        </span>
                      </div>

                      {t && (
                        <div className="flex flex-wrap gap-x-5 gap-y-2 mt-4">
                          {[
                            ['Moteur', t.engineLevel],
                            ['Transmission', t.transmissionLevel],
                            ['Freins', t.brakesLevel],
                            ['Suspension', t.suspensionLevel],
                          ].map(([k, v]) => (
                            <div key={k as string} className="text-[11px] text-white/45">
                              {k}
                              <div className="flex gap-[2px] mt-1">
                                {[1, 2, 3, 4, 5].map((l) => (
                                  <span key={l} className={`w-3.5 h-1 rounded-[1px] ${l <= (v as number) ? 'bg-ember-500' : 'bg-white/10'}`} />
                                ))}
                              </div>
                            </div>
                          ))}
                          {t.turbo && <span className="self-end px-1.5 py-0.5 rounded-sm bg-ember-500 text-ink-950 text-[9px] font-bold uppercase tracking-[0.14em]">Turbo</span>}
                        </div>
                      )}

                      <div className="flex items-center gap-1.5 text-[12px] text-emerald-300/90 mt-4">
                        <Check className="w-3.5 h-3.5" />
                        {car.includedKm} · caution <span className="font-mono">{car.depositAmount} $</span>
                      </div>
                    </div>

                    <div className="p-4 sm:p-5 md:border-l border-t md:border-t-0 border-white/10 flex max-sm:flex-col md:flex-col justify-between max-sm:items-stretch items-end md:items-stretch gap-4 bg-ink-950/40">
                      <div className="md:text-right">
                        <div className="text-[10px] uppercase tracking-[0.16em] text-white/40">Total {days} j</div>
                        <div className="font-mono text-3xl text-white mt-1">{total} $</div>
                        {converted && <div className="text-[12px] text-ember-400 mt-0.5">Tarif {converted}</div>}
                        <div className="text-[12px] text-white/45 mt-0.5">
                          <span className="font-mono">{car.pricePerDay} $</span> / jour
                          {car.originalPrice && <span className="font-mono line-through ml-1.5 text-white/30">{car.originalPrice} $</span>}
                        </div>
                      </div>
                      <div className="flex max-sm:flex-row-reverse md:flex-col gap-2 max-sm:*:flex-1">
                        <button
                          onClick={() => onBook(car)}
                          disabled={!car.available}
                          className="h-11 px-5 rounded-md bg-ember-500 hover:bg-ember-400 disabled:bg-white/10 disabled:text-white/35 disabled:cursor-not-allowed text-ink-950 text-[14px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          {car.available ? 'Réserver' : 'Indisponible'}
                          {car.available && <ArrowRight className="w-4 h-4" />}
                        </button>
                        <button onClick={() => onDetails(car)} className="h-11 sm:h-10 px-4 rounded-md border border-white/10 hover:border-white/30 text-white/75 hover:text-white text-[13px] font-semibold cursor-pointer">
                          Détails
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {hiddenUnavailable > 0 && !showUnavailable && (
            <button onClick={() => setShowUnavailable(true)} className="mt-6 max-sm:min-h-11 max-sm:text-left text-[13px] text-white/50 hover:text-white underline underline-offset-4 cursor-pointer">
              Afficher aussi {hiddenUnavailable} véhicule{hiddenUnavailable > 1 ? 's' : ''} indisponible{hiddenUnavailable > 1 ? 's' : ''} en ce moment
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
