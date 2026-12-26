export interface FaqItem {
  question: string;
  answer: string;
  category: 'Paiement & Caution' | 'Réservation & Annulation' | 'Prise en charge';
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    category: 'Paiement & Caution',
    question: 'Comment s’effectue le règlement chez B & W ?',
    answer: 'Chez B & W, vous réservez votre véhicule en quelques clics et vous réglez toute la location en une fois, sur place, lors de la remise des clés, après avoir inspecté le véhicule avec notre équipe. Le paiement n’est pas étalé, même pour plusieurs semaines ou plusieurs mois.'
  },
  {
    category: 'Paiement & Caution',
    question: 'Comment fonctionne la caution / dépôt de garantie ?',
    answer: 'Un dépôt de garantie est enregistré à la remise des clés, pour chaque véhicule loué. Il est de 16 150 $, le même pour tous les véhicules. Avec l’option « Assurance casse », rien n’est retenu dessus pour la casse.'
  },
  {
    category: 'Réservation & Annulation',
    question: 'Que se passe-t-il si je dois annuler ou modifier mon trajet ?',
    answer: 'L’annulation est gratuite jusqu’à 2 heures avant le départ, depuis « Mes réservations », en vous connectant avec Discord. Pour changer les dates ou les options avant le départ, appelez-nous : la modification est gratuite aussi. Une fois les clés remises, la location ne peut plus être annulée ni remboursée, même si vous rendez le véhicule plus tôt.'
  },
  {
    category: 'Réservation & Annulation',
    question: 'Puis-je réserver plusieurs véhicules en même temps ?',
    answer: 'Oui, jusqu’à 4 véhicules aux mêmes dates : ouvrez la réservation d’un véhicule, puis « Ajouter un autre véhicule ». Vous recevez un seul contrat pour l’ensemble, et un dossier par véhicule, à annuler séparément si besoin.'
  },
  {
    category: 'Réservation & Annulation',
    question: 'Qui est responsable du véhicule pendant la location ?',
    answer: 'Vous. Vous répondez des dégâts et de toute action illégale commise avec le véhicule, y compris s’il finit en fourrière. L’option « Assurance casse » couvre les réparations de carrosserie et de moteur. Tout est écrit dans le contrat, à accepter avant d’envoyer la demande.'
  },
  {
    category: 'Réservation & Annulation',
    question: 'Faut-il un compte Discord pour réserver ?',
    answer: 'Oui. Vous vous connectez avec votre compte Discord, sans créer de mot de passe ni donner d’email. Nous lisons seulement votre identifiant, votre pseudo et votre avatar. Vous avez déjà réservé par email ? Connectez-vous, puis ajoutez ce dossier dans « Mes réservations » avec sa référence et votre email.'
  },
  {
    category: 'Réservation & Annulation',
    question: 'Combien de temps faut-il attendre la réponse ?',
    answer: 'Jusqu’à 3 jours, et nous vous gardons vos dates pendant ce temps. Si vous êtes pressé, appelez-nous. Si votre départ est passé quand nous répondons, nous le décalons avec vous, pour la même durée et au même prix, selon les disponibilités du véhicule.'
  },
  {
    category: 'Prise en charge',
    question: 'À quelles heures puis-je prendre ou rendre un véhicule ?',
    answer: 'À toute heure, de jour comme de nuit, 7 jours sur 7. Choisissez l’heure en réservant : nous confirmons le rendez-vous avec vous au téléphone.'
  },
  {
    category: 'Prise en charge',
    question: 'Où et comment récupérer le véhicule ?',
    answer: 'Après votre demande, nous vous appelons pour convenir ensemble du lieu de retrait. Le jour J, présentez : 1) Votre reçu de réservation (sur smartphone ou imprimé), 2) Votre permis de conduire valide, et 3) Une pièce d’identité en cours de validité.'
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
    desc: 'Un imprévu ? Annulez gratuitement en ligne, sans justificatif, jusqu’à 2 heures avant le départ. Pour modifier, un appel suffit. Une fois les clés remises, la location n’est plus remboursable.'
  },
  {
    number: '04',
    title: 'Prise en main express',
    desc: 'Grâce à votre reçu de réservation muni de son QR Code, vos formalités sont réglées en moins de 5 minutes.'
  }
];
