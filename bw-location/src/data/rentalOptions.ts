// Options de location RP. Les mêmes clés et prix sont dans server/rentalOptions.mjs : garder les deux identiques.
export type RentalOptionKey = 'assurance' | 'conducteur' | 'plein' | 'livraison' | 'doubleCles';

export interface RentalOption {
  key: RentalOptionKey;
  label: string;
  description: string;
  price: number;
  per: 'jour' | 'forfait';
  badge?: string;
}

export const RENTAL_OPTIONS: RentalOption[] = [
  {
    key: 'assurance',
    label: 'Assurance casse',
    description:
      'Les réparations (carrosserie et moteur) sont prises en charge par B & W : rien n’est retenu sur la caution pour la casse. Serrure et clés perdues restent à votre charge.',
    price: 150,
    per: 'jour',
    badge: 'Recommandé',
  },
  {
    key: 'conducteur',
    label: 'Conducteur additionnel',
    description: 'Un second citoyen peut prendre le volant. Donnez son nom et prénom RP lors de l’appel.',
    price: 100,
    per: 'jour',
  },
  {
    key: 'plein',
    label: 'Retour sans faire le plein',
    description: 'Rendez le véhicule avec le réservoir vide, on s’occupe du plein.',
    price: 750,
    per: 'forfait',
  },
  {
    key: 'livraison',
    label: 'Livraison et récupération',
    description: 'Un employé vous dépose le véhicule et vient le récupérer où vous voulez à Los Santos.',
    price: 1000,
    per: 'forfait',
  },
  {
    key: 'doubleCles',
    label: 'Double des clés',
    description: 'Une deuxième clé pour partager le véhicule avec votre équipe ou votre entreprise.',
    price: 1500,
    per: 'forfait',
  },
];

export const optionPrice = (o: RentalOption, days: number) => (o.per === 'jour' ? o.price * days : o.price);

export const computeOptionsPrice = (options: Record<string, boolean>, days: number) =>
  RENTAL_OPTIONS.reduce((sum, o) => sum + (options[o.key] ? optionPrice(o, days) : 0), 0);

// Libellés des options cochées (les anciennes réservations gardent leurs anciennes clés)
const LEGACY_LABELS: Record<string, string> = {
  zeroDeductible: 'Pack Sérénité 0 € franchise',
  extraDriver: 'Conducteur additionnel',
  childSeat: 'Siège enfant',
  snowChains: 'Chaînes neige',
};
export const selectedOptionLabels = (options: Record<string, boolean> | undefined) =>
  Object.entries(options || {})
    .filter(([, v]) => v)
    .map(([k]) => RENTAL_OPTIONS.find((o) => o.key === k)?.label || LEGACY_LABELS[k])
    .filter((l): l is string => Boolean(l));
