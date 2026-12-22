import React from 'react';
import { ArrowRight } from 'lucide-react';

/** Accueil : invite les particuliers à proposer leur véhicule. */
export const ListVehicleBanner: React.FC<{ onOpen: () => void }> = ({ onOpen }) => (
  <section className="bg-ink-900 text-bone border-b border-white/10">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
      <div className="max-w-2xl">
        <h2 className="font-display text-3xl sm:text-4xl text-white">
          Votre véhicule dort <span className="text-outline">au parking ?</span>
        </h2>
        <p className="mt-4 text-white/60 leading-relaxed">
          Confiez-le à B&W. Sur chaque location, 40 % vous reviennent, 40 % vont à B&W et 20 % partent en taxes.
        </p>
      </div>
      <button
        onClick={onOpen}
        className="h-12 px-6 rounded-md bg-ember-500 hover:bg-ember-400 text-ink-950 text-sm font-bold flex items-center gap-2 self-start lg:self-auto shrink-0 cursor-pointer"
      >
        Louer mon véhicule
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  </section>
);
