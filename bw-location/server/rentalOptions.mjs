// Options de location RP. Mêmes clés et prix que src/data/rentalOptions.ts : garder les deux identiques.
export const RENTAL_OPTIONS = [
  { key: 'assurance', price: 500, per: 'jour' },
  { key: 'conducteur', price: 100, per: 'jour' },
  { key: 'plein', price: 750, per: 'forfait' },
  { key: 'livraison', price: 1000, per: 'forfait' },
  { key: 'doubleCles', price: 1500, per: 'forfait' },
];
export const OPTION_KEYS = RENTAL_OPTIONS.map((o) => o.key);

export function computeOptionsPrice(options, days) {
  return RENTAL_OPTIONS.reduce((sum, o) => sum + (options[o.key] ? (o.per === 'jour' ? o.price * days : o.price) : 0), 0);
}
