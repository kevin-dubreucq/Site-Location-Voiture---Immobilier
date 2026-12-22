import React, { useState } from 'react';
import { ExternalListing, FuelType, ListingInput } from '../types';
import { GTA_BRAND_NAMES } from '../data/gtaBrands';
import { DEPOSIT_AMOUNT } from '../data/deposit';
import { SHARE_PARTS, splitPrice } from '../data/externalShare';

interface ListingFormProps {
  categories: string[];
  collections: string[];
  /** Demande à modifier (admin). Absente : nouvelle proposition d'un particulier. */
  listing?: ExternalListing;
  onSubmit: (input: ListingInput) => Promise<void>;
  onCancel?: () => void;
}

const LEVELS = [
  ['engineLevel', 'Moteur'],
  ['brakesLevel', 'Freins'],
  ['transmissionLevel', 'Transmission'],
  ['suspensionLevel', 'Suspension'],
] as const;

const inputCls =
  'mt-1.5 w-full h-11 px-3 rounded-lg border border-sand-300 bg-white text-sm font-normal text-stone-800 focus:outline-hidden focus:border-terracotta-600 focus:ring-2 focus:ring-terracotta-500/30';
const labelCls = 'block text-xs font-semibold text-petrol-950';
const legendCls = 'text-lg font-bold font-serif text-petrol-950 mb-4';

const euros = (n: number) => `${n.toLocaleString('fr-FR')} €`;
const optionalNumber = (v: string) => (v.trim() === '' ? null : Number(v));

/** Formulaire d'un véhicule de particulier, utilisé pour la proposition publique et la modification admin. */
export const ListingForm: React.FC<ListingFormProps> = ({ categories, collections, listing, onSubmit, onCancel }) => {
  const car = listing?.car;
  const [f, setF] = useState({
    firstName: listing?.owner.firstName ?? '',
    lastName: listing?.owner.lastName ?? '',
    phone: listing?.owner.phone ?? '',
    email: listing?.owner.email ?? '',
    name: car?.name ?? '',
    brand: car?.brand ?? '',
    category: car?.category ?? '',
    collection: car?.collection ?? '',
    plate: listing?.plate ?? '',
    fuelType: (car?.fuelType ?? 'Thermique') as FuelType,
    seats: String(car?.seats ?? 2),
    doors: String(car?.doors ?? 2),
    luggage: String(car?.luggage ?? 1),
    engineLevel: car?.tuning.engineLevel ?? 1,
    brakesLevel: car?.tuning.brakesLevel ?? 1,
    transmissionLevel: car?.tuning.transmissionLevel ?? 1,
    suspensionLevel: car?.tuning.suspensionLevel ?? 1,
    turbo: car?.tuning.turbo ?? false,
    pricePerDay: car ? String(car.pricePerDay) : '',
    pricePerWeek: car?.pricePerWeek ? String(car.pricePerWeek) : '',
    pricePerMonth: car?.pricePerMonth ? String(car.pricePerMonth) : '',
    image: car?.image ?? '',
    description: car?.highlightText ?? '',
  });
  const [accepted, setAccepted] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  type Field = keyof typeof f;
  const set = <K extends Field>(key: K, value: (typeof f)[K]) => setF((prev) => ({ ...prev, [key]: value }));

  const text = (key: Exclude<Field, 'turbo'>, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className={labelCls}>
      {label}
      <input
        value={f[key]}
        onChange={(e) => setF((prev) => ({ ...prev, [key]: e.target.value }))}
        className={inputCls}
        {...props}
      />
    </label>
  );

  // Pas d'envoi possible sans accord sur le partage (le serveur le refuse aussi)
  const needsAgreement = !listing && !accepted;

  const price = Math.round(Number(f.pricePerDay)) || 0;
  const share = splitPrice(price);
  // La catégorie et la collection enregistrées restent proposées même si le catalogue ne les utilise plus
  const categoryChoices = car && !categories.includes(car.category) ? [car.category, ...categories] : categories;
  const collectionChoices = car?.collection && !collections.includes(car.collection) ? [car.collection, ...collections] : collections;
  const brandChoices = car?.brand && !GTA_BRAND_NAMES.includes(car.brand) ? [car.brand, ...GTA_BRAND_NAMES] : GTA_BRAND_NAMES;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError(null);
    try {
      await onSubmit({
        owner: { firstName: f.firstName, lastName: f.lastName, phone: f.phone, email: f.email },
        vehicle: {
          name: f.name,
          brand: f.brand,
          category: f.category,
          collection: f.collection,
          plate: f.plate,
          fuelType: f.fuelType,
          seats: Number(f.seats),
          doors: Number(f.doors),
          luggage: Number(f.luggage),
          tuning: {
            engineLevel: f.engineLevel,
            brakesLevel: f.brakesLevel,
            transmissionLevel: f.transmissionLevel,
            suspensionLevel: f.suspensionLevel,
            turbo: f.turbo,
          },
          pricePerDay: Number(f.pricePerDay),
          pricePerWeek: optionalNumber(f.pricePerWeek),
          pricePerMonth: optionalNumber(f.pricePerMonth),
          image: f.image.trim(),
          description: f.description,
        },
        acceptShare: accepted,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Envoi impossible.');
      setSending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white text-stone-700 rounded-2xl border border-sand-200 p-5 sm:p-8 space-y-9">
      <fieldset>
        <legend className={legendCls}>Le propriétaire</legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {text('firstName', 'Prénom RP', { required: true, maxLength: 60, autoComplete: 'off' })}
          {text('lastName', 'Nom RP', { required: true, maxLength: 60, autoComplete: 'off' })}
          {text('phone', 'Téléphone en jeu', { required: true, maxLength: 30, type: 'tel', placeholder: '907-0000', autoComplete: 'off' })}
          {text('email', 'Email ou pseudo@discord', { required: true, maxLength: 120, autoComplete: 'off' })}
        </div>
      </fieldset>

      <fieldset>
        <legend className={legendCls}>Le véhicule</legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {text('name', 'Nom du véhicule', { required: true, maxLength: 80, placeholder: 'Sultan RS' })}
          <label className={labelCls}>
            Marque
            <select value={f.brand} onChange={(e) => set('brand', e.target.value)} required className={inputCls}>
              <option value="">Choisir…</option>
              {brandChoices.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
          </label>
          <label className={labelCls}>
            Catégorie
            <select value={f.category} onChange={(e) => set('category', e.target.value)} required className={inputCls}>
              <option value="">Choisir…</option>
              {categoryChoices.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label className={labelCls}>
            Collection
            <select value={f.collection} onChange={(e) => set('collection', e.target.value)} required className={inputCls}>
              <option value="">Choisir…</option>
              {collectionChoices.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
          {text('plate', 'Plaque (jamais publiée)', { required: true, maxLength: 12 })}
          <label className={labelCls}>
            Énergie
            <select value={f.fuelType} onChange={(e) => set('fuelType', e.target.value as FuelType)} className={inputCls}>
              <option>Thermique</option>
              <option>Électrique</option>
            </select>
          </label>
        </div>
        <div className="grid grid-cols-3 gap-4 mt-4">
          {text('seats', 'Places', { required: true, type: 'number', min: 1, max: 20 })}
          {text('doors', 'Portes', { required: true, type: 'number', min: 0, max: 10 })}
          {text('luggage', 'Bagages', { required: true, type: 'number', min: 0, max: 20 })}
        </div>
      </fieldset>

      <fieldset>
        <legend className={legendCls}>La préparation Los Santos Customs</legend>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {LEVELS.map(([key, label]) => (
            <label key={key} className={labelCls}>
              {label}
              <select value={f[key]} onChange={(e) => set(key, Number(e.target.value))} className={inputCls}>
                <option value={1}>Origine</option>
                {[2, 3, 4].map((n) => <option key={n} value={n}>Niveau {n}</option>)}
                <option value={5}>Maximum</option>
              </select>
            </label>
          ))}
        </div>
        <label className="mt-4 inline-flex items-center gap-2.5 text-sm text-stone-700 cursor-pointer">
          <input type="checkbox" checked={f.turbo} onChange={(e) => set('turbo', e.target.checked)} className="w-4 h-4 accent-terracotta-600" />
          Turbo installé
        </label>
      </fieldset>

      <fieldset>
        <legend className={legendCls}>Le tarif de location</legend>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {text('pricePerDay', 'Par jour (€)', { required: true, type: 'number', min: 1, max: 1000000, step: 1 })}
          {text('pricePerWeek', 'Par semaine (€)', { type: 'number', min: 1, step: 1, placeholder: 'Facultatif' })}
          {text('pricePerMonth', 'Par mois (€)', { type: 'number', min: 1, step: 1, placeholder: 'Facultatif' })}
        </div>
        <p className="mt-3 text-xs text-stone-600">Caution demandée au client : {euros(DEPOSIT_AMOUNT)}, la même pour tous les véhicules.</p>
        <div className="mt-4 rounded-xl bg-petrol-950 text-white p-4 sm:p-5" aria-live="polite">
          <div className="text-xs text-white/65 mb-3">
            {price > 0 ? `Pour une journée louée ${euros(price)}` : 'Indiquez un tarif par jour pour voir votre part'}
          </div>
          <dl className="grid grid-cols-3 gap-3">
            {SHARE_PARTS.map((p) => (
              <div key={p.key}>
                <dt className="text-[11px] sm:text-xs text-white/65">{p.label} ({p.percent} %)</dt>
                <dd className={`font-mono text-lg sm:text-2xl ${p.key === 'owner' ? 'text-ember-400' : 'text-white'}`}>
                  {price > 0 ? euros(share[p.key]) : '–'}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </fieldset>

      <fieldset>
        <legend className={legendCls}>La présentation</legend>
        <div className="space-y-4">
          {text('image', 'Photo du véhicule (lien https)', { type: 'url', pattern: 'https://.*', maxLength: 1000, placeholder: 'https://… (facultatif)', title: 'Un lien qui commence par https://' })}
          <label className={labelCls}>
            Description (facultatif)
            <textarea
              value={f.description}
              onChange={(e) => set('description', e.target.value)}
              maxLength={500}
              rows={3}
              className={`${inputCls} h-auto py-2.5`}
            />
          </label>
        </div>
      </fieldset>

      <div className="space-y-4">
        {!listing && (
          <label className="flex items-start gap-3 text-sm text-stone-700 cursor-pointer">
            <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} required className="mt-0.5 w-4 h-4 accent-terracotta-600 shrink-0" />
            J’accepte le partage de chaque location : 20 % de taxes, 40 % pour moi et 40 % pour B & W.
          </label>
        )}
        {needsAgreement && <p id="accord-partage" className="text-xs text-stone-600">Cochez la case pour pouvoir envoyer votre demande.</p>}
        {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={sending || needsAgreement}
            aria-describedby={needsAgreement ? 'accord-partage' : undefined}
            className="h-12 px-6 rounded-lg bg-ember-500 hover:bg-ember-400 disabled:bg-stone-300 disabled:text-stone-600 disabled:cursor-not-allowed text-ink-950 text-sm font-bold cursor-pointer"
          >
            {sending ? 'Envoi…' : listing ? 'Enregistrer' : 'Envoyer ma demande'}
          </button>
          {onCancel && (
            <button type="button" onClick={onCancel} className="h-12 px-6 rounded-lg border border-sand-300 text-sm font-semibold text-stone-700 hover:bg-sand-50 cursor-pointer">
              Annuler
            </button>
          )}
        </div>
      </div>
    </form>
  );
};
