import { CONTACTS } from './contacts';
import { DEPOSIT_AMOUNT } from './deposit';
import { MAX_CARS_PER_REQUEST } from '../utils/availability';
import { NO_REFUND } from '../utils/receipt';

export const LEGAL_UPDATED = '30 décembre 2026';

export interface TextSection {
  title: string;
  paragraphs: string[];
}

// Hébergeur : nom et adresse obligatoires, même pour un site personnel (article 1-1 de la loi n° 2004-575 du 21 juin 2004)
export const LEGAL_SECTIONS: TextSection[] = [
  {
    title: 'Éditeur du site',
    paragraphs: [
      'Ce site est édité par un particulier, à titre non professionnel, pour un serveur de jeu de rôle. Comme le permet l’article 1-1 de la loi n° 2004-575 du 21 juin 2004, son identité n’est pas publiée. Elle est connue de l’hébergeur.',
      `Contact en jeu : ${CONTACTS.map((c) => `${c.phone} (${c.name})`).join(' ou ')}.`,
    ],
  },
  {
    title: 'Hébergeur',
    paragraphs: ['Render Services, Inc., 525 Brannan Street, Suite 300, San Francisco, CA 94107, États-Unis. Site : render.com.'],
  },
  {
    title: 'Un site de jeu de rôle',
    paragraphs: [
      'B&W, ses véhicules, ses biens, son agrément et ses adresses sont fictifs. Les prix sont en argent du jeu : rien n’est vendu ni loué dans la réalité, et aucun paiement réel n’est demandé.',
      'Ce site n’est ni affilié à Rockstar Games et Take-Two Interactive, ni approuvé par eux. Grand Theft Auto et les autres marques citées appartiennent à leurs propriétaires.',
    ],
  },
];

// Résumé des règles appliquées par le serveur, la FAQ et le contrat : garder l'ensemble d'accord
export const BOOKING_TERMS: TextSection[] = [
  {
    title: '1. Demande de réservation',
    paragraphs: [
      `Il faut un compte Discord pour réserver, et indiquer les coordonnées de votre personnage. Une demande porte sur ${MAX_CARS_PER_REQUEST} véhicules au plus, aux mêmes dates.`,
      'La demande est gratuite. Elle devient une réservation quand B & W la confirme. En attendant, nous gardons vos dates 3 jours au plus.',
    ],
  },
  {
    title: '2. Prix et paiement',
    paragraphs: [
      'Le prix dépend de la durée et des options choisies. Il est affiché avant l’envoi de la demande.',
      'Toute la location se paie en une fois, en argent du jeu, à la remise des clés. Le paiement n’est pas étalé.',
    ],
  },
  {
    title: '3. Caution',
    paragraphs: [
      `Une caution de ${DEPOSIT_AMOUNT.toLocaleString('fr-FR')} $ par véhicule est demandée à la remise des clés. Avec l’option « Assurance casse », rien n’est retenu dessus pour la casse. Une serrure ou des clés perdues restent à votre charge.`,
    ],
  },
  {
    title: '4. Annulation et modification',
    paragraphs: [
      'L’annulation est gratuite jusqu’à 2 heures avant le départ, depuis « Mes réservations ». Pour changer les dates ou les options avant le départ, appelez-nous : c’est gratuit aussi.',
      NO_REFUND,
    ],
  },
  {
    title: '5. Retrait et retour',
    paragraphs: [
      'Le lieu de retrait est fixé avec vous au téléphone. Présentez votre reçu de réservation, votre permis de conduire et une pièce d’identité de votre personnage.',
      'Si votre départ est passé quand nous répondons, nous le décalons avec vous, pour la même durée et au même prix, selon les disponibilités du véhicule.',
    ],
  },
  {
    title: '6. Responsabilité',
    paragraphs: [
      'De la remise des clés à la restitution, vous répondez des dégâts et de toute action illégale commise avec le véhicule, y compris s’il finit en fourrière.',
      'Le détail est dans le contrat, à lire et à accepter à la dernière étape de la réservation.',
    ],
  },
];
