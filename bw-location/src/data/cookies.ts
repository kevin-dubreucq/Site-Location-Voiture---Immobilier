// Ce que le site enregistre vraiment dans le navigateur. À mettre à jour à chaque cookie ajouté, retiré ou modifié
// (server/discordLogin.mjs, server/index.mjs, src/utils/discordLogin.ts, src/App.tsx), avec la date ci-dessous.
export const COOKIES_UPDATED = '26 décembre 2026';

export interface StoredItem {
  name: string;
  purpose: string;
  duration: string;
}

export interface StoredGroup {
  title: string;
  intro: string;
  items: StoredItem[];
}

export const STORED_GROUPS: StoredGroup[] = [
  {
    title: 'Si vous vous connectez avec Discord',
    intro: 'La connexion est demandée pour réserver, proposer un véhicule, annuler une réservation ou laisser un avis.',
    items: [
      {
        name: '__Host-bw_discord_flow',
        purpose: 'Vérifie que la réponse de Discord correspond bien à votre demande de connexion.',
        duration: '10 minutes au plus, effacé dès votre retour sur le site',
      },
      {
        name: '__Host-bw_client_session',
        purpose: 'Vous garde connecté. Il contient votre identifiant, votre pseudo, votre nom affiché et l’adresse de votre avatar Discord.',
        duration: '30 jours, ou jusqu’à votre déconnexion',
      },
    ],
  },
  {
    title: 'Dans la mémoire de votre navigateur',
    intro: 'Ce ne sont pas des cookies, mais ces informations sont aussi gardées sur votre appareil.',
    items: [
      {
        name: 'bw_before_discord',
        purpose: 'Retient la page, le véhicule et les dates choisis, pour vous ramener au même endroit après la connexion Discord.',
        duration: 'Effacé à votre retour sur le site, ou à la fermeture de l’onglet',
      },
      {
        name: 'bw_my_bookings_v2',
        purpose: 'Référence et email des réservations faites avant la connexion Discord. Le site n’en crée plus.',
        duration: 'Effacé quand ces réservations sont rattachées à votre compte Discord',
      },
    ],
  },
  {
    title: 'Réservé à l’équipe B&W',
    intro: 'Ces deux cookies sont créés à la connexion à l’espace administrateur. Un client ne les reçoit jamais.',
    items: [
      {
        name: '__Host-bw_admin_session',
        purpose: 'Garde l’employé connecté.',
        duration: '8 heures au plus, ou 7 jours si l’employé demande à rester connecté',
      },
      {
        name: '__Host-bw_csrf',
        purpose: 'Empêche un autre site d’agir à la place de l’employé connecté.',
        duration: 'La même que le cookie précédent',
      },
    ],
  },
];

export const OUTSIDE_SERVICES = [
  { name: 'Google Fonts', use: 'les polices de caractères' },
  { name: 'Les sites qui hébergent les photos', use: 'les images des véhicules et des biens, par exemple wiki.rage.mp, Fandom ou Unsplash' },
  { name: 'Discord', use: 'la connexion et votre avatar, seulement si vous vous connectez' },
];
