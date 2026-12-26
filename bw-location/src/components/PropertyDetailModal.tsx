import React, { useEffect, useState } from 'react';
import { MapPin, X } from 'lucide-react';
import { Property } from '../types';
import { DEAL_LABELS, propertyFacts, propertyPrice } from '../data/properties';
import { dollars } from '../utils/accounting';
import { useBackToClose } from '../utils/useBackToClose';
import { Logo } from './ui/Logo';
import { PropertyImage } from './ui/PropertyImage';
import { PropertyContacts } from './PropertyContacts';

interface PropertyDetailModalProps {
  property: Property;
  onClose: () => void;
}

/** Fiche d'un bien : photos, description et numéros à appeler pour visiter. */
export const PropertyDetailModal: React.FC<PropertyDetailModalProps> = ({ property: p, onClose }) => {
  useBackToClose(true, onClose);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6 sm:py-10 bg-black/70 backdrop-blur-xs animate-fadeIn m-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="property-title"
    >
      <div className="relative w-full max-w-2xl max-h-full flex flex-col bg-white text-stone-700 rounded-2xl shadow-2xl border border-sand-300 overflow-hidden m-panel">
        <div className="shrink-0 flex items-center justify-between gap-4 px-5 py-3 bg-ink-950 border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <Logo className="shrink-0" />
            <span className="text-sm font-semibold text-white truncate">Fiche du bien</span>
          </div>
          <button
            onClick={onClose}
            className="shrink-0 m-close w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto m-body m-read">
          <PropertyImage src={p.photos[active]} alt={p.title} className="aspect-[16/10]" />
          {p.photos.length > 1 && (
            <div className="flex gap-2 p-3 overflow-x-auto bg-sand-100">
              {p.photos.map((src, i) => (
                <button
                  key={i}
                  onClick={() => setActive(i)}
                  aria-label={`Photo ${i + 1}`}
                  aria-current={i === active}
                  className={`shrink-0 rounded-md overflow-hidden border-2 cursor-pointer ${i === active ? 'border-ember-500' : 'border-transparent'}`}
                >
                  <PropertyImage src={src} alt="" className="w-20 h-14" />
                </button>
              ))}
            </div>
          )}

          <div className="p-5 sm:p-6 space-y-5">
            <div>
              <p className="text-xs font-semibold text-ember-600">
                {DEAL_LABELS[p.deal]} · {p.type}
                {p.status === 'réservé' && ' · Réservé'}
              </p>
              <h2 id="property-title" className="mt-1 text-2xl sm:text-3xl font-bold font-serif text-petrol-950 break-words">{p.title}</h2>
              <p className="mt-1.5 flex items-center gap-1.5 text-sm text-stone-600"><MapPin className="w-4 h-4 shrink-0" /> {p.district}</p>
            </div>

            <div>
              <p className="text-2xl font-bold font-serif text-petrol-950">{propertyPrice(p)}</p>
              {p.deposit > 0 && <p className="text-sm text-stone-600">Caution : {dollars(p.deposit)}</p>}
            </div>

            {propertyFacts(p).length > 0 && <p className="text-sm text-stone-700">{propertyFacts(p).join(' · ')}</p>}
            {p.description && <p className="text-sm leading-relaxed break-words">{p.description}</p>}

            <div className="pt-5 border-t border-sand-200">
              <h3 className="font-serif font-bold text-petrol-950">{p.status === 'réservé' ? 'Ce bien est réservé' : 'Visiter ce bien'}</h3>
              <p className="mt-1 mb-4 text-sm">
                {p.status === 'réservé' ? 'Appelez-nous pour savoir s’il se libère' : 'Appelez-nous pour fixer un rendez-vous'}, avec la référence{' '}
                <strong className="font-mono text-petrol-950">{p.id}</strong>.
              </p>
              <PropertyContacts light />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
