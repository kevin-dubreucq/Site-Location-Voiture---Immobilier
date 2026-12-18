import React, { useState } from 'react';
import { 
  Calendar, 
  MapPin, 
  Clock, 
  Search, 
  ShieldCheck, 
  CheckCircle2, 
  Sparkles, 
  ArrowRight,
  Car as CarIcon,
  Zap,
  RotateCcw
} from 'lucide-react';
import { AGENCIES } from '../data/agencies';
import { CarCategory } from '../types';

interface HeroProps {
  categories: string[];
  onSearch: (params: {
    pickupAgency: string;
    returnAgency: string;
    pickupDate: string;
    pickupTime: string;
    returnDate: string;
    returnTime: string;
    category: CarCategory;
  }) => void;
  onExploreClick: () => void;
}

export const Hero: React.FC<HeroProps> = ({ categories, onSearch, onExploreClick }) => {
  // Calcul de la veille et du lendemain pour caler le départ la veille du retour
  const getEve = (dateStr: string) => {
    const parts = dateStr.split('-').map(Number);
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    dt.setDate(dt.getDate() - 1);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const getDayAfter = (dateStr: string) => {
    const parts = dateStr.split('-').map(Number);
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    dt.setDate(dt.getDate() + 1);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  // Date de retour par défaut et date de départ la veille de la date de retour
  const today = new Date();
  const defaultReturnObj = new Date(today.getTime() + 2 * 24 * 60 * 60 * 1000);
  const defaultReturn = defaultReturnObj.toISOString().split('T')[0];
  const defaultPickup = getEve(defaultReturn);

  const [pickupAgency, setPickupAgency] = useState('lsia-airport');
  const [returnAgency, setReturnAgency] = useState('lsia-airport');
  const [sameAgency, setSameAgency] = useState(true);
  const [pickupDate, setPickupDate] = useState(defaultPickup);
  const [pickupTime, setPickupTime] = useState('10:00');
  const [returnDate, setReturnDate] = useState(defaultReturn);
  const [returnTime, setReturnTime] = useState('18:00');
  const [category, setCategory] = useState<CarCategory>('Toutes');

  const handleReturnDateChange = (val: string) => {
    setReturnDate(val);
    setPickupDate(getEve(val));
  };

  const handlePickupDateChange = (val: string) => {
    setPickupDate(val);
    setReturnDate(getDayAfter(val));
  };

  const handleSameAgencyToggle = (checked: boolean) => {
    setSameAgency(checked);
    if (checked) {
      setReturnAgency(pickupAgency);
    }
  };

  const handlePickupChange = (agencyId: string) => {
    setPickupAgency(agencyId);
    if (sameAgency) {
      setReturnAgency(agencyId);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch({
      pickupAgency,
      returnAgency: sameAgency ? pickupAgency : returnAgency,
      pickupDate,
      pickupTime,
      returnDate,
      returnTime,
      category
    });
  };

  return (
    <section id="hero" className="relative bg-petrol-950 text-white pt-10 pb-20 md:pt-14 md:pb-28 overflow-hidden">
      {/* Background ambient lighting effects */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-terracotta-600/15 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-20 left-10 w-[500px] h-[500px] bg-petrol-700/20 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute inset-0 bg-[radial-gradient(#ffffff08_1px,transparent_1px)] [background-size:24px_24px] opacity-40 pointer-events-none"></div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Top Badges & Headings */}
        <div className="max-w-3xl mx-auto text-center mb-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-petrol-800/80 border border-petrol-700 text-sand-200 text-xs sm:text-sm font-medium mb-6 shadow-inner">
            <span className="w-2 h-2 rounded-full bg-terracotta-400 animate-pulse"></span>
            <span className="text-terracotta-400 font-semibold uppercase tracking-wider text-[11px]">
              B & W • Los Santos
            </span>
            <span className="text-stone-400">•</span>
            <span>Préparation Los Santos Customs</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-sand-50 font-serif leading-[1.15]">
            La location des bolides de Los Santos,{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-terracotta-400 via-amber-300 to-terracotta-300">
              par B & W.
            </span>
          </h1>

          <p className="mt-5 text-base sm:text-lg text-sand-300 max-w-2xl mx-auto leading-relaxed">
            Grotti, Pegassi, Pfister, Truffade, Benefactor, Übermacht... Réservez votre véhicule avec prépa Los Santos Customs (Niveau 1 à 5). Règlement en agence à la remise des clés (Espèces, Maze Bank ou Facture faction).
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-y-2 gap-x-6 text-xs text-sand-300">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              Toutes marques GTA 5 officielles
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              Config Tuning Niveaux 1 à 5
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              Retrait express LSIA, Legion Square & Vinewood
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              Annulation gratuite jusqu'à 2h avant
            </span>
          </div>
        </div>

        {/* Interactive Search & Booking Widget */}
        <div className="max-w-5xl mx-auto bg-petrol-900/90 backdrop-blur-xl border border-petrol-700/80 rounded-2xl p-4 sm:p-6 shadow-2xl relative">
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-petrol-800">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-400"></div>
              <span className="text-xs font-semibold uppercase tracking-wider text-sand-200">
                Recherche de disponibilité instantanée
              </span>
            </div>
            
            <label className="flex items-center gap-2 text-xs text-sand-300 cursor-pointer select-none">
              <input 
                type="checkbox" 
                checked={sameAgency}
                onChange={(e) => handleSameAgencyToggle(e.target.checked)}
                className="w-4 h-4 rounded text-terracotta-600 focus:ring-terracotta-500 border-petrol-700 bg-petrol-800"
              />
              <span>Restituer au même endroit</span>
            </label>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              
              {/* Pickup Agency */}
              <div className="bg-petrol-950/80 border border-petrol-800 rounded-xl p-3 focus-within:border-terracotta-500 transition-colors">
                <label className="flex items-center gap-1.5 text-[11px] font-semibold text-sand-400 uppercase tracking-wider mb-1">
                  <MapPin className="w-3.5 h-3.5 text-terracotta-400" />
                  Prise en charge
                </label>
                <select
                  value={pickupAgency}
                  onChange={(e) => handlePickupChange(e.target.value)}
                  className="w-full bg-transparent text-sand-100 font-medium text-xs sm:text-sm focus:outline-hidden cursor-pointer"
                >
                  {AGENCIES.map((agency) => (
                    <option key={agency.id} value={agency.id} className="bg-petrol-900 text-white">
                      {agency.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Return Agency (if different) */}
              {!sameAgency ? (
                <div className="bg-petrol-950/80 border border-petrol-800 rounded-xl p-3 focus-within:border-terracotta-500 transition-colors">
                  <label className="flex items-center gap-1.5 text-[11px] font-semibold text-sand-400 uppercase tracking-wider mb-1">
                    <MapPin className="w-3.5 h-3.5 text-terracotta-400" />
                    Restitution
                  </label>
                  <select
                    value={returnAgency}
                    onChange={(e) => setReturnAgency(e.target.value)}
                    className="w-full bg-transparent text-sand-100 font-medium text-xs sm:text-sm focus:outline-hidden cursor-pointer"
                  >
                    {AGENCIES.map((agency) => (
                      <option key={agency.id} value={agency.id} className="bg-petrol-900 text-white">
                        {agency.name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="bg-petrol-950/80 border border-petrol-800 rounded-xl p-3 focus-within:border-terracotta-500 transition-colors">
                  <label className="flex items-center gap-1.5 text-[11px] font-semibold text-sand-400 uppercase tracking-wider mb-1">
                    <CarIcon className="w-3.5 h-3.5 text-terracotta-400" />
                    Catégorie souhaitée
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as CarCategory)}
                    className="w-full bg-transparent text-sand-100 font-medium text-xs sm:text-sm focus:outline-hidden cursor-pointer"
                  >
                    <option value="Toutes" className="bg-petrol-900 text-white">Toutes catégories</option>
                    {categories.map((cat) => (
                      <option key={cat} value={cat} className="bg-petrol-900 text-white">
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Pickup Date & Time (Veille du retour) */}
              <div className="bg-petrol-950/80 border border-petrol-800 rounded-xl p-3 focus-within:border-terracotta-500 transition-colors">
                <label className="flex items-center gap-1.5 text-[11px] font-semibold text-sand-400 uppercase tracking-wider mb-1">
                  <Calendar className="w-3.5 h-3.5 text-terracotta-400" />
                  Départ (veille du retour)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={pickupDate}
                    onChange={(e) => handlePickupDateChange(e.target.value)}
                    className="w-full bg-transparent text-sand-100 text-xs sm:text-sm font-medium focus:outline-hidden"
                  />
                  <select
                    value={pickupTime}
                    onChange={(e) => setPickupTime(e.target.value)}
                    className="bg-transparent text-sand-300 text-xs focus:outline-hidden"
                  >
                    <option value="08:00" className="bg-petrol-900">08:00</option>
                    <option value="10:00" className="bg-petrol-900">10:00</option>
                    <option value="12:00" className="bg-petrol-900">12:00</option>
                    <option value="14:00" className="bg-petrol-900">14:00</option>
                    <option value="16:00" className="bg-petrol-900">16:00</option>
                    <option value="18:00" className="bg-petrol-900">18:00</option>
                    <option value="20:00" className="bg-petrol-900">20:00</option>
                  </select>
                </div>
              </div>

              {/* Return Date & Time */}
              <div className="bg-petrol-950/80 border border-petrol-800 rounded-xl p-3 focus-within:border-terracotta-500 transition-colors">
                <label className="flex items-center gap-1.5 text-[11px] font-semibold text-sand-400 uppercase tracking-wider mb-1">
                  <Calendar className="w-3.5 h-3.5 text-terracotta-400" />
                  Retour
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={returnDate}
                    onChange={(e) => handleReturnDateChange(e.target.value)}
                    className="w-full bg-transparent text-sand-100 text-xs sm:text-sm font-medium focus:outline-hidden"
                  />
                  <select
                    value={returnTime}
                    onChange={(e) => setReturnTime(e.target.value)}
                    className="bg-transparent text-sand-300 text-xs focus:outline-hidden"
                  >
                    <option value="10:00" className="bg-petrol-900">10:00</option>
                    <option value="12:00" className="bg-petrol-900">12:00</option>
                    <option value="14:00" className="bg-petrol-900">14:00</option>
                    <option value="16:00" className="bg-petrol-900">16:00</option>
                    <option value="18:00" className="bg-petrol-900">18:00</option>
                    <option value="20:00" className="bg-petrol-900">20:00</option>
                  </select>
                </div>
              </div>

            </div>

            {/* Bottom Form Action Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
              <div className="flex items-center gap-2 text-xs text-sand-300">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Réservation immédiate avec remise des clés en agence B & W.</span>
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={onExploreClick}
                  className="px-4 py-3 rounded-xl border border-petrol-700 hover:border-sand-400 text-sand-200 text-xs font-semibold transition-colors cursor-pointer w-full sm:w-auto text-center"
                >
                  Voir toute la flotte
                </button>

                <button
                  type="submit"
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-terracotta-600 to-terracotta-500 hover:from-terracotta-500 hover:to-terracotta-400 text-white font-semibold text-sm shadow-lg shadow-terracotta-900/40 hover:shadow-terracotta-600/30 transition-all flex items-center justify-center gap-2 cursor-pointer w-full sm:w-auto"
                >
                  <Search className="w-4 h-4" />
                  <span>Trouver un véhicule</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* Feature stats band */}
        <div className="mt-14 max-w-4xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          <div className="p-4 rounded-xl bg-petrol-900/40 border border-petrol-800/60">
            <div className="text-2xl font-bold text-sand-100 font-serif">6</div>
            <div className="text-xs text-sand-400 mt-0.5">Agences à San Andreas</div>
          </div>
          <div className="p-4 rounded-xl bg-petrol-900/40 border border-petrol-800/60">
            <div className="text-2xl font-bold text-sand-100 font-serif">100%</div>
            <div className="text-xs text-sand-400 mt-0.5">Annulation sans frais</div>
          </div>
          <div className="p-4 rounded-xl bg-petrol-900/40 border border-petrol-800/60">
            <div className="text-2xl font-bold text-sand-100 font-serif">&lt; 1 an</div>
            <div className="text-xs text-sand-400 mt-0.5">Âge moyen des véhicules</div>
          </div>
          <div className="p-4 rounded-xl bg-petrol-900/40 border border-petrol-800/60">
            <div className="text-2xl font-bold text-sand-100 font-serif">4.9 / 5</div>
            <div className="text-xs text-sand-400 mt-0.5">Satisfaction clients</div>
          </div>
        </div>

      </div>
    </section>
  );
};
