import React, { useRef, useState } from 'react';
import { ArrowLeft, Trash2, Upload } from 'lucide-react';
import { AdminProperty, PropertyInput } from '../types';
import { DEAL_LABELS, MAX_PROPERTY_PHOTOS, PROPERTY_TYPES } from '../data/properties';
import { uploadPhoto } from '../data/photo';
import { PropertyImage } from './ui/PropertyImage';

interface PropertyFormProps {
  /** Bien à modifier. Absent : nouveau bien. */
  property?: AdminProperty;
  onSubmit: (input: PropertyInput) => Promise<void>;
  onCancel: () => void;
}

const inputCls =
  'mt-1.5 w-full h-11 px-3 rounded-lg border border-sand-300 bg-white text-sm font-normal text-stone-800 focus:outline-hidden focus:border-terracotta-600 focus:ring-2 focus:ring-terracotta-500/30';
const areaCls = `${inputCls} h-auto! py-2.5`;
const labelCls = 'block text-xs font-semibold text-petrol-950';
const smallBtn = 'h-9 max-sm:h-11 px-2.5 inline-flex items-center gap-1 rounded-lg border border-sand-300 text-xs font-semibold text-stone-700 hover:bg-sand-50 cursor-pointer';

/** Ajout ou modification d'un bien immobilier (admin). */
export const PropertyForm: React.FC<PropertyFormProps> = ({ property, onSubmit, onCancel }) => {
  const [f, setF] = useState({
    title: property?.title ?? '',
    type: property?.type ?? '',
    deal: property?.deal ?? ('location' as PropertyInput['deal']),
    status: property?.status ?? ('brouillon' as PropertyInput['status']),
    district: property?.district ?? '',
    price: property ? String(property.price) : '',
    deposit: property?.deposit ? String(property.deposit) : '',
    rooms: property?.rooms ? String(property.rooms) : '',
    parking: property?.parking ? String(property.parking) : '',
    furnished: property?.furnished ?? false,
    photos: property?.photos ?? [],
    description: property?.description ?? '',
    privateNote: property?.privateNote ?? '',
  });
  const [link, setLink] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  type Field = keyof typeof f;
  const set = <K extends Field>(key: K, value: (typeof f)[K]) => setF((prev) => ({ ...prev, [key]: value }));
  const text = (key: Exclude<Field, 'furnished' | 'photos'>) => ({
    value: f[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setF((prev) => ({ ...prev, [key]: e.target.value })),
  });
  const addPhoto = (url: string) => setF((prev) => ({ ...prev, photos: [...prev.photos, url] }));
  const full = f.photos.length >= MAX_PROPERTY_PHOTOS;

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // permet de reprendre le même fichier après une erreur
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      addPhoto(await uploadPhoto(file));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Envoi de la photo impossible.');
    } finally {
      setUploading(false);
    }
  };

  const addLink = () => {
    const url = link.trim();
    if (!url.startsWith('https://')) {
      setError('Le lien de la photo doit commencer par https://');
      return;
    }
    setError(null);
    addPhoto(url);
    setLink('');
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        ...f,
        price: Number(f.price),
        deposit: f.deal === 'location' ? Number(f.deposit) : 0,
        rooms: Number(f.rooms),
        parking: Number(f.parking),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Enregistrement impossible.');
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="bg-white text-stone-700 rounded-2xl border border-sand-200 p-4 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold font-serif text-petrol-950">{property ? `Modifier ${property.id}` : 'Nouveau bien'}</h2>
        <button type="button" onClick={onCancel} className={smallBtn}><ArrowLeft className="w-3.5 h-3.5" /> Retour à la liste</button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <label className={`${labelCls} sm:col-span-2`}>Titre<input required maxLength={80} {...text('title')} className={inputCls} /></label>
        <label className={labelCls}>
          Type de bien
          <select required {...text('type')} className={inputCls}>
            <option value="" disabled>Choisir…</option>
            {PROPERTY_TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <label className={labelCls}>Quartier (visible sur le site)<input required maxLength={60} {...text('district')} className={inputCls} /></label>

        <label className={labelCls}>
          Location ou vente
          <select {...text('deal')} className={inputCls}>
            <option value="location">{DEAL_LABELS.location}</option>
            <option value="vente">{DEAL_LABELS.vente}</option>
          </select>
        </label>
        <label className={labelCls}>
          {f.deal === 'location' ? 'Loyer par semaine (€)' : 'Prix de vente (€)'}
          <input required type="number" min={1} step={1} {...text('price')} className={inputCls} />
        </label>
        {f.deal === 'location' && (
          <label className={labelCls}>Caution (€, facultatif)<input type="number" min={0} step={1} {...text('deposit')} className={inputCls} /></label>
        )}
        <label className={labelCls}>
          Statut
          <select {...text('status')} className={inputCls}>
            <option value="brouillon">Brouillon (invisible)</option>
            <option value="disponible">Disponible (en ligne)</option>
            <option value="réservé">Réservé (en ligne)</option>
            <option value="conclu">{f.deal === 'location' ? 'Loué' : 'Vendu'} (invisible)</option>
          </select>
        </label>

        <label className={labelCls}>Pièces (facultatif)<input type="number" min={0} max={100} step={1} {...text('rooms')} className={inputCls} /></label>
        <label className={labelCls}>Places de stationnement<input type="number" min={0} max={100} step={1} {...text('parking')} className={inputCls} /></label>
        <label className="flex items-center gap-2.5 min-h-11 self-end text-sm text-stone-800 cursor-pointer">
          <input type="checkbox" checked={f.furnished} onChange={(e) => set('furnished', e.target.checked)} className="w-5 h-5 accent-terracotta-600" />
          Meublé
        </label>
      </div>

      <fieldset className="space-y-3">
        <legend className={labelCls}>Photos ({f.photos.length} sur {MAX_PROPERTY_PHOTOS}). La première sert de couverture.</legend>
        {f.photos.length > 0 && (
          <ul className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {f.photos.map((src, i) => (
              <li key={`${src}-${i}`} className="space-y-1.5">
                <PropertyImage src={src} alt={`Photo ${i + 1}`} className="aspect-[16/10] rounded-lg" />
                <div className="flex flex-wrap gap-1.5">
                  {i > 0 && (
                    <button type="button" onClick={() => set('photos', [src, ...f.photos.filter((_, j) => j !== i)])} className={smallBtn}>Couverture</button>
                  )}
                  <button type="button" aria-label={`Retirer la photo ${i + 1}`} onClick={() => set('photos', f.photos.filter((_, j) => j !== i))} className={smallBtn}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {!full && (
          <div className="flex flex-col sm:flex-row gap-3">
            <input ref={fileInput} type="file" accept="image/*" onChange={pick} className="hidden" aria-label="Fichier de la photo" />
            <button type="button" disabled={uploading} onClick={() => fileInput.current?.click()} className="h-11 px-4 inline-flex items-center justify-center gap-2 rounded-lg border border-sand-300 text-sm font-semibold text-petrol-950 hover:bg-sand-50 disabled:opacity-60 shrink-0 cursor-pointer">
              <Upload className="w-4 h-4" /> {uploading ? 'Envoi de la photo…' : 'Photo de mon appareil'}
            </button>
            <input
              type="url"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="Ou un lien https://…"
              aria-label="Lien d'une photo"
              maxLength={1000}
              className={`${inputCls} mt-0! flex-1`}
            />
            <button type="button" disabled={!link.trim()} onClick={addLink} className="h-11 px-4 rounded-lg border border-sand-300 text-sm font-semibold text-petrol-950 hover:bg-sand-50 disabled:opacity-60 cursor-pointer">Ajouter le lien</button>
          </div>
        )}
      </fieldset>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <label className={labelCls}>Description (visible sur le site)<textarea rows={4} maxLength={1000} {...text('description')} className={areaCls} /></label>
        <label className={labelCls}>
          Note privée (jamais affichée sur le site)
          <textarea rows={4} maxLength={500} placeholder="Adresse exacte, propriétaire, où sont les clés…" {...text('privateNote')} className={areaCls} />
        </label>
      </div>

      {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
      <button type="submit" disabled={saving || uploading} className="h-11 px-5 rounded-lg bg-ember-500 hover:bg-ember-400 disabled:opacity-60 text-ink-950 text-sm font-bold cursor-pointer">
        {saving ? 'Enregistrement…' : 'Enregistrer'}
      </button>
    </form>
  );
};
