import React from 'react';
import { Phone, RotateCcw } from 'lucide-react';
import { CONTACTS } from '../data/contacts';

/** À la place des véhicules tant que le catalogue n'est pas arrivé, ou s'il ne répond pas. */
export const CatalogStatus: React.FC<{ failed: boolean; onRetry: () => void }> = ({ failed, onRetry }) => (
  <section className="py-16 sm:py-24 bg-ink-900 text-bone border-b border-white/10 min-h-[50vh]">
    <div className="max-w-2xl mx-auto px-4 sm:px-6">
      {failed ? (
        <div role="alert">
          <h2 className="font-display text-2xl sm:text-3xl text-white">Le catalogue ne répond pas</h2>
          <p className="mt-4 text-white/65 leading-relaxed">
            Impossible d’afficher les véhicules et les biens pour l’instant. Réessayez dans une minute, ou appelez-nous.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
            <button onClick={onRetry} className="h-11 px-5 rounded-md bg-ember-500 hover:bg-ember-400 text-ink-950 text-sm font-bold flex items-center gap-2 cursor-pointer">
              <RotateCcw className="w-4 h-4" />
              Réessayer
            </button>
            {CONTACTS.map((c) => (
              <span key={c.phone} className="flex items-center gap-2 text-sm text-white/80">
                <Phone className="w-4 h-4 text-ember-500" />
                {c.phone} · {c.name}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <p role="status" className="text-white/65">Chargement des véhicules…</p>
      )}
    </div>
  </section>
);
