import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { AdminProperty, Property, PropertyInput } from '../types';
import * as api from '../api';
import { DEAL_LABELS, propertyFacts, propertyPrice } from '../data/properties';
import { dollars } from '../utils/accounting';
import { PropertyImage } from './ui/PropertyImage';
import { PropertyForm } from './PropertyForm';

interface AdminPropertiesPanelProps {
  onChanged?: (published: Property[]) => void;
  onError?: (e: unknown) => void;
}

const STATUS: Record<PropertyInput['status'], { label: string; cls: string }> = {
  brouillon: { label: 'Brouillon', cls: 'bg-stone-200 text-stone-700' },
  disponible: { label: 'En ligne', cls: 'bg-emerald-100 text-emerald-800' },
  'réservé': { label: 'Réservé', cls: 'bg-amber-100 text-amber-800' },
  conclu: { label: 'Loué ou vendu', cls: 'bg-sky-100 text-sky-800' },
};

const btn = 'max-sm:min-h-11 px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60';

/** Biens immobiliers : ajouter, modifier, changer le statut, supprimer. */
export const AdminPropertiesPanel: React.FC<AdminPropertiesPanelProps> = ({ onChanged, onError }) => {
  const [properties, setProperties] = useState<AdminProperty[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState<AdminProperty | 'new' | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.adminListProperties().then(setProperties).catch((e) => {
      setFailed(true);
      onError?.(e);
    });
    // Chargement à l'ouverture de l'onglet uniquement
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const apply = (res: api.PropertiesChanged) => {
    setProperties(res.properties);
    onChanged?.(res.published);
  };
  const run = async (call: () => Promise<api.PropertiesChanged>) => {
    setBusy(true);
    try {
      apply(await call());
    } catch (e) {
      onError?.(e);
    } finally {
      setBusy(false);
    }
  };

  if (!properties) {
    return <p className="text-sm text-stone-500">{failed ? 'Impossible de charger les biens.' : 'Chargement des biens…'}</p>;
  }

  if (editing) {
    const property = editing === 'new' ? undefined : editing;
    return (
      <PropertyForm
        property={property}
        onCancel={() => setEditing(null)}
        onSubmit={async (input) => {
          apply(await (property ? api.adminUpdateProperty(property.id, input) : api.adminCreateProperty(input)));
          setEditing(null);
        }}
      />
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-stone-600">
          {properties.length === 0 ? 'Aucun bien enregistré. Le premier reste en brouillon tant que vous ne le mettez pas en ligne.' : `${properties.length} bien${properties.length > 1 ? 's' : ''}`}
        </p>
        <button onClick={() => setEditing('new')} className={`${btn} bg-terracotta-600 hover:bg-terracotta-700 text-white`}>
          <Plus className="w-4 h-4" /> Ajouter un bien
        </button>
      </div>

      {properties.map((p) => (
        <article key={p.id} className="bg-white rounded-2xl border border-sand-200 p-4 sm:p-5 flex flex-col md:flex-row gap-5">
          <PropertyImage src={p.photos[0]} alt={p.title} className="w-full md:w-44 h-40 md:h-28 rounded-xl shrink-0" />
          <div className="flex-1 min-w-0 text-xs text-stone-600 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold font-serif text-petrol-950 break-words">{p.title}</h3>
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${STATUS[p.status].cls}`}>{STATUS[p.status].label}</span>
            </div>
            <p>{[p.id, DEAL_LABELS[p.deal], p.type, p.district, ...propertyFacts(p)].join(' · ')}</p>
            <p>
              <strong className="text-petrol-950">{propertyPrice(p)}</strong>
              {p.deposit > 0 && ` · caution ${dollars(p.deposit)}`}
            </p>
            {p.privateNote && <p className="text-stone-700 break-words"><strong>Note privée :</strong> {p.privateNote}</p>}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <select
                aria-label={`Statut de ${p.title}`}
                value={p.status}
                disabled={busy}
                onChange={(e) => run(() => api.adminUpdateProperty(p.id, { ...p, status: e.target.value as PropertyInput['status'] }))}
                className="max-sm:min-h-11 px-3 py-2 rounded-xl border border-sand-300 bg-white text-xs font-semibold text-stone-700 cursor-pointer"
              >
                <option value="brouillon">Brouillon</option>
                <option value="disponible">Disponible</option>
                <option value="réservé">Réservé</option>
                <option value="conclu">{p.deal === 'location' ? 'Loué' : 'Vendu'}</option>
              </select>
              <button disabled={busy} onClick={() => setEditing(p)} className={`${btn} border border-sand-300 text-stone-700 hover:bg-sand-50`}>
                <Pencil className="w-3.5 h-3.5" /> Modifier
              </button>
              <button
                disabled={busy}
                onClick={() => {
                  if (window.confirm(`Supprimer définitivement le bien ${p.id} (${p.title}) ?`)) run(() => api.adminDeleteProperty(p.id));
                }}
                className={`${btn} border border-rose-300 text-rose-700 hover:bg-rose-50`}
              >
                <Trash2 className="w-3.5 h-3.5" /> Supprimer
              </button>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
};
