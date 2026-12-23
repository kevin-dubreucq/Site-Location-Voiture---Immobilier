import React, { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { uploadPhoto } from '../data/photo';
import { CarImage } from './ui/CarImage';

interface PhotoFieldProps {
  value: string;
  onChange: (url: string) => void;
  onBusyChange?: (busy: boolean) => void;
}

/** Photo d'un véhicule (admin) : fichier de l'appareil ou lien https. */
export const PhotoField: React.FC<PhotoFieldProps> = ({ value, onChange, onBusyChange }) => {
  const fileInput = useRef<HTMLInputElement>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const uploaded = value.startsWith('/photos/');
  const link = value.startsWith('https:') || !value.startsWith('/') ? value : '';

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // permet de reprendre le même fichier après une erreur
    if (!file) return;
    setSending(true);
    onBusyChange?.(true);
    setError(null);
    try {
      onChange(await uploadPhoto(file));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Envoi impossible.');
    } finally {
      setSending(false);
      onBusyChange?.(false);
    }
  };

  return (
    <div className="space-y-3">
      <CarImage src={value} alt="Aperçu de la photo" className="aspect-[16/10] w-full max-w-sm rounded-xl" />
      <input ref={fileInput} type="file" accept="image/*" onChange={pick} className="hidden" aria-label="Fichier de la photo" />
      <button
        type="button"
        disabled={sending}
        onClick={() => fileInput.current?.click()}
        className="h-11 px-4 inline-flex items-center gap-2 rounded-lg border border-sand-300 bg-white text-sm font-semibold text-petrol-950 hover:bg-sand-50 disabled:opacity-60 cursor-pointer"
      >
        <Upload className="w-4 h-4" /> {sending ? 'Envoi de la photo…' : 'Choisir une photo sur mon appareil'}
      </button>
      <label className="block text-xs font-semibold text-petrol-950">
        Ou un lien https
        <input
          type="url"
          value={link}
          onChange={(e) => onChange(e.target.value)}
          pattern="https://.*"
          maxLength={1000}
          title="Un lien qui commence par https://"
          placeholder={uploaded ? 'Photo envoyée depuis votre appareil' : 'https://…'}
          className="mt-1.5 w-full h-11 px-3 rounded-lg border border-sand-300 bg-white text-sm font-normal text-stone-800 focus:outline-hidden focus:border-terracotta-600 focus:ring-2 focus:ring-terracotta-500/30"
        />
      </label>
      {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
    </div>
  );
};
