import React from 'react';
import { Car as CarType } from '../types';
import { Layers, Sparkles, Crown, Flame, Shield, Mountain, Zap, ArrowRight } from 'lucide-react';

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
    <section id="collections" className="py-16 bg-petrol-950 text-white border-y border-petrol-800 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-terracotta-500/20 border border-terracotta-500/30 text-terracotta-400 text-xs font-semibold uppercase tracking-wider mb-3">
              <Layers className="w-3.5 h-3.5" />
              Menu par Collection
            </div>
            <h2 className="text-3xl sm:text-4xl font-serif font-bold text-sand-50">
              Explorez nos Collections B & W
            </h2>
            <p className="mt-2 text-sand-300 text-sm sm:text-base max-w-2xl">
              Sélectionnez une collection thématique pour trier instantanément notre flotte selon votre style de conduite à Los Santos.
            </p>
          </div>

          <button
            onClick={() => handleSelect('Toutes')}
            className={`px-4 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-2 self-start md:self-auto ${
              selectedCollection === 'Toutes'
                ? 'bg-terracotta-600 text-white shadow-md'
                : 'bg-petrol-900 text-sand-200 border border-petrol-700 hover:border-terracotta-400'
            }`}
          >
            <span>Toutes les collections ({cars.length})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Collections Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {availableCollections.map((colName) => {
            const count = cars.filter((c) => c.collection === colName).length;
            const meta = getCollectionMeta(colName);
            const Icon = meta.icon;
            const isActive = selectedCollection === colName;

            return (
              <button
                key={colName}
                onClick={() => handleSelect(colName)}
                className={`text-left p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between group ${
                  isActive
                    ? 'bg-gradient-to-br from-terracotta-600 to-terracotta-700 border-terracotta-400 shadow-xl scale-[1.02]'
                    : `bg-gradient-to-br ${meta.accent} bg-petrol-900/80 hover:bg-petrol-900 hover:border-terracotta-400/70`
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      isActive ? 'bg-white/20 text-white' : 'bg-petrol-950/80 border border-petrol-800'
                    }`}>
                      <Icon className={`w-5 h-5 ${isActive ? 'text-white' : meta.iconColor}`} />
                    </div>
                    <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                      isActive
                        ? 'bg-white text-terracotta-700'
                        : 'bg-petrol-950/80 text-sand-200 border border-petrol-800'
                    }`}>
                      {count} véhicule{count > 1 ? 's' : ''}
                    </span>
                  </div>

                  <h3 className="font-serif font-bold text-base text-white mb-1">
                    {colName}
                  </h3>
                  <p className={`text-xs leading-relaxed ${
                    isActive ? 'text-sand-100' : 'text-sand-300'
                  }`}>
                    {meta.desc}
                  </p>
                </div>

                <div className={`mt-4 pt-3 border-t flex items-center justify-between text-[11px] font-semibold ${
                  isActive ? 'border-white/20 text-white' : 'border-petrol-800 text-terracotta-400 group-hover:text-terracotta-300'
                }`}>
                  <span>{isActive ? 'Collection sélectionnée' : 'Voir la collection'}</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </button>
            );
          })}
        </div>

      </div>
    </section>
  );
};
