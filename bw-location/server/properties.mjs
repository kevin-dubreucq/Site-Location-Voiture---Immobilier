// Biens immobiliers à louer ou à vendre, saisis par l'admin.
// Rangés dans db.properties, à part de db.cars : la synchro Google Sheets remplace db.cars en entier.
// La note privée (adresse exacte, propriétaire…) et les brouillons ne sortent jamais des routes admin.
import crypto from 'crypto';
import { cleanStr, photoUrl, MAX_AMOUNT } from './security.mjs';

// Mêmes valeurs que src/data/properties.ts : garder les deux identiques.
export const PROPERTY_TYPES = ['Appartement', 'Maison', 'Villa', 'Bureau', 'Local commercial', 'Entrepôt'];
export const PROPERTY_DEALS = ['location', 'vente'];
export const PROPERTY_STATUSES = ['brouillon', 'disponible', 'réservé', 'conclu'];
export const MAX_PROPERTIES = 300;
const MAX_PHOTOS = 8;
const PUBLIC_STATUSES = ['disponible', 'réservé'];
// Liste des champs publiés : un champ ajouté plus tard reste privé tant qu'il n'est pas inscrit ici
const PUBLIC_FIELDS = ['id', 'title', 'type', 'deal', 'status', 'district', 'price', 'deposit', 'rooms', 'parking', 'furnished', 'photos', 'description', 'createdAt'];

const ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

// Entier compris entre min et max, 0 si la case est vide, null si la valeur est invalide
function whole(value, min, max) {
  if (value === undefined || value === null || value === '') return 0;
  const n = Number(value);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
}

// Renvoie { data } ou { error }
export function validateProperty(body) {
  const title = cleanStr(body.title, 80);
  if (!title) return { error: 'Donnez un titre au bien.' };
  if (!PROPERTY_TYPES.includes(body.type)) return { error: 'Choisissez un type de bien de la liste.' };
  if (!PROPERTY_DEALS.includes(body.deal)) return { error: 'Choisissez entre location et vente.' };
  if (!PROPERTY_STATUSES.includes(body.status)) return { error: 'Statut invalide.' };
  const district = cleanStr(body.district, 60);
  if (!district) return { error: 'Indiquez le quartier.' };
  const price = whole(body.price, 1, MAX_AMOUNT);
  if (!price) return { error: 'Prix invalide.' };
  const deposit = body.deal === 'location' ? whole(body.deposit, 0, MAX_AMOUNT) : 0; // pas de caution sur une vente
  if (deposit === null) return { error: 'Caution invalide.' };
  const rooms = whole(body.rooms, 0, 100);
  const parking = whole(body.parking, 0, 100);
  if (rooms === null || parking === null) return { error: 'Nombre de pièces ou de places invalide.' };

  const list = Array.isArray(body.photos) ? body.photos : [];
  if (list.length > MAX_PHOTOS) return { error: `${MAX_PHOTOS} photos au maximum.` };
  const photos = list.map(photoUrl);
  if (photos.some((p) => !p)) return { error: 'Chaque photo doit être un lien https:// valide.' };

  return {
    data: {
      title,
      type: body.type,
      deal: body.deal,
      status: body.status,
      district,
      price,
      deposit,
      rooms,
      parking,
      furnished: body.furnished === true,
      photos,
      description: cleanStr(body.description, 1000),
      privateNote: cleanStr(body.privateNote, 500),
    },
  };
}

export function newPropertyId(properties) {
  let id;
  do {
    id = `IM-${[...crypto.randomBytes(6)].map((b) => ID_ALPHABET[b % ID_ALPHABET.length]).join('')}`;
  } while (properties.some((p) => p.id === id));
  return id;
}

// Biens visibles sur le site : ni brouillon, ni bien déjà loué ou vendu, ni information privée
export function publishedProperties(properties) {
  return properties
    .filter((p) => PUBLIC_STATUSES.includes(p.status))
    .map((p) => Object.fromEntries(PUBLIC_FIELDS.map((key) => [key, p[key]])));
}
