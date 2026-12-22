import React from 'react';
import { Car as CarType } from '../types';
import { Sparkles, Crown, Flame, Shield, Mountain, Zap, ArrowRight, Gauge, Trophy, Car, Bike, Building2, Truck } from 'lucide-react';
import { SectionHeading } from './ui/SectionHeading';
import { CarImage } from './ui/CarImage';

interface CollectionsMenuProps {
  cars: CarType[];
  collections: string[];
  selectedCollection: string;
  onSelectCollection: (collection: string) => void;
}

const getCollectionMeta = (name: string) => {
  switch (name) {
    case 'Prestige & Diamond':
      return {
        icon: Crown,
        desc: 'Hypercars, GT d’exception et bolides du Diamond Casino',
        accent: 'from-amber-500/20 to-terracotta-500/20 border-amber-400/30',
        iconColor: 'text-amber-400',
      };
    case 'Sport & Drift':
      return {
        icon: Flame,
        desc: 'Coupés sportifs, légendes JDM et muscle cars préparées',
        accent: 'from-terracotta-500/20 to-rose-500/20 border-terracotta-400/30',
        iconColor: 'text-terracotta-400',
      };
    case 'Exécutive & VIP':
      return {
        icon: Shield,
        desc: 'Berlines blindées et convois officiels de Los Santos',
        accent: 'from-sky-500/20 to-petrol-700/30 border-sky-400/30',
        iconColor: 'text-sky-400',
      };
    case 'Off-Road & SUV':
      return {
        icon: Mountain,
        desc: 'Super-SUV et 4x4 taillés pour Blaine County et Vinewood',
        accent: 'from-emerald-500/20 to-petrol-700/30 border-emerald-400/30',
        iconColor: 'text-emerald-400',
      };
    case 'Électrique Futur':
      return {
        icon: Zap,
        desc: 'Accélérations silencieuses et motorisations 100% électriques',
        accent: 'from-cyan-500/20 to-emerald-500/20 border-cyan-400/30',
        iconColor: 'text-cyan-400',
      };
    case 'Fast & Furious':
      return {
        icon: Gauge,
        desc: 'Les préparations street racing inspirées de la saga',
        accent: 'from-rose-500/20 to-petrol-700/30 border-rose-400/30',
        iconColor: 'text-rose-400',
      };
    case 'Cars':
      return {
        icon: Trophy,
        desc: 'Flash McQueen, Martin, Sally et toute la bande de Radiator Springs',
        accent: 'from-amber-500/20 to-petrol-700/30 border-amber-400/30',
        iconColor: 'text-amber-400',
      };
    case 'Classiques & Lowriders':
      return {
        icon: Car,
        desc: 'Anciennes de caractère et lowriders pour parader sur Vinewood',
        accent: 'from-terracotta-500/20 to-petrol-700/30 border-terracotta-400/30',
        iconColor: 'text-terracotta-400',
      };
    case 'Motos':
      return {
        icon: Bike,
        desc: 'Choppers, tout-terrain et sportives sur deux roues',
        accent: 'from-sky-500/20 to-petrol-700/30 border-sky-400/30',
        iconColor: 'text-sky-400',
      };
    case 'Citadines':
      return {
        icon: Building2,
        desc: 'Petites, maniables et économiques pour la ville',
        accent: 'from-emerald-500/20 to-petrol-700/30 border-emerald-400/30',
        iconColor: 'text-emerald-400',
      };
    case 'Transport & Utilitaires':
      return {
        icon: Truck,
        desc: 'Camions, vans, dépanneuse et remorques pour vos chantiers',
        accent: 'from-cyan-500/20 to-petrol-700/30 border-cyan-400/30',
        iconColor: 'text-cyan-400',
      };
    default:
      return {
        icon: Sparkles,
        desc: 'Collection exclusive ajoutée par notre équipe B & W',
        accent: 'from-terracotta-500/20 to-amber-500/20 border-terracotta-400/30',
        iconColor: 'text-terracotta-400',
      };
  }
};

export const CollectionsMenu: React.FC<CollectionsMenuProps> = ({
  cars,
  collections,
  selectedCollection,
  onSelectCollection,
}) => {
  const availableCollections = React.useMemo(() => {
    const set = new Set<string>(collections);
    cars.forEach((car) => {
      if (car.collection && car.collection.trim() !== '') {
        set.add(car.collection.trim());
      }
    });
    return Array.from(set);
  }, [cars, collections]);

  const handleSelect = (col: string) => {
    onSelectCollection(col);
    const fleetEl = document.getElementById('flotte');
    if (fleetEl) {
      fleetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section id="collections" className="relative py-14 sm:py-24 bg-ink-950 text-bone border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          index="01"
          eyebrow="Collections"
          title={<>Choisissez <span className="text-outline">votre style</span></>}
          intro="Chaque collection regroupe des modèles pensés pour un usage : parader sur Vinewood, drifter sur les quais, escorter un convoi ou partir dans le comté."
          aside={
            <button
              onClick={() => handleSelect('Toutes')}
              className={`h-11 px-5 rounded-md text-[13px] font-semibold transition-colors cursor-pointer flex items-center gap-2 ${
                selectedCollection === 'Toutes'
                  ? 'bg-white text-ink-950'
                  : 'border border-white/15 text-white hover:border-white/35'
              }`}
            >
              Toute la flotte · {cars.length}
              <ArrowRight className="w-4 h-4" />
            </button>
          }
        />

        <div className="max-sm:-mx-4 max-sm:px-4 max-sm:scroll-px-4 max-sm:flex max-sm:overflow-x-auto max-sm:snap-x max-sm:snap-mandatory no-scrollbar sm:grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {availableCollections.map((colName, i) => {
            const inCollection = cars.filter((c) => c.collection === colName);
            const count = inCollection.length;
            const cover = [...inCollection].sort((a, b) => b.rating - a.rating)[0];
            const meta = getCollectionMeta(colName);
            const Icon = meta.icon;
            const isActive = selectedCollection === colName;

            return (
              <button
                key={colName}
                onClick={() => handleSelect(colName)}
                aria-pressed={isActive}
                className={`group relative max-sm:w-[76%] max-sm:shrink-0 max-sm:snap-start text-left rounded-lg overflow-hidden border transition-colors cursor-pointer min-h-[220px] sm:min-h-[280px] flex flex-col justify-end ${
                  isActive ? 'border-ember-500 ring-1 ring-ember-500/50' : 'border-white/10 hover:border-white/30'
                }`}
              >
                <CarImage src={cover?.image} alt="" className="absolute inset-0 brightness-105" />
                <div className={`absolute inset-0 ${isActive ? 'bg-gradient-to-t from-ink-950 via-ink-950/50 to-ember-500/15' : 'bg-gradient-to-t from-ink-950 via-ink-950/50 to-transparent'}`} />

                <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                  <span className="font-mono text-xs text-white/90 [text-shadow:0_1px_3px_rgb(0_0_0/0.8)]">{String(i + 1).padStart(2, '0')}</span>
                  <span className="w-9 h-9 rounded-md bg-ink-950/60 backdrop-blur-sm border border-white/15 flex items-center justify-center">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-white' : meta.iconColor}`} />
                  </span>
                </div>

                <div className="relative p-5">
                  <div className="font-mono text-[11px] text-white/70 mb-2">
                    {count} véhicule{count > 1 ? 's' : ''}
                  </div>
                  <h3 className="font-display text-xl text-white leading-none">{colName}</h3>
                  <p className="text-xs text-white/65 leading-relaxed mt-2 line-clamp-2">{meta.desc}</p>
                  <div className="mt-4 flex items-center gap-1.5 text-[12px] font-semibold text-white">
                    <span className={isActive ? 'text-ember-400' : ''}>{isActive ? 'Collection affichée' : 'Voir la collection'}</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
