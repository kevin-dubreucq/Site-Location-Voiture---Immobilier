import { CONTACTS } from './contacts';

export const PRIVACY_UPDATED = '27 décembre 2026';
export const RETENTION = '12 mois'; // = RETENTION_MONTHS, server/privacy.mjs

// Qui répond des données, et où lui écrire hors du jeu (obligatoire : article 13 du RGPD)
export const CONTROLLER = 'L’équipe B&W, qui gère ce site de jeu de rôle';
export const PRIVACY_CONTACT = `Par téléphone en jeu : ${CONTACTS.map((c) => `${c.phone} (${c.name})`).join(' ou ')}`;

export interface DataUse {
  title: string;
  data: string;
  why: string;
  basis: string;
  kept: string;
}

// À mettre à jour dès qu'un formulaire demande une nouvelle information ou qu'une donnée sert à autre chose
export const DATA_USES: DataUse[] = [
  {
    title: 'Connexion avec Discord',
    data: 'Identifiant, pseudo, nom affiché et avatar Discord. Nous ne recevons ni votre email, ni votre mot de passe, ni la liste de vos serveurs.',
    why: 'Vous reconnaître et vous donner accès à vos réservations.',
    basis: 'Service que vous demandez (contrat)',
    kept: '30 jours dans votre navigateur, ou jusqu’à votre déconnexion. La date de déconnexion est gardée 30 jours.',
  },
  {
    title: 'Réservation d’un véhicule',
    data: 'Civilité, nom, prénom, téléphone et numéro de permis ou d’ID citoyen de votre personnage, demande spéciale, compte Discord, dates, véhicule, paiements et caution en argent du jeu, référence du contrat et date à laquelle vous l’avez accepté. Une ancienne réservation peut aussi contenir un email.',
    why: 'Traiter votre demande, vous appeler, remettre le véhicule, établir le contrat et tenir la comptabilité du jeu. En cas d’affaire en justice dans le jeu, transmettre les coordonnées de votre personnage, comme prévu au contrat.',
    basis: 'Service que vous demandez (contrat)',
    kept: `${RETENTION} après la fin de la réservation. Seuls le véhicule, les dates et les montants restent ensuite.`,
  },
  {
    title: 'Véhicule que vous proposez',
    data: 'Nom, prénom et téléphone de votre personnage, compte Discord, plaque et informations sur le véhicule.',
    why: 'Étudier votre demande, publier le véhicule et vous verser votre part.',
    basis: 'Service que vous demandez (contrat)',
    kept: `Tant que le véhicule est proposé, puis ${RETENTION} après son retrait ou le refus de la demande.`,
  },
  {
    title: 'Avis',
    data: 'Notes et commentaire, publiés avec le prénom et l’initiale du nom de votre personnage.',
    why: 'Informer les autres clients.',
    basis: 'Notre intérêt à montrer des avis réels (intérêt légitime)',
    kept: `Le prénom et l’initiale sont retirés ${RETENTION} après la fin de la réservation. La note et le commentaire restent.`,
  },
  {
    title: 'Sécurité du site',
    data: 'Adresse IP et action refusée ou suspecte. Pour l’équipe : email du compte et connexions.',
    why: 'Bloquer les attaques et les abus.',
    basis: 'Notre intérêt à protéger le site et ses utilisateurs (intérêt légitime)',
    kept: '7 jours dans le journal de l’hébergeur. Le site en garde aussi les 500 derniers événements, jusqu’à son redémarrage.',
  },
];

export const RECIPIENTS = [
  { name: 'L’équipe B&W', use: 'les comptes administrateurs du site' },
  { name: 'Les autorités de San Andreas, dans le jeu', use: 'en cas d’affaire en justice liée à une location : nom, prénom, téléphone et numéro de permis ou d’ID citoyen de votre personnage, jamais votre compte Discord' },
  { name: 'Render et Neon', use: 'l’hébergement du site et de sa base de données' },
  { name: 'Google', use: 'le tableau des véhicules de particuliers et la comptabilité, dans un espace privé' },
  { name: 'Discord', use: 'la connexion, et les alertes de l’équipe, sans nom ni téléphone' },
];
