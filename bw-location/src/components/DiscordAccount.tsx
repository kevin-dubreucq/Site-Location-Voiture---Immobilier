import React from 'react';
import type { ClientAccount, ClientSession } from '../api';
import { CONTACTS } from '../data/contacts';
import type { DiscordIdentity } from '../types';
import { DiscordIcon } from './ui/DiscordIcon';

const PHONES = CONTACTS.map((c) => c.phone).join(' ou ');

export const DiscordAvatar: React.FC<{ user: ClientAccount; className?: string }> = ({ user, className = 'w-7 h-7' }) =>
  user.avatar ? (
    <img src={user.avatar} alt="" className={`${className} rounded-full object-cover`} />
  ) : (
    <span className={`${className} rounded-full bg-[#5865F2] text-white flex items-center justify-center`}>
      <DiscordIcon className="w-1/2 h-1/2" />
    </span>
  );

// Compte vérifié, tel que l'admin le voit : pseudo et identifiant (pour retrouver la personne même si elle change de pseudo)
export const DiscordContact: React.FC<{ account: DiscordIdentity }> = ({ account }) => (
  <span className="flex items-start gap-1.5 min-w-0">
    <DiscordIcon className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#5865F2]" />
    <span className="min-w-0 break-words">
      <span className="font-medium text-stone-800">
        {account.name && account.name !== account.username ? `${account.name} (@${account.username})` : `@${account.username}`}
      </span>
      <span className="block font-mono text-[11px] text-stone-500 select-all">{account.id}</span>
    </span>
  </span>
);

interface DiscordAccountProps {
  session: ClientSession | null; // null : le serveur n'a pas encore répondu
  invite: string; // ce que la connexion permet à cet endroit du site
  onLogin: () => void;
  onLogout?: () => void;
}

// Bandeau clair : proposer la connexion, montrer le compte connecté, ou dire quoi faire si Discord n'est pas disponible
export const DiscordAccount: React.FC<DiscordAccountProps> = ({ session, invite, onLogin, onLogout }) => (
  <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border border-sand-300 bg-sand-50 text-xs text-stone-700">
    {!session ? (
      <span role="status">Vérification de votre compte Discord…</span>
    ) : session.user ? (
      <>
        <span className="flex items-center gap-2.5 min-w-0">
          <DiscordAvatar user={session.user} />
          <span className="min-w-0 truncate">
            Connecté avec Discord : <strong className="text-petrol-950">{session.user.name}</strong>
          </span>
        </span>
        {onLogout && (
          <button type="button" onClick={onLogout} className="max-sm:min-h-11 font-semibold text-stone-600 hover:text-petrol-950 underline cursor-pointer">
            Se déconnecter
          </button>
        )}
      </>
    ) : session.discordEnabled ? (
      <>
        <span className="flex-1 min-w-48">{invite}</span>
        <button
          type="button"
          onClick={onLogin}
          className="max-sm:w-full max-sm:min-h-11 px-4 py-2.5 rounded-xl bg-[#5865F2] hover:bg-[#4752C4] text-white font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <DiscordIcon className="w-4 h-4" />
          Se connecter avec Discord
        </button>
      </>
    ) : (
      <span role="alert">
        La connexion Discord est indisponible pour le moment. Réessayez plus tard ou appelez-nous : {PHONES}.
      </span>
    )}
  </div>
);
