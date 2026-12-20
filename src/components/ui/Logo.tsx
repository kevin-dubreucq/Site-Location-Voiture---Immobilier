import React from 'react';

/**
 * Logo officiel B&W (Véhicules · Immobilier), fourni par la direction.
 * - variant "nav"  : public/bw-logo-nav.png (sans le slogan, lisible en petit)
 * - variant "full" : public/bw-logo.png (logo complet avec « Véhicules · Immobilier »)
 * Favicon : public/favicon-32.png, apple-touch-icon.png.
 */
export const Logo: React.FC<{ variant?: 'nav' | 'full'; className?: string }> = ({ variant = 'nav', className = '' }) => {
  const full = variant === 'full';
  return (
    <img
      src={`${import.meta.env.BASE_URL}${full ? 'bw-logo.png' : 'bw-logo-nav.png'}`}
      alt="B&W Véhicules · Immobilier"
      width={full ? 181 : 109}
      height={full ? 96 : 52}
      className={`block w-auto ${full ? 'h-24' : 'h-[52px]'} select-none ${className}`}
      draggable={false}
    />
  );
};
