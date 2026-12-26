import { Property, PropertyInput } from '../types';
import { dollars } from '../utils/accounting';

// Mêmes valeurs que server/properties.mjs : garder les deux identiques.
export const PROPERTY_TYPES = ['Appartement', 'Maison', 'Villa', 'Bureau', 'Local commercial', 'Entrepôt'];
export const MAX_PROPERTY_PHOTOS = 8;

export const DEAL_LABELS: Record<PropertyInput['deal'], string> = { location: 'À louer', vente: 'À vendre' };

export const propertyPrice = (p: Pick<Property, 'deal' | 'price'>) =>
  p.deal === 'location' ? `${dollars(p.price)} par semaine` : dollars(p.price);

/** « 3 pièces · 2 places de stationnement · Meublé », sans ce qui n'est pas précisé */
export const propertyFacts = (p: Pick<Property, 'rooms' | 'parking' | 'furnished'>) =>
  [
    p.rooms > 0 && `${p.rooms} pièce${p.rooms > 1 ? 's' : ''}`,
    p.parking > 0 && `${p.parking} place${p.parking > 1 ? 's' : ''} de stationnement`,
    p.furnished && 'Meublé',
  ].filter(Boolean) as string[];
