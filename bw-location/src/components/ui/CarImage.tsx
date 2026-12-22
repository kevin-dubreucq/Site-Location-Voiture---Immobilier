import React, { useState } from 'react';
import { CarFront } from 'lucide-react';

interface CarImageProps {
  src?: string;
  alt: string;
  className?: string;
  eager?: boolean;
}

/**
 * Photo de véhicule avec un fond de secours (photo absente, lien cassé, chargement lent) :
 * la carte garde son allure même sans image.
 */
export const CarImage: React.FC<CarImageProps> = ({ src, alt, className = '', eager = false }) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = !src || failedSrc === src; // une nouvelle photo a droit à un nouvel essai

  return (
    <div className={`relative overflow-hidden bg-[radial-gradient(120%_90%_at_50%_100%,#2a2f38_0%,#111317_55%,#0a0b0d_100%)] ${className}`}>
      <div className="absolute inset-0 flex items-center justify-center text-white/10" aria-hidden="true">
        <CarFront className="w-1/4 h-1/4 min-w-10 min-h-10" strokeWidth={1.25} />
      </div>
      {!failed && (
        <img
          src={src}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          onError={() => setFailedSrc(src)}
          className="relative w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
        />
      )}
    </div>
  );
};
