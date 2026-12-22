import React from 'react';
import { ArrowRight, Star } from 'lucide-react';
import { Car } from '../types';
import { CarImage } from './ui/CarImage';
import { SectionHeading } from './ui/SectionHeading';

interface FeaturedSelectionProps {
  cars: Car[];
  onDetails: (car: Car) => void;
  onBrowseCatalog: () => void;
}

/** Trois coups de cœur sur l’accueil, avec un accès direct au catalogue complet. */
export const FeaturedSelection: React.FC<FeaturedSelectionProps> = ({ cars, onDetails, onBrowseCatalog }) => {
  const picks = [...cars].filter((c) => c.available).sort((a, b) => b.rating - a.rating || b.reviewsCount - a.reviewsCount).slice(0, 3);
  if (picks.length === 0) return null;
  const hasRatings = picks.some((c) => c.reviewsCount > 0);

  return (
    <section className="relative py-14 sm:py-24 bg-ink-900 text-bone border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          index="02"
          eyebrow="Sélection du moment"
          title={hasRatings ? <>Les mieux <span className="text-outline">notés</span></> : <>Nos coups de <span className="text-outline">cœur</span></>}
          aside={
            <button
              onClick={onBrowseCatalog}
              className="h-11 px-5 rounded-md bg-white text-ink-950 text-[13px] font-bold flex items-center gap-2 cursor-pointer hover:bg-bone"
            >
              Tout le catalogue · {cars.length}
              <ArrowRight className="w-4 h-4" />
            </button>
          }
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {picks.map((car) => (
            <button
              key={car.id}
              onClick={() => onDetails(car)}
              className="group text-left rounded-lg border border-white/10 hover:border-white/30 overflow-hidden bg-ink-950 transition-colors cursor-pointer"
            >
              <div className="relative">
                <CarImage src={car.image} alt={car.name} className="aspect-[16/10]" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-transparent to-transparent" />
                {car.reviewsCount > 0 && (
                  <span className="absolute top-3 right-3 flex items-center gap-1 px-2 py-1 rounded-sm bg-ink-950/75 border border-white/10 text-[11px] font-mono text-white">
                    <Star className="w-3 h-3 fill-ember-500 text-ember-500" />
                    {car.rating.toLocaleString('fr-FR')}
                  </span>
                )}
              </div>
              <div className="p-5 flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[10px] uppercase tracking-[0.18em] text-white/45">{car.category}</div>
                  <div className="font-display text-xl text-white mt-1 truncate">{car.name}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono text-xl text-white">{car.pricePerDay} €</div>
                  <div className="text-[11px] text-white/40">/ jour</div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
