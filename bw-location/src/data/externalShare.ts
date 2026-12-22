// Partage du prix de location d'un véhicule de particulier.
// Mêmes taux et même arrondi que server/externalListings.mjs : garder les deux identiques.
export const SHARE_PARTS = [
  { key: 'taxes', label: 'Taxes', percent: 20 },
  { key: 'owner', label: 'Pour le propriétaire', percent: 40 },
  { key: 'bw', label: 'Pour B & W', percent: 40 },
] as const;

export function splitPrice(base: number) {
  const taxes = Math.round(base * 0.2);
  const owner = Math.round(base * 0.4);
  return { base, taxes, owner, bw: base - taxes - owner };
}
