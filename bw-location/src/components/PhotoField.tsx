import React from 'react';
import { CarImage } from './ui/CarImage';

interface PhotoFieldProps {
  value: string;
  onChange: (url: string) => void;
}

/** Photo d'un véhicule (admin) : un lien https, affiché en aperçu. */
export const PhotoField: React.FC<PhotoFieldProps> = ({ value, onChange }) => {
  const uploaded = value.startsWith('/photos/');
  const link = value.startsWith('https:') || !value.startsWith('/') ? value : '';

  return (
    <div className="space-y-3">
      <CarImage src={value} alt="Aperçu de la photo" className="aspect-[16/10] w-full max-w-sm rounded-xl" />
      <label className="block text-xs font-semibold text-petrol-950">
        Lien de la photo
        <input
          type="url"
          value={link}
          onChange={(e) => onChange(e.target.value)}
          pattern="https://.*"
          maxLength={1000}
          title="Un lien qui commence par https://"
          placeholder={uploaded ? 'Photo déjà enregistrée sur le site' : 'https://…'}
          className="mt-1.5 w-full h-11 px-3 rounded-lg border border-sand-300 bg-white text-sm font-normal text-stone-800 focus:outline-hidden focus:border-terracotta-600 focus:ring-2 focus:ring-terracotta-500/30"
        />
      </label>
      <p className="text-xs text-stone-500">Prenez un lien direct vers l’image, sur un hébergeur stable. Un lien Discord expire au bout de quelque temps.</p>
    </div>
  );
};
