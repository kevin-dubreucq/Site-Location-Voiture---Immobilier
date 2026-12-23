import React from 'react';
import { ArrowRight } from 'lucide-react';

/** Accueil : ouvre la page Immobilier. */
export const PropertyBanner: React.FC<{ onOpen: () => void }> = ({ onOpen }) => (
  <section className="bg-ink-950 text-bone border-b border-white/10">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
      <div className="max-w-2xl">
        <h2 className="font-display text-3xl sm:text-4xl text-white">
          B&W, c’est aussi <span className="text-outline">l’immobilier</span>
        </h2>
        <p className="mt-4 text-white/60 leading-relaxed">
          Appartements, maisons, bureaux et locaux à San Andreas. Regardez les biens en ligne, puis appelez-nous pour une visite.
        </p>
      </div>
      <button
        onClick={onOpen}
        className="h-12 px-6 rounded-md border border-white/20 hover:border-white/40 text-white text-sm font-bold flex items-center gap-2 self-start lg:self-auto shrink-0 cursor-pointer"
      >
        Voir l’immobilier
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  </section>
);
