import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import type * as api from '../api';
import type { ListingInput } from '../types';
import { DiscordAccount } from './DiscordAccount';
import { SHARE_PARTS } from '../data/externalShare';
import { ListingForm } from './ListingForm';

interface ListVehiclePageProps {
  categories: string[];
  collections: string[];
  onBrowseCatalog: () => void;
  discord: api.ClientSession | null;
  onDiscordLogin: () => void;
  onSubmit: (input: ListingInput) => Promise<string>;
}

const BAR = { taxes: 'bg-white/15 text-white', owner: 'bg-ember-500 text-ink-950', bw: 'bg-bone text-ink-950' };

/** Page « Louer mon véhicule » : partage des revenus, puis formulaire de proposition. */
export const ListVehiclePage: React.FC<ListVehiclePageProps> = ({ categories, collections, onBrowseCatalog, discord, onDiscordLogin, onSubmit }) => {
  const [sentId, setSentId] = useState<string | null>(null);

  if (sentId) {
    return (
      <section className="py-14 sm:py-24 bg-ink-900 text-bone min-h-[70vh]">
        <div className="max-w-2xl mx-auto px-4 sm:px-6" role="status">
          <CheckCircle2 className="w-10 h-10 text-emerald-400 mb-6" />
          <h1 className="font-display text-4xl sm:text-5xl text-white">Demande envoyée</h1>
          <p className="mt-5 text-white/65 leading-relaxed">
            Votre référence est <strong className="font-mono text-white">{sentId}</strong>. Gardez-la : elle nous sert à retrouver votre demande.
            Nous vérifions le véhicule et nous vous appelons. Il apparaît sur le site dès que la demande est validée.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button onClick={onBrowseCatalog} className="h-12 px-6 rounded-md bg-ember-500 hover:bg-ember-400 text-ink-950 text-sm font-bold cursor-pointer">
              Voir le catalogue
            </button>
            <button onClick={() => setSentId(null)} className="h-12 px-6 rounded-md border border-white/20 hover:border-white/40 text-white text-sm font-semibold cursor-pointer">
              Proposer un autre véhicule
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-10 sm:py-20 bg-ink-900 text-bone">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-28">
            <h1 className="font-display text-[32px] sm:text-5xl text-white">
              Louez votre véhicule <span className="text-outline">avec B&W</span>
            </h1>
            <p className="mt-5 text-white/65 leading-relaxed">
              Vous avez un véhicule qui dort au parking ? Proposez-le. Nous le mettons au catalogue, nous gérons les clients et vous touchez votre part à chaque location.
            </p>

            <h2 className="mt-10 mb-3 font-serif font-bold text-lg text-white">Qui touche quoi</h2>
            <div className="flex rounded-lg overflow-hidden">
              {SHARE_PARTS.map((p) => (
                <div key={p.key} style={{ width: `${p.percent}%` }} className={`p-2 sm:p-4 ${BAR[p.key]}`}>
                  <div className="font-display text-lg sm:text-3xl">{p.percent}%</div>
                  <div className="mt-1 text-[11px] sm:text-xs leading-tight">{p.label}</div>
                </div>
              ))}
            </div>
            <p className="mt-3 text-sm text-white/55">
              Le partage porte sur le prix de location du véhicule. Les options choisies par le client (assurance, livraison…) n’en font pas partie.
            </p>

            <h2 className="mt-10 mb-3 font-serif font-bold text-lg text-white">Ce qui se passe ensuite</h2>
            <ul className="space-y-2.5 text-sm text-white/65 leading-relaxed">
              <li>Un administrateur étudie votre demande et vous appelle.</li>
              <li>Une fois validé, votre véhicule est ajouté au site.</li>
              <li>Vos coordonnées et votre plaque ne sont jamais affichées aux clients.</li>
            </ul>
          </div>
        </div>

        <div className="lg:col-span-7">
          {discord?.discordEnabled && (
            <div className="mb-4">
              <DiscordAccount
                user={discord.user}
                invite="Connectez-vous avec Discord avant de remplir le formulaire : pas d’email à donner."
                onLogin={onDiscordLogin}
              />
            </div>
          )}
          <ListingForm
            discord={discord?.user}
            categories={categories}
            collections={collections}
            onSubmit={async (input) => {
              const id = await onSubmit(input);
              setSentId(id);
              window.scrollTo({ top: 0 });
            }}
          />
        </div>
      </div>
    </section>
  );
};
