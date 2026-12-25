import React, { useState } from 'react';
import { Building2 } from 'lucide-react';

interface PropertyImageProps {
  src?: string;
  alt: string;
  className?: string;
}

/** Photo d'un bien immobilier, avec un fond de secours si elle manque ou ne charge pas. */
export const PropertyImage: React.FC<PropertyImageProps> = ({ src, alt, className = '' }) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = !src || failedSrc === src;

  return (
    <div className={`relative overflow-hidden bg-ink-800 ${className}`}>
      <div className="absolute inset-0 flex items-center justify-center text-white/15" aria-hidden="true">
        <Building2 className="w-1/4 h-1/4" strokeWidth={1.25} />
      </div>
      {!failed && (
        <img src={src} alt={alt} loading="lazy" onError={() => setFailedSrc(src)} className="relative w-full h-full object-cover" />
      )}
    </div>
  );
};
