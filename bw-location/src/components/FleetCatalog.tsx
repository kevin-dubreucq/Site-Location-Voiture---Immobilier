import React, { useState, useMemo } from 'react';
import { 
  Car as CarType, 
  CarCategory, 
  FuelType,
} from '../types';
import { GtaTuningBadge } from './GtaTuningBadge';
import { GTA_BRANDS } from '../data/gtaBrands';
import { 
  Users, 
  Briefcase, 
  Gauge, 
  Zap, 
  Fuel, 
  Check, 
  Star, 
  Search, 
  SlidersHorizontal, 
  RotateCcw,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Plus,
  Scale
} from 'lucide-react';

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
  onOpenCompareModal
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBrand, setSelectedBrand] = useState<string>('Toutes');
  const [selectedFuel, setSelectedFuel] = useState<string>('Tous');
  const [maxPrice, setMaxPrice] = useState<number>(500);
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
    setMaxPrice(500);
    setSearchQuery('');
    setSortBy('popular');
  };

  return (
    <section id="flotte" className="py-20 bg-sand-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-terracotta-100 text-terracotta-700 text-xs font-semibold uppercase tracking-wider mb-2">
              <Sparkles className="w-3.5 h-3.5 text-terracotta-600" />
              Catalogue Flotte Récente 2025/2026
            </div>
            <h2 className="text-3xl sm:text-4xl font-serif font-bold text-petrol-950">
              Choisissez votre prochain véhicule
            </h2>
            <p className="mt-2 text-stone-600 text-sm sm:text-base">
              Modèles préparés Los Santos Customs disponibles immédiatement dans nos agences B & W.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {comparedCarIds.length > 0 && (
              <button
                onClick={onOpenCompareModal}
                className="px-4 py-2.5 rounded-xl bg-petrol-900 text-sand-100 text-xs font-semibold hover:bg-petrol-800 transition-colors flex items-center gap-2 shadow-sm cursor-pointer"
              >
                <Scale className="w-4 h-4 text-terracotta-400" />
                <span>Comparer ({comparedCarIds.length}/3)</span>
              </button>
            )}

            <div className="text-xs text-stone-500 font-medium bg-sand-200/80 px-3 py-2 rounded-lg">
              <span className="font-bold text-petrol-950">{filteredCars.length}</span> véhicules disponibles
            </div>
          </div>
        </div>

        {/* Category Pills Slider */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 no-scrollbar">
          {['Toutes', ...categories].map((cat) => (
            <button
              key={cat}
              onClick={() => onSelectCategory(cat)}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-all cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-petrol-900 text-white shadow-md'
                  : 'bg-white border border-sand-300 text-stone-700 hover:bg-sand-100 hover:border-sand-400'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-sand-200 shadow-2xs mb-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-center">
            
            {/* Search Input */}
            <div className="relative lg:col-span-2">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Rechercher modèle, Pegassi, Grotti, V12..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-sand-300 bg-sand-50/50 text-xs sm:text-sm text-stone-800 focus:outline-hidden focus:border-terracotta-500 transition-colors"
              />
            </div>

            {/* Menu Déroulant Marques GTA 5 */}
            <div>
              <select
                value={selectedBrand}
                onChange={(e) => setSelectedBrand(e.target.value)}
                className="w-full py-2.5 px-3 rounded-xl border border-sand-300 bg-sand-50/50 text-xs sm:text-sm font-semibold text-petrol-950 focus:outline-hidden focus:border-terracotta-500 cursor-pointer"
              >
                <option value="Toutes">🏎️ Toutes marques GTA</option>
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
            </div>

            {/* Collection Dropdown */}
            <div>
              <select
                value={selectedCollection}
                onChange={(e) => onSelectCollection(e.target.value)}
                className="w-full py-2.5 px-3 rounded-xl border border-sand-300 bg-sand-50/50 text-xs sm:text-sm font-semibold text-petrol-950 focus:outline-hidden focus:border-terracotta-500 cursor-pointer"
              >
                <option value="Toutes">✨ Toutes collections</option>
                {availableCollections.map((col) => (
                  <option key={col} value={col}>{col}</option>
                ))}
              </select>
            </div>

            {/* Fuel Type */}
            <div>
              <select
                value={selectedFuel}
                onChange={(e) => setSelectedFuel(e.target.value)}
                className="w-full py-2.5 px-3 rounded-xl border border-sand-300 bg-sand-50/50 text-xs sm:text-sm font-semibold text-petrol-950 focus:outline-hidden focus:border-terracotta-500 cursor-pointer"
              >
                <option value="Tous">⚡ Tous carburants</option>
                <option value="Thermique">⛽ Thermique</option>
                <option value="Électrique">⚡ Électrique</option>
              </select>
            </div>

            {/* Sort Dropdown */}
            <div>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="w-full py-2.5 px-3 rounded-xl border border-sand-300 bg-sand-50/50 text-xs sm:text-sm text-stone-800 focus:outline-hidden focus:border-terracotta-500 cursor-pointer"
              >
                <option value="popular">Trier par : Popularité</option>
                <option value="price_asc">Prix : croissant</option>
                <option value="price_desc">Prix : décroissant</option>
                <option value="rating">Mieux notés</option>
              </select>
            </div>

          </div>

          {/* Sub-bar with Price Slider & Reset */}
          <div className="mt-4 pt-4 border-t border-sand-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-600">
            <div className="flex items-center gap-4 w-full sm:w-auto">
              <span className="font-medium whitespace-nowrap">Budget max : <strong className="text-petrol-950 font-bold">{maxPrice} $ / jour</strong></span>
              <input
                type="range"
                min="50"
                max="500"
                step="10"
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full sm:w-48 accent-terracotta-600 cursor-pointer"
              />
            </div>

            <button
              onClick={resetFilters}
              className="flex items-center gap-1.5 text-stone-500 hover:text-terracotta-600 transition-colors font-medium cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Réinitialiser les filtres</span>
            </button>
          </div>
        </div>

        {/* Cars Grid */}
        {filteredCars.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-sand-300 p-8">
            <div className="w-12 h-12 rounded-full bg-sand-200 text-stone-500 flex items-center justify-center mx-auto mb-4">
              <Search className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-petrol-950 font-serif">Aucun véhicule trouvé</h3>
            <p className="text-stone-500 text-sm mt-1 max-w-md mx-auto">
              Aucun modèle ne correspond à vos filtres actuels. Essayez d'élargir la fourchette de prix ou de réinitialiser la recherche.
            </p>
            <button
              onClick={resetFilters}
              className="mt-4 px-4 py-2 rounded-xl bg-petrol-900 text-white text-xs font-semibold hover:bg-petrol-800 transition-colors cursor-pointer"
            >
              Voir tous les véhicules
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredCars.map((car) => {
              const isCompared = comparedCarIds.includes(car.id);

              return (
                <div
                  key={car.id}
                  className="bg-white rounded-2xl border border-sand-300/80 shadow-2xs hover:shadow-xl transition-all duration-300 flex flex-col overflow-hidden group hover:border-terracotta-300"
                >
                  {/* Image container & Badges */}
                  <div className="relative h-56 bg-stone-100 overflow-hidden">
                    <img
                      src={car.image}
                      alt={car.name}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    
                    {/* Dark gradient overlay for text readability */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20"></div>

                    {/* Top Badges */}
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                      {car.tag && (
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-petrol-900/90 text-sand-100 backdrop-blur-xs border border-petrol-700 shadow-xs">
                          {car.tag}
                        </span>
                      )}
                      
                      <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/90 backdrop-blur-xs text-petrol-950 text-xs font-bold shadow-xs ml-auto">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                        <span>{car.rating}</span>
                        <span className="text-stone-400 text-[10px]">({car.reviewsCount})</span>
                      </div>
                    </div>

                    {/* Compare Button on Image */}
                    <button
                      onClick={() => onToggleCompare(car.id)}
                      className={`absolute bottom-3 left-3 px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 transition-all backdrop-blur-xs cursor-pointer ${
                        isCompared 
                          ? 'bg-terracotta-600 text-white' 
                          : 'bg-black/50 text-white hover:bg-black/70'
                      }`}
                      title="Comparer ce modèle"
                    >
                      <Scale className="w-3 h-3" />
                      <span>{isCompared ? 'Sélectionné' : 'Comparer'}</span>
                    </button>

                    {/* Fuel Pill */}
                    <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white/90 text-petrol-950 backdrop-blur-xs flex items-center gap-1 shadow-xs">
                      {car.fuelType === 'Électrique' ? (
                        <Zap className="w-3 h-3 text-amber-600" />
                      ) : (
                        <Fuel className="w-3 h-3 text-emerald-600" />
                      )}
                      <span>{car.fuelType}</span>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-5 flex-1 flex flex-col">
                    
                    {/* Category & Title */}
                    <div className="mb-2">
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <span className="text-[11px] font-bold tracking-wider uppercase text-terracotta-600">
                          {car.category}
                        </span>
                        {car.collection && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-petrol-900/10 text-petrol-900">
                            {car.collection}
                          </span>
                        )}
                      </div>
                      <h3 className="text-xl font-bold text-petrol-950 font-serif group-hover:text-terracotta-600 transition-colors">
                        {car.name}
                      </h3>
                      <p className="text-xs text-stone-500 line-clamp-1 mt-0.5">
                        {car.highlightText}
                      </p>
                    </div>

                    {/* Specs Grid */}
                    <div className="grid grid-cols-4 gap-2 py-3 border-y border-sand-200 text-stone-600 text-[11px] my-2 bg-sand-50/70 rounded-xl px-2 text-center">
                      <div className="flex flex-col items-center">
                        <Users className="w-3.5 h-3.5 text-stone-400 mb-0.5" />
                        <span>{car.seats} places</span>
                      </div>
                      <div className="flex flex-col items-center">
                        <Briefcase className="w-3.5 h-3.5 text-stone-400 mb-0.5" />
                        <span>{car.luggage} bagages</span>
                      </div>
                      <div className="flex flex-col items-center">
                        <ShieldCheck className="w-3.5 h-3.5 text-stone-400 mb-0.5" />
                        <span>{car.doors} portes</span>
                      </div>
                      <div className="flex flex-col items-center">
                        {car.fuelType === 'Électrique' ? (
                          <Zap className="w-3.5 h-3.5 text-amber-500 mb-0.5" />
                        ) : (
                          <Fuel className="w-3.5 h-3.5 text-emerald-600 mb-0.5" />
                        )}
                        <span>{car.fuelType}</span>
                      </div>
                    </div>

                    {/* GTA Tuning Levels (Moteur, Transmission, Freins, Suspension 1 à 5) */}
                    <div className="mb-3">
                      <GtaTuningBadge
                        tuning={car.tuning || {
                          engineLevel: 3,
                          transmissionLevel: 3,
                          brakesLevel: 3,
                          suspensionLevel: 3
                        }}
                        compact={true}
                      />
                    </div>

                    {/* Included Inclusions Highlights */}
                    <div className="space-y-1 mb-4 text-xs text-stone-600">
                      <div className="flex items-center gap-1.5 text-emerald-700">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span className="font-medium">{car.includedKm}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-stone-500">
                        <ShieldCheck className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                        <span>Caution agence : {car.depositAmount} €</span>
                      </div>
                    </div>

                    {/* Price and CTA box */}
                    <div className="mt-auto pt-3 border-t border-sand-200 flex items-center justify-between">
                      <div>
                        {car.originalPrice && (
                          <span className="text-[11px] text-stone-400 line-through mr-1.5">
                            {car.originalPrice} €
                          </span>
                        )}
                        <div className="text-xl font-bold text-petrol-950 font-serif leading-none">
                          {car.pricePerDay} €
                          <span className="text-xs font-normal text-stone-500 font-sans ml-1">/ jour</span>
                        </div>
                        {car.available ? (
                          <span className="text-[10px] font-semibold text-terracotta-700 bg-terracotta-50 px-1.5 py-0.5 rounded inline-block mt-1">
                            Disponible en agence
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold text-stone-600 bg-stone-100 px-1.5 py-0.5 rounded inline-block mt-1">
                            Indisponible pour le moment
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => onSelectCarDetails(car)}
                          className="px-2.5 py-2 rounded-lg border border-sand-300 text-stone-700 hover:bg-sand-100 text-xs font-semibold transition-colors cursor-pointer"
                          title="Fiche technique & équipements"
                        >
                          Détails
                        </button>

                        <button
                          onClick={() => onSelectCarToBook(car)}
                          disabled={!car.available}
                          className="px-3.5 py-2 rounded-lg bg-terracotta-600 hover:bg-terracotta-700 disabled:bg-stone-300 disabled:cursor-not-allowed text-white text-xs font-semibold shadow-xs hover:shadow transition-all flex items-center gap-1.5 cursor-pointer"
                        >
                          <span>Réserver</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                  </div>
                </div>
              );
            })}
          </div>
        )}

      </div>
    </section>
  );
};
