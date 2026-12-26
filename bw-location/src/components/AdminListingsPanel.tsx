import React, { useState } from 'react';
import { Check, EyeOff, Mail, Pencil, Phone, RotateCcw, Trash2, X } from 'lucide-react';
import { DiscordContact } from './DiscordAccount';
import { ExternalListing } from '../types';
import * as api from '../api';
import { splitPrice } from '../data/externalShare';
import { CarImage } from './ui/CarImage';
import { ListingForm } from './ListingForm';

interface AdminListingsPanelProps {
  data: api.AdminListings | null;
  categories: string[];
  collections: string[];
  onChanged: (res: api.ListingsChanged) => void;
  onError?: (e: unknown) => void;
}

const STATUS: Record<ExternalListing['status'], { label: string; cls: string }> = {
  en_attente: { label: 'À valider', cls: 'bg-amber-100 text-amber-800' },
  'validée': { label: 'Sur le site', cls: 'bg-emerald-100 text-emerald-800' },
  'refusée': { label: 'Refusée', cls: 'bg-rose-100 text-rose-800' },
  'retirée': { label: 'Retirée du site', cls: 'bg-stone-200 text-stone-700' },
};
const ORDER: ExternalListing['status'][] = ['en_attente', 'validée', 'retirée', 'refusée'];

const btn = 'max-sm:min-h-11 px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60';
const plain = `${btn} border border-sand-300 text-stone-700 hover:bg-sand-50`;
const primary = `${btn} bg-emerald-700 hover:bg-emerald-800 text-white`;
const danger = `${btn} border border-rose-300 text-rose-700 hover:bg-rose-50`;

const dollars = (n: number) => `${n.toLocaleString('fr-FR')} $`;
const level = (n: number) => (n <= 1 ? 'origine' : n >= 5 ? 'max' : `niv. ${n}`);

/** Véhicules de particuliers : valider, refuser, modifier ou retirer du site. */
export const AdminListingsPanel: React.FC<AdminListingsPanelProps> = ({ data, categories, collections, onChanged, onError }) => {
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [shownPhotos, setShownPhotos] = useState<string[]>([]);

  if (!data) return <p className="text-sm text-stone-500">Chargement des demandes…</p>;
  const { listings, sheet } = data;

  const run = async (call: () => Promise<api.ListingsChanged>) => {
    setBusy(true);
    try {
      onChanged(await call());
    } catch (e) {
      onError?.(e);
    } finally {
      setBusy(false);
    }
  };
  const setStatus = (l: ExternalListing, status: ExternalListing['status']) => run(() => api.adminPatchListing(l.id, { status }));

  const pending = listings.filter((l) => l.status === 'en_attente').length;
  const sorted = [...listings].sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status));

  return (
    <div className="space-y-3">
      {!sheet.enabled && !sheet.lastError && (
        <p className="bg-amber-50 border border-amber-200 text-amber-900 p-4 rounded-2xl text-xs">
          L’onglet « Location Externe » du tableur n’est pas encore relié : les véhicules validés vont sur le site, mais pas dans la feuille. Voir DEPLOIEMENT.md.
        </p>
      )}
      {sheet.lastError && (
        <p className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-2xl text-xs">
          Dernier envoi vers l’onglet « Location Externe » en échec ({sheet.lastError}). Le site réessaie toutes les 10 minutes.
        </p>
      )}

      {sorted.length === 0 && (
        <div className="bg-white rounded-2xl border border-sand-200 p-8 text-center text-sm text-stone-600">
          Aucune demande pour l’instant. Les particuliers proposent leur véhicule depuis la page « Louer mon véhicule ».
        </div>
      )}

      {pending > 1 && (
        <div className="flex justify-end">
          <button
            disabled={busy}
            onClick={() => {
              if (window.confirm(`Refuser les ${pending} demandes en attente ? Chacune reste dans la liste et peut encore être mise en ligne.`)) run(api.adminRefusePendingListings);
            }}
            className={danger}
          >
            <X className="w-3.5 h-3.5" /> Refuser les {pending} demandes en attente
          </button>
        </div>
      )}

      {sorted.map((l) => {
        if (editing === l.id) {
          return (
            <ListingForm
              key={l.id}
              categories={categories}
              collections={collections}
              listing={l}
              onCancel={() => setEditing(null)}
              onSubmit={async (input) => {
                onChanged(await api.adminUpdateListing(l.id, input));
                setEditing(null);
              }}
            />
          );
        }
        const { car, owner } = l;
        const share = splitPrice(car.pricePerDay);
        return (
          <article key={l.id} className="bg-white rounded-2xl border border-sand-200 p-4 sm:p-5 flex flex-col md:flex-row gap-5">
            {l.status === 'validée' || car.image.startsWith('/') || shownPhotos.includes(l.id) ? (
              <CarImage src={car.image} alt={car.name} className="w-full md:w-44 h-40 md:h-28 rounded-xl shrink-0" />
            ) : (
              // Lien choisi par le particulier : l'ouvrir donne l'adresse IP de l'admin au site qui l'héberge
              <button
                onClick={() => setShownPhotos([...shownPhotos, l.id])}
                className="w-full md:w-44 h-40 md:h-28 rounded-xl shrink-0 border border-dashed border-sand-300 bg-sand-50 text-xs text-stone-600 p-3 cursor-pointer hover:bg-sand-100"
              >
                <strong className="block text-petrol-950">Afficher la photo</strong>
                hébergée sur {new URL(car.image).hostname}
              </button>
            )}
            <div className="flex-1 min-w-0 text-xs text-stone-600 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold font-serif text-petrol-950 break-words">{car.name}</h3>
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${STATUS[l.status].cls}`}>{STATUS[l.status].label}</span>
                {l.status === 'validée' && !car.available && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-stone-200 text-stone-700">Indisponible</span>
                )}
              </div>
              <p>
                {car.brand} · {car.category} · collection {car.collection} · plaque <span className="font-mono">{l.plate}</span> · {l.id} · reçue le {new Date(l.createdAt).toLocaleDateString('fr-FR')}
              </p>
              <p className="flex flex-wrap gap-x-4 gap-y-1 text-stone-800">
                <strong>{owner.firstName} {owner.lastName}</strong>
                <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> {owner.phone}</span>
                {owner.discord ? (
                  <DiscordContact account={owner.discord} />
                ) : (
                  <span className="flex items-center gap-1 break-all"><Mail className="w-3.5 h-3.5 shrink-0" /> {owner.email}</span>
                )}
              </p>
              <p>
                <strong className="text-petrol-950">{dollars(car.pricePerDay)} par jour</strong> : {dollars(share.taxes)} de taxes, {dollars(share.owner)} au propriétaire, {dollars(share.bw)} à B & W
                {car.pricePerWeek ? ` · semaine ${dollars(car.pricePerWeek)}` : ''}
                {car.pricePerMonth ? ` · mois ${dollars(car.pricePerMonth)}` : ''}
                {` · caution ${dollars(car.depositAmount)}`}
                {l.pricing?.newPrice ? ` · calculé sur un prix neuf de ${dollars(l.pricing.newPrice)}` : ''}
              </p>
              <p>
                Moteur {level(car.tuning.engineLevel)}, freins {level(car.tuning.brakesLevel)}, transmission {level(car.tuning.transmissionLevel)}, suspension {level(car.tuning.suspensionLevel)}, {car.tuning.turbo ? 'turbo' : 'sans turbo'}
              </p>
              {car.highlightText && <p className="text-stone-700 break-words">{car.highlightText}</p>}

              <div className="flex flex-wrap gap-2 pt-1">
                {l.status === 'en_attente' && (
                  <>
                    <button disabled={busy} onClick={() => setStatus(l, 'validée')} className={primary}><Check className="w-3.5 h-3.5" /> Valider et mettre en ligne</button>
                    <button disabled={busy} onClick={() => setStatus(l, 'refusée')} className={danger}><X className="w-3.5 h-3.5" /> Refuser</button>
                  </>
                )}
                {l.status === 'validée' && (
                  <>
                    <button disabled={busy} onClick={() => run(() => api.adminPatchListing(l.id, { available: !car.available }))} className={plain}>
                      {car.available ? 'Rendre indisponible' : 'Rendre disponible'}
                    </button>
                    <button disabled={busy} onClick={() => setStatus(l, 'retirée')} className={plain}><EyeOff className="w-3.5 h-3.5" /> Retirer du site</button>
                  </>
                )}
                {(l.status === 'refusée' || l.status === 'retirée') && (
                  <button disabled={busy} onClick={() => setStatus(l, 'validée')} className={primary}><RotateCcw className="w-3.5 h-3.5" /> Mettre en ligne</button>
                )}
                <button disabled={busy} onClick={() => setEditing(l.id)} className={plain}><Pencil className="w-3.5 h-3.5" /> Modifier</button>
                {l.status !== 'validée' && (
                  <button
                    disabled={busy}
                    onClick={() => {
                      if (window.confirm(`Supprimer définitivement la demande ${l.id} (${car.name}) ?`)) run(() => api.adminDeleteListing(l.id));
                    }}
                    className={danger}
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Supprimer
                  </button>
                )}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
};
