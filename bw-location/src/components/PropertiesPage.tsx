import React, { useState } from 'react';
import { MapPin } from 'lucide-react';
import { Property } from '../types';
import { DEAL_LABELS, PROPERTY_TYPES, propertyFacts, propertyPrice } from '../data/properties';
import { PropertyImage } from './ui/PropertyImage';
import { PropertyContacts } from './PropertyContacts';
import { PropertyDetailModal } from './PropertyDetailModal';

interface PropertiesPageProps {
  /** null : pas encore reçus du serveur */
  properties: Property[] | null;
}

const DEALS = ['tous', 'location', 'vente'] as const;

/** Page « Immobilier » : biens à louer et à vendre, visite sur rendez-vous par téléphone. */
export const PropertiesPage: React.FC<PropertiesPageProps> = ({ properties }) => {
  const [deal, setDeal] = useState<(typeof DEALS)[number]>('tous');
  const [type, setType] = useState('Tous');
  const [open, setOpen] = useState<Property | null>(null);

  const all = properties ?? [];
  const types = PROPERTY_TYPES.filter((t) => all.some((p) => p.type === t));
  const shown = all
    .filter((p) => (deal === 'tous' || p.deal === deal) && (type === 'Tous' || p.type === type))
    .sort((a, b) => Number(a.status === 'réservé') - Number(b.status === 'réservé'));

  return (
    <section className="py-10 sm:py-20 bg-ink-900 text-bone min-h-[70vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="font-display text-[32px] sm:text-5xl text-white">
          L’immobilier <span className="text-outline">avec B&W</span>
        </h1>
        <p className="mt-5 max-w-2xl text-white/65 leading-relaxed">
          Des biens à louer et à vendre à San Andreas. Choisissez, appelez-nous, et nous fixons la visite ensemble.
        </p>

        {properties === null && <p className="mt-12 text-white/65" role="status">Chargement des biens…</p>}

        {properties?.length === 0 && (
          <div className="mt-12 max-w-2xl rounded-lg border border-white/10 bg-ink-950 p-6 sm:p-8">
            <h2 className="font-serif font-bold text-xl text-white">Aucun bien en ligne pour l’instant</h2>
            <p className="mt-2 mb-6 text-white/65 leading-relaxed">
              Vous cherchez un logement ou un local ? Appelez-nous et dites-nous ce qu’il vous faut.
            </p>
            <PropertyContacts />
          </div>
        )}

        {all.length > 0 && (
          <>
            <div className="mt-10 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
              <div className="flex gap-2" role="group" aria-label="Location ou vente">
                {DEALS.map((d) => (
                  <button
                    key={d}
                    onClick={() => setDeal(d)}
                    aria-pressed={deal === d}
                    className={`h-11 px-4 rounded-md text-sm font-semibold cursor-pointer ${
                      deal === d ? 'bg-ember-500 text-ink-950' : 'border border-white/15 text-white/80 hover:border-white/35'
                    }`}
                  >
                    {d === 'tous' ? 'Tous' : DEAL_LABELS[d]}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-3 text-sm text-white/65">
                Type
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="h-11 px-3 rounded-md border border-white/15 bg-ink-950 text-white max-sm:flex-1"
                >
                  {['Tous', ...types].map((t) => <option key={t}>{t}</option>)}
                </select>
              </label>
            </div>

            {shown.length === 0 && <p className="mt-10 text-white/65" role="status">Aucun bien ne correspond à ces filtres.</p>}

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {shown.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setOpen(p)}
                  className="text-left flex flex-col rounded-lg border border-white/10 hover:border-white/30 overflow-hidden bg-ink-950 transition-colors cursor-pointer"
                >
                  <div className="relative w-full">
                    <PropertyImage src={p.photos[0]} alt={p.title} className="aspect-[16/10]" />
                    <span className={`absolute top-3 left-3 px-2.5 py-1 rounded-sm text-xs font-bold ${p.status === 'réservé' ? 'bg-bone text-ink-950' : 'bg-ember-500 text-ink-950'}`}>
                      {p.status === 'réservé' ? 'Réservé' : DEAL_LABELS[p.deal]}
                    </span>
                  </div>
                  <div className="p-5 flex-1 w-full flex flex-col">
                    <div className="font-serif font-bold text-xl text-white break-words">{p.title}</div>
                    <div className="mt-1 flex items-center gap-1.5 text-sm text-white/60">
                      <MapPin className="w-3.5 h-3.5 shrink-0" /> {p.district} · {p.type}
                    </div>
                    <div className="mt-3 text-sm text-white/60">{propertyFacts(p).join(' · ')}</div>
                    <div className="mt-auto pt-4 font-mono text-lg text-white">{propertyPrice(p)}</div>
                  </div>
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {open && <PropertyDetailModal property={open} onClose={() => setOpen(null)} />}
    </section>
  );
};
