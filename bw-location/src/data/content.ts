export interface Testimonial {
  id: string;
  name: string;
  role: string;
  city: string;
  rating: number;
  date: string;
  comment: string;
  carModel: string;
  avatar: string;
}

export const TESTIMONIALS: Testimonial[] = [
  {
    id: 't-1',
    name: 'Alexandre de Montalembert',
    role: 'Directeur Général Cabinet Conseil',
    city: 'LSIA Airport',
    rating: 5,
    date: 'Il y a 3 jours',
    comment: 'Service au top chez B & W ! Bon de réservation reçu en 30 secondes chrono, et le véhicule était préparé au millimètre au Terminal. Prise en charge ultra rapide.',
    carModel: 'Pfister Neon',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80'
  },
  {
    id: 't-2',
    name: 'Éléonore Vasseur',
    role: 'Architecte d’intérieur',
    city: 'Vinewood Hills',
    rating: 5,
    date: 'Il y a 1 semaine',
    comment: 'L’équipe de B & W à Vinewood était d’une courtoisie remarquable. La voiture était impeccable et la préparation Los Santos Customs se sent immédiatement sur la route.',
    carModel: 'Gallivanter Baller ST',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80'
  },
  {
    id: 't-3',
    name: 'Karim Benali',
    role: 'Consultant Tech & Conférencier',
    city: 'Del Perro Beach',
    rating: 5,
    date: 'Il y a 2 semaines',
    comment: 'Réservation express pour un week-end à Del Perro. J’ai présenté mon bon avec le QR code, remis mon permis au comptoir, 5 minutes montre en main et j’avais les clés de l’Übermacht Cypher.',
    carModel: 'Übermacht Cypher',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80'
  }
];

export interface FaqItem {
  question: string;
  answer: string;
  category: 'Paiement & Caution' | 'Réservation & Annulation' | 'Prise en charge' | 'Assurances';
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    category: 'Paiement & Caution',
    question: 'Comment s’effectue le règlement chez B & W ?',
    answer: 'Chez B & W, vous réservez votre véhicule en quelques clics et vous réglez directement en agence lors de la remise des clés, après avoir inspecté le véhicule avec notre équipe.'
  },
  {
    category: 'Paiement & Caution',
    question: 'Quels sont les moyens de paiement acceptés au comptoir le jour du départ ?',
    answer: 'En agence, vous pouvez régler en espèces (Cash Los Santos), par virement Maze Bank ou sur facture faction/entreprise pour les comptes professionnels validés.'
  },
  {
    category: 'Paiement & Caution',
    question: 'Comment fonctionne la caution / dépôt de garantie ?',
    answer: 'Un dépôt de garantie est enregistré au moment de la signature du contrat en agence. Le montant dépend de la catégorie du véhicule. Avec l’option « Sérénité Zéro Franchise », le dépôt est réduit au strict minimum.'
  },
  {
    category: 'Réservation & Annulation',
    question: 'Que se passe-t-il si je dois annuler ou modifier mon trajet ?',
    answer: 'L’annulation et la modification sont gratuites et sans pénalité jusqu’à 2 heures avant l’heure de départ prévue. Vous pouvez annuler en 1 clic depuis le portail « Gérer ma réservation » avec votre référence de bon.'
  },
  {
    category: 'Prise en charge',
    question: 'Quels documents dois-je présenter en agence pour retirer la voiture ?',
    answer: 'Il vous suffit de présenter : 1) Votre bon de réservation (sur smartphone ou imprimé), 2) Votre permis de conduire valide, et 3) Une pièce d’identité en cours de validité.'
  },
  {
    category: 'Assurances',
    question: 'Les véhicules sont-ils assurés d’office ?',
    answer: 'Oui, tous nos véhicules incluent de base une assurance Responsabilité Civile illimitée, la protection contre le vol et l’incendie, ainsi qu’une assistance dépannage 24h/24 et 7j/7 dans tout San Andreas.'
  }
];

export const WHY_POINTS = [
  {
    number: '01',
    title: 'Préparation Los Santos Customs',
    desc: 'Tous nos véhicules disposent de configurations tuning détaillées (Moteur, Transmission, Freins, Suspension de 1 à 5).'
  },
  {
    number: '02',
    title: 'Tarif et disponibilité garantis',
    desc: 'Dès validation de votre demande, le véhicule exact choisi est physiquement bloqué pour vous au tarif convenu.'
  },
  {
    number: '03',
    title: 'Annulation libre jusqu’à H-2',
    desc: 'Un imprévu ? Annulez ou modifiez votre réservation gratuitement sans justificatif jusqu’à 2 heures avant le départ.'
  },
  {
    number: '04',
    title: 'Prise en main express en agence',
    desc: 'Grâce à votre Bon de réservation muni de son QR Code, vos formalités au comptoir sont réglées en moins de 5 minutes.'
  }
];
