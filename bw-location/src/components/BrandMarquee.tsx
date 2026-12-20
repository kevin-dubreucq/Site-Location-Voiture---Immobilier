import React from 'react';
import { Car } from '../types';

const FALLBACK = ['Grotti', 'Pegassi', 'Pfister', 'Truffade', 'Benefactor', 'Übermacht', 'Annis', 'Bravado', 'Vapid', 'Dewbauchee', 'Ocelot', 'Coil'];

export const BrandMarquee: React.FC<{ cars: Car[] }> = ({ cars }) => {
  const brands = React.useMemo(() => {
    const fromFleet = Array.from(new Set(cars.map((c) => c.brand).filter(Boolean)));
    return fromFleet.length >= 6 ? fromFleet : FALLBACK;
  }, [cars]);
  const row = [...brands, ...brands];

  return (
    <div className="relative bg-ink-900 text-ember-400 overflow-hidden border-y border-ember-500/25" aria-label="Marques de la flotte">
      <div className="flex w-max animate-marquee py-5">
        {row.map((b, i) => (
          <span key={`${b}-${i}`} className="flex items-center font-display text-base sm:text-lg tracking-[0.18em] whitespace-nowrap px-8">
            {b}
            <span className="ml-12 w-1.5 h-1.5 rotate-45 bg-ember-500/60" aria-hidden="true" />
          </span>
        ))}
      </div>
    </div>
  );
};
