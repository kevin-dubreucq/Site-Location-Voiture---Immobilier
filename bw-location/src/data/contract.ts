import type { Booking } from '../types';
import { NO_REFUND } from '../utils/receipt';
import { CONTACTS } from './contacts';

// Texte du contrat entre B & W et le client. Le serveur note la version acceptée (CONTRACT_VERSION, server/index.mjs).
// Pour changer un article après la mise en ligne, ajouter une version : les contrats déjà acceptés gardent leur texte.
export type ContractTerms = NonNullable<Booking['contract']>;

export const ACCEPT_LIABILITY =
  'B & W n’est pas responsable de ce qui est fait avec le véhicule. Je prends l’entière responsabilité de tout dégât et de toute action illégale, y compris si le véhicule finit en fourrière.';
export const ACCEPT_DISCLOSURE =
  'En cas d’affaire en justice, j’accepte que B & W communique les coordonnées de mon personnage (nom, prénom, numéro de téléphone, numéro de permis ou d’ID citoyen).';

export const CONTRACT_COMPANY = `B & W, location de véhicules, Legion Square, Pillbox Hill, Los Santos. Agrément loueur n° LS-9428-BW. Représentée par ${CONTACTS[0].name}, ${CONTACTS[0].role}.`;
export const CONTRACT_NOTICE = 'Document de jeu de rôle (GTA RP), sans valeur juridique réelle.';

export interface ContractArticle {
  title: string;
  text: string;
}

const VERSION_1: ContractArticle[] = [
  {
    title: '1. Objet',
    text: 'B & W loue au client les véhicules listés dans ce contrat, aux dates et aux prix indiqués. Le contrat s’applique à chaque véhicule dès que B & W confirme sa réservation.',
  },
  {
    title: '2. Paiement et caution',
    text: `La location et la caution de chaque véhicule se règlent en une fois, à la remise des clés. L’annulation est gratuite jusqu’à 2 heures avant le départ. ${NO_REFUND}`,
  },
  {
    title: '3. Utilisation du véhicule',
    text: 'B & W n’est pas responsable de ce que le client, ou toute personne à qui il laisse le volant, fait avec le véhicule. B & W se dégage de toute responsabilité pour ces actions et leurs conséquences.',
  },
  {
    title: '4. Dégâts',
    text: 'De la remise des clés jusqu’à la restitution, le client prend l’entière responsabilité de tout dégât causé au véhicule ou par le véhicule. Si l’option « Assurance casse » est prise, B & W paie les réparations de carrosserie et de moteur du véhicule loué ; le reste est à la charge du client.',
  },
  {
    title: '5. Actions illégales et fourrière',
    text: 'Le client prend l’entière responsabilité de toute action illégale commise avec le véhicule. Si elle entraîne une amende, une saisie ou une mise en fourrière, tous les frais sont à sa charge, y compris ceux pour récupérer le véhicule.',
  },
  {
    title: '6. Affaire en justice',
    text: 'En cas d’affaire en justice liée à la location, le client accepte que B & W communique ses coordonnées aux autorités de San Andreas : nom, prénom, numéro de téléphone et numéro de permis ou d’ID citoyen.',
  },
];
// Version 2 (27/12/2026) : coordonnées du personnage seulement, comme sur la page « Données personnelles »
const VERSION_2: ContractArticle[] = [
  ...VERSION_1.slice(0, 5),
  {
    title: '6. Affaire en justice',
    text: 'En cas d’affaire en justice liée à la location, le client accepte que B & W communique les coordonnées de son personnage aux autorités de San Andreas : nom, prénom, numéro de téléphone et numéro de permis ou d’ID citoyen. Son compte Discord n’est jamais communiqué.',
  },
];
const ARTICLES: Record<number, ContractArticle[]> = { 1: VERSION_1, 2: VERSION_2 };
export const CURRENT_ARTICLES = VERSION_2;
export const contractArticles = (terms: ContractTerms) => ARTICLES[terms.version] ?? CURRENT_ARTICLES;

/** État du contrat pour un véhicule : B & W donne son accord en confirmant la réservation. */
export const CONTRACT_STATES: Record<Booking['status'], string> = {
  en_attente: 'en attente de la confirmation de B & W',
  'confirmée': 'confirmé par B & W',
  'clés_remises': 'location en cours',
  'terminée': 'véhicule restitué',
  'annulée': 'annulé',
};

/** Dossiers liés au même contrat, dans l'ordre de la demande. */
export const contractBookings = (booking: Booking, all: Booking[]) =>
  booking.contract ? all.filter((b) => b.contract?.id === booking.contract?.id) : [booking];
