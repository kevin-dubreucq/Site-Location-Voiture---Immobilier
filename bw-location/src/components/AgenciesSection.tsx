import React, { useState } from 'react';
import { AGENCIES } from '../data/agencies';
import { 
  MapPin, 
  Phone, 
  Clock, 
  Car, 
  Sparkles, 
  ExternalLink,
  Navigation
} from 'lucide-react';

export const AgenciesSection: React.FC = () => {
  const [selectedCity, setSelectedCity] = useState<string>('Toutes');

  const cities = ['Toutes', 'Paris', 'Lyon', 'Marseille', 'Bordeaux', 'Nice', 'Genève'];

  const filteredAgencies = selectedCity === 'Toutes'
    ? AGENCIES
    : AGENCIES.filter(a => a.city === selectedCity);

  return (
    <section id="agences" className="py-20 bg-sand-100/60 border-b border-sand-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Heading */}
        <div className="text-center max-w-3xl mx-auto mb-14">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sand-200 text-petrol-900 text-xs font-semibold uppercase tracking-wider mb-3">
            <MapPin className="w-3.5 h-3.5 text-terracotta-600" />
            Réseau Prestige France & Suisse
          </div>
          <h2 className="text-3xl sm:text-4xl font-serif font-bold text-petrol-950">
            Nos agences en aéroports & gares TGV
          </h2>
          <p className="mt-3 text-stone-600 text-sm sm:text-base">
            Des comptoirs idéalement situés au plus près de vos arrivées, avec service voiturier et bornes rapides 24/7.
          </p>

          {/* City filter pills */}
          <div className="flex items-center justify-center gap-2 flex-wrap mt-6">
            {cities.map((city) => (
              <button
                key={city}
                onClick={() => setSelectedCity(city)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  selectedCity === city
                    ? 'bg-petrol-900 text-white shadow-xs'
                    : 'bg-white text-stone-600 border border-sand-300 hover:bg-sand-100'
                }`}
              >
                {city}
              </button>
            ))}
          </div>
        </div>

        {/* Agencies Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredAgencies.map((agency) => (
            <div
              key={agency.id}
              className="bg-white rounded-2xl p-6 border border-sand-200 shadow-2xs hover:shadow-md hover:border-terracotta-400 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-terracotta-600 bg-terracotta-50 px-2.5 py-0.5 rounded-full">
                    {agency.type}
                  </span>
                  {agency.badge && (
                    <span className="text-[10px] font-semibold bg-petrol-900 text-sand-100 px-2 py-0.5 rounded-full">
                      {agency.badge}
                    </span>
                  )}
                </div>

                <h3 className="text-base font-bold text-petrol-950 font-serif mb-2">
                  {agency.name}
                </h3>

                <p className="text-xs text-stone-500 mb-4 flex items-start gap-2">
                  <Navigation className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
                  <span>{agency.address}</span>
                </p>

                <div className="space-y-2 text-xs text-stone-600 border-t border-sand-100 pt-3">
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-stone-400" />
                    <span>{agency.hours}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-stone-400" />
                    <a href={`tel:${agency.phone.replace(/[^0-9+]/g, '')}`} className="hover:text-terracotta-600 font-medium">
                      {agency.phone}
                    </a>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-sand-100 flex items-center justify-between text-xs">
                <span className="text-stone-500 flex items-center gap-1.5">
                  <Car className="w-3.5 h-3.5 text-emerald-600" />
                  <strong className="text-petrol-950">{agency.availableVehicles}</strong> véhicules disponibles
                </span>
                
                <span className="text-terracotta-600 font-semibold text-[11px]">
                  Retrait express &lt; 5 min
                </span>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};
