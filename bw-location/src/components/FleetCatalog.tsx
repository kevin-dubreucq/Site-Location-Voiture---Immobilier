import React, { useState, useMemo } from 'react';
import { 
  Car as CarType, 
  CarCategory, 
} from '../types';
import { Users, Briefcase, DoorOpen, Zap, Fuel, Star, Search, RotateCcw, ArrowRight, Scale, Check, SlidersHorizontal } from 'lucide-react';
import { SectionHeading } from './ui/SectionHeading';
import { CarImage } from './ui/CarImage';

interface FleetCatalogProps {
  cars: CarType[];
  categories: string[];
  collections: string[];
  selectedCategory: CarCategory;
  onSelectCategory: (cat: CarCategory) => void;
  selectedCollection: string;
  onSelectCollection: (col: string) => void;
  onSelectCarToBook: (car: CarType) => void;
  onSelectCarDetails: (car: CarType) => void;
  comparedCarIds: string[];
  onToggleCompare: (carId: string) => void;
  onOpenCompareModal: () => void;
  onSearchDates?: () => void;
}

export const FleetCatalog: React.FC<FleetCatalogProps> = ({
  cars,
  categories,
  collections,
  selectedCategory,
  onSelectCategory,
  selectedCollection,
  onSelectCollection,
  onSelectCarToBook,
  onSelectCarDetails,
  comparedCarIds,
  onToggleCompare,
  onOpenCompareModal,
  onSearchDates
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBrand, setSelectedBrand] = useState<string>('Toutes');
  const [selectedFuel, setSelectedFuel] = useState<string>('Tous');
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
  const [sortBy, setSortBy] = useState<'popular' | 'price_asc' | 'price_desc' | 'rating'>('popular');

  const availableCollections = useMemo(() => {
    const set = new Set<string>(collections);
    cars.forEach((car) => {
      if (car.collection && car.collection.trim() !== '') {
        set.add(car.collection.trim());
      }
    });
    return Array.from(set);
  }, [cars, collections]);

  // Filter & Sort logic
  const filteredCars = useMemo(() => {
    return cars.filter((car) => {
      // Category filter
      if (selectedCategory !== 'Toutes' && car.category !== selectedCategory) {
        return false;
      }
      // Collection filter
      if (selectedCollection !== 'Toutes' && car.collection !== selectedCollection) {
        return false;
      }
      // GTA Brand filter
      if (selectedBrand !== 'Toutes' && car.brand.toLowerCase() !== selectedBrand.toLowerCase()) {
        return false;
      }
      // Fuel filter
      if (selectedFuel !== 'Tous' && car.fuelType !== selectedFuel) {
        return false;
      }
      // Price filter
      if (car.pricePerDay > maxPrice) {
        return false;
      }
      // Search query filter (matches brand, model, features, highlightText)
      if (searchQuery.trim() !== '') {
        const query = searchQuery.toLowerCase();
        const matchesName = car.name.toLowerCase().includes(query);
        const matchesBrand = car.brand.toLowerCase().includes(query);
        const matchesHighlight = car.highlightText.toLowerCase().includes(query);
        const matchesFuel = car.fuelType.toLowerCase().includes(query);
        if (!matchesName && !matchesBrand && !matchesHighlight && !matchesFuel) {
          return false;
        }
      }
      return true;
    }).sort((a, b) => {
      if (sortBy === 'price_asc') return a.pricePerDay - b.pricePerDay;
      if (sortBy === 'price_desc') return b.pricePerDay - a.pricePerDay;
      if (sortBy === 'rating') return b.rating - a.rating;
      // 'popular'
      return b.reviewsCount - a.reviewsCount;
    });
  }, [cars, selectedCategory, selectedCollection, selectedBrand, selectedFuel, maxPrice, searchQuery, sortBy]);

  const resetFilters = () => {
    onSelectCategory('Toutes');
    onSelectCollection('Toutes');
    setSelectedBrand('Toutes');
    setSelectedFuel('Tous');
    setMaxPriceChoice(null);
    setSearchQuery('');
    setSortBy('popular');
  };

  const selectCls =
    'w-full h-11 px-3 rounded-md border border-white/10 bg-ink-950 text-[13px] font-medium text-white focus:outline-hidden focus:border-ember-500 cursor-pointer';
  const DEFAULT_TUNING = { engineLevel: 3, transmissionLevel: 3, brakesLevel: 3, suspensionLevel: 3 };

  return (
    <section id="flotte" className="relative py-24 bg-ink-900 text-bone border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          index="—"
          eyebrow="Catalogue complet"
          title={<>Le garage <span className="text-outline">B&W</span></>}
          intro="Chaque fiche affiche la préparation Los Santos Customs réelle du véhicule. Ce que vous réservez est ce que vous conduisez."
          aside={
            <div className="flex flex-wrap items-center gap-2">
              {onSearchDates && (
                <button
                  onClick={onSearchDates}
                  className="h-11 px-4 rounded-md bg-ember-500 hover:bg-ember-400 text-ink-950 text-[13px] font-bold transition-colors flex items-center gap-2 cursor-pointer"
                >
                  Réserver avec mes dates
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
              {comparedCarIds.length > 0 && (
                <button
                  onClick={onOpenCompareModal}
                  className="h-11 px-4 rounded-md bg-white text-ink-950 text-[13px] font-bold hover:bg-bone transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <Scale className="w-4 h-4" />
                  Comparer ({comparedCarIds.length}/3)
                </button>
              )}
              <div className="h-11 px-4 rounded-md border border-white/10 flex items-center gap-2 text-[13px] text-white/55">
                <span className="font-mono text-white text-base">{filteredCars.length}</span> véhicules
              </div>
            </div>
          }
        />

        {/* Catégories */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar border-b border-white/10 mb-6">
          {['Toutes', ...categories].map((cat) => (
            <button
              key={cat}
              onClick={() => onSelectCategory(cat)}
              className={`relative px-4 py-3 text-[13px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                selectedCategory === cat ? 'text-white' : 'text-white/45 hover:text-white/80'
              }`}
            >
              {cat}
              {selectedCategory === cat && <span className="absolute left-3 right-3 -bottom-px h-0.5 bg-ember-500" />}
            </button>
          ))}
        </div>

        {/* Filtres */}
        <div className="rounded-lg border border-white/10 bg-ink-850 p-3 mb-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2">
            <div className="relative lg:col-span-2">
              <Search className="w-4 h-4 text-white/35 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Modèle, marque, V12…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-11 pl-10 pr-4 rounded-md border border-white/10 bg-ink-950 text-[13px] text-white placeholder:text-white/30 focus:outline-hidden focus:border-ember-500 transition-colors"
              />
            </div>

            <select value={selectedBrand} onChange={(e) => setSelectedBrand(e.target.value)} className={selectCls} aria-label="Marque">
              <option value="Toutes">Toutes marques</option>
                <optgroup label="⭐ Supercars & Luxe">
                  <option value="Grotti">Grotti (Ferrari)</option>
                  <option value="Pegassi">Pegassi (Lamborghini)</option>
                  <option value="Pfister">Pfister (Porsche)</option>
                  <option value="Truffade">Truffade (Bugatti)</option>
                  <option value="Progen">Progen (McLaren)</option>
                  <option value="Dewbauchee">Dewbauchee (Aston Martin)</option>
                  <option value="Lampadati">Lampadati (Maserati)</option>
                  <option value="Coil">Coil (Tesla / Élec)</option>
                </optgroup>
                <optgroup label="🇩🇪 Allemandes & Exécutives">
                  <option value="Benefactor">Benefactor (Mercedes)</option>
                  <option value="Übermacht">Übermacht (BMW)</option>
                  <option value="Obey">Obey (Audi)</option>
                  <option value="Enus">Enus (Rolls / Bentley)</option>
                  <option value="Vulcar">Vulcar (Volvo)</option>
                </optgroup>
                <optgroup label="🇺🇸 Muscle & Américaines">
                  <option value="Bravado">Bravado (Dodge)</option>
                  <option value="Vapid">Vapid (Ford)</option>
                  <option value="Declasse">Declasse (Chevrolet)</option>
                  <option value="Albany">Albany (Cadillac)</option>
                </optgroup>
                <optgroup label="🇯🇵 Japonaises & JDM">
                  <option value="Annis">Annis (Nissan / Nismo)</option>
                  <option value="Karin">Karin (Toyota / Subaru)</option>
                  <option value="Dinka">Dinka (Honda)</option>
                </optgroup>
                <optgroup label="🏜️ 4x4 & Tout-Terrain">
                  <option value="Gallivanter">Gallivanter (Range Rover)</option>
                  <option value="Canis">Canis (Jeep)</option>
                  <option value="Mammoth">Mammoth (Hummer)</option>
                  <option value="Weeny">Weeny (Mini)</option>
                </optgroup>
            </select>

            <select value={selectedCollection} onChange={(e) => onSelectCollection(e.target.value)} className={selectCls} aria-label="Collection">
              <option value="Toutes">Toutes collections</option>
              {availableCollections.map((col) => (
                <option key={col} value={col}>{col}</option>
              ))}
            </select>

            <select value={selectedFuel} onChange={(e) => setSelectedFuel(e.target.value)} className={selectCls} aria-label="Énergie">
              <option value="Tous">Toutes énergies</option>
              <option value="Thermique">Thermique</option>
              <option value="Électrique">Électrique</option>
            </select>

            <select value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)} className={selectCls} aria-label="Tri">
              <option value="popular">Les plus loués</option>
              <option value="price_asc">Prix croissant</option>
              <option value="price_desc">Prix décroissant</option>
              <option value="rating">Mieux notés</option>
            </select>
          </div>

          <div className="mt-3 pt-3 px-1 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/50">
            <div className="flex items-center gap-4 w-full sm:w-auto">
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
              <span className="whitespace-nowrap">
                Budget max <strong className="font-mono text-white font-medium ml-1">{maxPriceChoice === null ? 'sans limite' : `${maxPrice.toLocaleString('fr-FR')} € / jour`}</strong>
              </span>
              <input
                type="range"
                min={priceFloor}
                max={priceCeiling}
                step="100"
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full sm:w-56 accent-ember-500 cursor-pointer"
                aria-label="Budget maximum par jour"
              />
            </div>
            <button onClick={resetFilters} className="flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer">
              <RotateCcw className="w-3.5 h-3.5" />
              Réinitialiser
            </button>
          </div>
        </div>

        {/* Grille */}
        {filteredCars.length === 0 ? (
          <div className="text-center py-20 rounded-lg border border-dashed border-white/15">
            <Search className="w-6 h-6 text-white/30 mx-auto mb-4" />
            <h3 className="font-display text-2xl text-white">Aucun véhicule</h3>
            <p className="text-white/50 text-sm mt-2 max-w-md mx-auto">
              Aucun modèle ne correspond à ces filtres. Élargissez le budget ou réinitialisez la recherche.
            </p>
            <button
              onClick={resetFilters}
              className="mt-6 h-10 px-5 rounded-md bg-white text-ink-950 text-[13px] font-bold cursor-pointer"
            >
              Voir toute la flotte
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCars.map((car) => {
              const isCompared = comparedCarIds.includes(car.id);
              const t = car.tuning || DEFAULT_TUNING;
              const specs = [
                { k: 'MOT', v: t.engineLevel },
                { k: 'TRA', v: t.transmissionLevel },
                { k: 'FRE', v: t.brakesLevel },
                { k: 'SUS', v: t.suspensionLevel },
              ];

              return (
                <article
                  key={car.id}
                  className={`group relative rounded-lg border bg-ink-950 flex flex-col overflow-hidden transition-colors ${
                    isCompared ? 'border-ember-500' : 'border-white/10 hover:border-white/25'
                  } ${car.available ? '' : 'opacity-75'}`}
                >
                  {/* Photo */}
                  <button
                    type="button"
                    onClick={() => onSelectCarDetails(car)}
                    className="relative block text-left cursor-pointer"
                    aria-label={`Voir la fiche ${car.name}`}
                  >
                    <CarImage src={car.image} alt={car.name} className="aspect-[16/10]" />
                    <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-transparent to-ink-950/40" />

                    <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
                      {car.tag ? (
                        <span className="px-2 py-1 rounded-sm bg-ink-950/75 backdrop-blur-sm border border-white/10 text-[10px] font-semibold uppercase tracking-[0.12em] text-white">
                          {car.tag}
                        </span>
                      ) : <span />}
                      <span className="flex items-center gap-1 px-2 py-1 rounded-sm bg-ink-950/75 backdrop-blur-sm border border-white/10 text-[11px] font-mono text-white">
                        <Star className="w-3 h-3 fill-ember-500 text-ember-500" />
                        {car.rating}
                        <span className="text-white/40">({car.reviewsCount})</span>
                      </span>
                    </div>

                    <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[10px] uppercase tracking-[0.18em] text-white/55">{car.brand}</div>
                        <h3 className="font-display text-[22px] text-white line-clamp-2">
                          {car.name.replace(car.brand, '').trim() || car.name}
                        </h3>
                      </div>
                      {t.turbo && (
                        <span className="shrink-0 px-1.5 py-0.5 rounded-sm bg-ember-500 text-ink-950 text-[9px] font-bold uppercase tracking-[0.14em]">
                          Turbo
                        </span>
                      )}
                    </div>
                  </button>

                  {/* Corps */}
                  <div className="p-4 pt-3 flex-1 flex flex-col">
                    <div className="flex items-center gap-2 text-[11px] text-white/45 mb-3">
                      <span className="text-ember-400 font-semibold">{car.category}</span>
                      {car.collection && (
                        <>
                          <span className="w-1 h-1 rounded-full bg-white/20" />
                          <span>{car.collection}</span>
                        </>
                      )}
                    </div>

                    <p className="text-[13px] text-white/55 line-clamp-2 leading-relaxed mb-4 min-h-[2.6em]">{car.highlightText}</p>

                    {/* Préparation LS Customs */}
                    <div className="grid grid-cols-4 gap-px rounded-md overflow-hidden bg-white/10 mb-4">
                      {specs.map((sp) => (
                        <div key={sp.k} className="bg-ink-900 px-2.5 py-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[9px] font-semibold tracking-[0.14em] text-white/40">{sp.k}</span>
                            <span className="font-mono text-[11px] text-white">{sp.v}</span>
                          </div>
                          <div className="flex gap-[2px] mt-1.5">
                            {[1, 2, 3, 4, 5].map((l) => (
                              <span key={l} className={`h-1 flex-1 rounded-[1px] ${l <= sp.v ? 'bg-ember-500' : 'bg-white/10'}`} />
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-white/55 mb-4">
                      <span className="flex items-center gap-1.5"><Users className="w-3.5 h-3.5 text-white/35" />{car.seats}</span>
                      <span className="flex items-center gap-1.5"><DoorOpen className="w-3.5 h-3.5 text-white/35" />{car.doors}</span>
                      <span className="flex items-center gap-1.5"><Briefcase className="w-3.5 h-3.5 text-white/35" />{car.luggage}</span>
                      <span className="flex items-center gap-1.5">
                        {car.fuelType === 'Électrique' ? <Zap className="w-3.5 h-3.5 text-amber-300" /> : <Fuel className="w-3.5 h-3.5 text-white/35" />}
                        {car.fuelType}
                      </span>
                    </div>

                    <div className="text-[12px] text-white/45 space-y-1 mb-4">
                      <div className="flex items-center gap-1.5 text-emerald-300/90">
                        <Check className="w-3.5 h-3.5 shrink-0" />
                        {car.includedKm}
                      </div>
                      <div>Caution : <span className="font-mono text-white/70">{car.depositAmount} €</span></div>
                    </div>

                    {/* Prix + actions */}
                    <div className="mt-auto pt-4 border-t border-white/10 flex items-end justify-between gap-3">
                      <div>
                        {car.available ? (
                          <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-emerald-300 mb-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                            Disponible
                          </span>
                        ) : (
                          <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-white/45 mb-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-white/30" />
                            Indisponible pour le moment
                          </span>
                        )}
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono text-2xl text-white">{car.pricePerDay} €</span>
                          <span className="text-[11px] text-white/40">/ jour</span>
                          {car.originalPrice && (
                            <span className="font-mono text-[12px] text-white/35 line-through">{car.originalPrice} €</span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => onToggleCompare(car.id)}
                          title={isCompared ? 'Retirer du comparateur' : 'Ajouter au comparateur'}
                          aria-label={isCompared ? 'Retirer du comparateur' : 'Ajouter au comparateur'}
                          aria-pressed={isCompared}
                          className={`w-10 h-10 rounded-md border flex items-center justify-center transition-colors cursor-pointer ${
                            isCompared ? 'border-ember-500 bg-ember-500/15 text-ember-400' : 'border-white/10 text-white/55 hover:text-white hover:border-white/30'
                          }`}
                        >
                          <Scale className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onSelectCarToBook(car)}
                          disabled={!car.available}
                          className="h-10 px-4 rounded-md bg-ember-500 hover:bg-ember-400 disabled:bg-white/10 disabled:text-white/35 disabled:cursor-not-allowed text-ink-950 text-[13px] font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          Réserver
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
