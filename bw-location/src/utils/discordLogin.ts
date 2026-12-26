import { CONTACTS } from '../data/contacts';

// La connexion Discord quitte le site puis y revient sur l'accueil (/?discord=ok).
// On note où en était le visiteur pour le remettre au même endroit.
export interface TripDates {
  pickupAgency: string;
  returnAgency: string;
  pickupDate: string;
  pickupTime: string;
  returnDate: string;
  returnTime: string;
}

export interface LoginContext {
  carIds?: string[]; // réservation en cours
  trip?: TripDates;
  manage?: boolean; // fenêtre « Mes réservations » ouverte
}

export type LoginResult = 'ok' | 'refus' | 'erreur';

const KEY = 'bw_before_discord';

export function startDiscordLogin(context: LoginContext = {}) {
  sessionStorage.setItem(KEY, JSON.stringify({ ...context, hash: window.location.hash }));
  window.location.assign('/api/auth/discord');
}

// À appeler avant le premier affichage : remet l'adresse de départ et renvoie le résultat, ou null
export function readDiscordReturn(): { result: LoginResult; context: LoginContext } | null {
  const result = new URLSearchParams(window.location.search).get('discord');
  if (result !== 'ok' && result !== 'refus' && result !== 'erreur') return null;
  let saved: LoginContext & { hash?: string } = {};
  try {
    saved = JSON.parse(sessionStorage.getItem(KEY) || '{}');
  } catch {
    // contexte illisible : simple retour à l'accueil
  }
  sessionStorage.removeItem(KEY);
  window.history.replaceState(null, '', window.location.pathname + (saved.hash || ''));
  return { result, context: saved };
}

export const LOGIN_MESSAGES: Record<LoginResult, string> = {
  ok: 'Vous êtes connecté avec Discord.',
  refus: 'Connexion Discord annulée.',
  erreur: `La connexion Discord a échoué. Réessayez, ou appelez-nous au ${CONTACTS[0].phone}.`,
};
