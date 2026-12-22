export interface FaqItem {
  question: string;
  answer: string;
  category: 'Paiement & Caution' | 'Réservation & Annulation' | 'Prise en charge';
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    category: 'Paiement & Caution',
    question: 'Comment s’effectue le règlement chez B & W ?',
    answer: 'Chez B & W, vous réservez votre véhicule en quelques clics et vous réglez sur place lors de la remise des clés, après avoir inspecté le véhicule avec notre équipe.'
  },
  {
    category: 'Paiement & Caution',
    question: 'Comment fonctionne la caution / dépôt de garantie ?',
    answer: 'Un dépôt de garantie est enregistré au moment de la signature du contrat, à la remise des clés. Il est de 16 150 €, le même pour tous les véhicules. Avec l’option « Assurance casse », rien n’est retenu dessus pour la casse.'
  },
  {
    category: 'Réservation & Annulation',
    question: 'Que se passe-t-il si je dois annuler ou modifier mon trajet ?',
    answer: 'L’annulation et la modification sont gratuites et sans pénalité jusqu’à 2 heures avant l’heure de départ prévue. Vous pouvez annuler en 1 clic depuis le portail « Gérer ma réservation » avec votre référence de bon.'
  },
  {
    category: 'Prise en charge',
    question: 'Où et comment récupérer le véhicule ?',
    answer: 'Après votre demande, nous vous appelons pour convenir ensemble du lieu de retrait. Le jour J, présentez : 1) Votre bon de réservation (sur smartphone ou imprimé), 2) Votre permis de conduire valide, et 3) Une pièce d’identité en cours de validité.'
  }
];

export const WHY_POINTS = [
  {
    number: '01',
    title: 'Préparés ou d’origine',
    desc: 'Certains de nos véhicules sont préparés, d’autres gardent leur préparation d’origine. Le détail est indiqué sur la fiche de chaque véhicule.'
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
    title: 'Prise en main express',
    desc: 'Grâce à votre Bon de réservation muni de son QR Code, vos formalités sont réglées en moins de 5 minutes.'
  }
];
