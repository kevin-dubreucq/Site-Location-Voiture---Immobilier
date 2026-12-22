import { Logo } from './ui/Logo';
import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useBackToClose } from '../utils/useBackToClose';
import * as api from '../api';
import { Car } from '../types';
import { PhotoField } from './PhotoField';

interface CarPhotoModalProps {
  car: Car;
  onClose: () => void;
  onSaved: (cars: Car[]) => void;
}

/** Change la photo d'un véhicule de la flotte, même quand le catalogue vient de Google Sheets. */
export const CarPhotoModal: React.FC<CarPhotoModalProps> = ({ car, onClose, onSaved }) => {
  useBackToClose(true, onClose);
  const [url, setUrl] = useState(car.image);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const save = async (next: string | null) => {
    setSaving(true);
    setError(null);
    try {
      onSaved(await api.adminSetCarPhoto(car.id, next));
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Enregistrement impossible.');
      setSaving(false);
    }
  };

  const busy = saving || uploading;
  return (
    <div className="fixed inset-0 z-[60] bg-black/60 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="photo-title">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save(url.trim());
        }}
        className="bg-white text-stone-700 rounded-2xl w-full max-w-md max-h-full overflow-y-auto p-5 sm:p-6 space-y-5"
      >
        <div className="-mx-5 -mt-5 sm:-mx-6 sm:-mt-6 px-5 sm:px-6 py-3 bg-ink-950 flex items-center justify-between gap-3">
          <Logo className="h-10! shrink-0" />
          <h2 id="photo-title" className="flex-1 min-w-0 text-base font-bold font-serif text-white">Photo de {car.name}</h2>
          <button type="button" onClick={onClose} aria-label="Fermer" className="w-11 h-11 -mr-2 shrink-0 inline-flex items-center justify-center rounded-lg text-white hover:bg-white/10 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>
        <PhotoField value={url} onChange={setUrl} onBusyChange={setUploading} />
        {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={busy || !url.trim() || url === car.image}
            className="h-11 px-5 rounded-lg bg-ember-500 hover:bg-ember-400 disabled:bg-stone-300 disabled:text-stone-600 disabled:cursor-not-allowed text-ink-950 text-sm font-bold cursor-pointer"
          >
            {saving ? 'Enregistrement…' : 'Enregistrer'}
          </button>
          {car.customPhoto && (
            <button type="button" disabled={busy} onClick={() => save(null)} className="h-11 px-4 rounded-lg border border-sand-300 text-sm font-semibold text-stone-700 hover:bg-sand-50 disabled:opacity-60 cursor-pointer">
              Remettre la photo d’origine
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
