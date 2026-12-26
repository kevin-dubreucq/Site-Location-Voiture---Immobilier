// Véhicules de particuliers : un joueur propose son véhicule, un admin valide, le site le met en location.
// Rangés dans db.externalListings, à part de db.cars : la synchro Google Sheets remplace db.cars en entier.
// Le nom, le téléphone et la plaque du propriétaire ne sortent jamais des routes admin.
import crypto from 'crypto';
import { PRICING_MODES, ratesFromDay, ratesFromNewPrice } from './pricing.mjs';
import { cleanStr, photoUrl, validateCar, DEFAULT_PHOTO, DEPOSIT_AMOUNT, EMAIL_RE, MAX_AMOUNT } from './security.mjs';

// Partage du prix de location. Mêmes taux que src/data/externalShare.ts : garder les deux identiques.
export const SHARE = { taxes: 0.2, owner: 0.4, bw: 0.4 };
export const LISTING_STATUSES = ['en_attente', 'validée', 'refusée', 'retirée'];
export const MAX_PENDING_LISTINGS = 200;

const PHONE_RE = /^[0-9+ .()-]{6,30}$/;
const ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

// B & W reçoit le reste, pour que la somme des trois parts tombe toujours juste
export function splitPrice(base) {
  const taxes = Math.round(base * SHARE.taxes);
  const owner = Math.round(base * SHARE.owner);
  return { base, taxes, owner, bw: base - taxes - owner };
}

// Montant entier positif, null si la case est vide, undefined si la valeur est invalide
function amount(value) {
  if (value === undefined || value === null || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 1 && n <= MAX_AMOUNT ? Math.round(n) : undefined;
}

// Trois façons de fixer le tarif : les trois prix, le jour seul, ou le prix neuf.
// Les prix calculés le sont ici : ceux envoyés par le navigateur ne comptent pas.
function resolveRates(v, vehicle) {
  if (!PRICING_MODES.includes(v.pricingMode)) return { error: 'Choisissez comment fixer le tarif.' };
  if (v.pricingMode === 'new') {
    const newPrice = amount(v.newPrice);
    if (!newPrice) return { error: 'Prix neuf du véhicule invalide.' };
    return { pricing: { mode: 'new', newPrice }, rates: ratesFromNewPrice(newPrice, vehicle) };
  }
  const pricePerDay = amount(v.pricePerDay);
  if (!pricePerDay) return { error: 'Tarif par jour invalide.' };
  if (v.pricingMode === 'day') return { pricing: { mode: 'day' }, rates: ratesFromDay(pricePerDay) };
  const pricePerWeek = amount(v.pricePerWeek);
  const pricePerMonth = amount(v.pricePerMonth);
  if (!pricePerWeek || !pricePerMonth) return { error: 'Indiquez aussi un tarif par semaine et par mois valides.' };
  return { pricing: { mode: 'manual' }, rates: { pricePerDay, pricePerWeek, pricePerMonth } };
}

// Renvoie { data: { owner, plate, pricing, car } } ou { error }.
// `discord` : compte vérifié du propriétaire. Il ne manque que sur les demandes d'avant Discord, qui ont un email.
export function validateListing(body, { carId, categories, collections, discord }) {
  const o = body.owner && typeof body.owner === 'object' ? body.owner : {};
  const owner = {
    firstName: cleanStr(o.firstName, 60),
    lastName: cleanStr(o.lastName, 60),
    phone: cleanStr(o.phone, 30),
    email: discord ? '' : cleanStr(o.email, 120).toLowerCase(),
    ...(discord ? { discord } : {}),
  };
  if (!owner.firstName || !owner.lastName) return { error: 'Prénom et nom du propriétaire requis.' };
  if (!PHONE_RE.test(owner.phone)) return { error: 'Numéro de téléphone invalide.' };
  if (!discord && !EMAIL_RE.test(owner.email)) return { error: 'Email (ou pseudo@discord) invalide.' };

  const v = body.vehicle && typeof body.vehicle === 'object' ? body.vehicle : {};
  const plate = cleanStr(v.plate, 12).toUpperCase();
  if (!/^[A-Z0-9 -]{2,12}$/.test(plate)) return { error: 'Plaque invalide (2 à 12 lettres ou chiffres).' };
  const category = cleanStr(v.category, 60);
  if (!categories.includes(category)) return { error: 'Choisissez une catégorie de la liste.' };
  // Tout véhicule du site appartient à une collection
  const collection = cleanStr(v.collection, 60);
  if (!collections.includes(collection)) return { error: 'Choisissez une collection de la liste.' };

  const rawImage = cleanStr(v.image, 1001);
  const image = rawImage ? photoUrl(rawImage) : DEFAULT_PHOTO;
  if (!image) return { error: 'La photo doit être un lien https:// valide.' };

  const name = cleanStr(v.name, 80);
  const { car, error } = validateCar(
    {
      name,
      model: name,
      brand: v.brand,
      category,
      collection,
      pricePerDay: 1, // remplacé plus bas, une fois la préparation vérifiée
      depositAmount: DEPOSIT_AMOUNT,
      tuning: v.tuning,
      seats: v.seats,
      doors: v.doors,
      luggage: v.luggage,
      fuelType: v.fuelType,
      image,
      gallery: [image],
      features: [],
      rating: 0,
      reviewsCount: 0,
      includedKm: 'Kilométrage illimité',
      available: true,
      highlightText: v.description,
      tag: 'Particulier',
    },
    carId
  );
  if (error) return { error };
  const { pricing, rates, error: rateError } = resolveRates(v, car);
  if (rateError) return { error: rateError };
  return { data: { owner, plate, pricing, car: { ...car, ...rates } } };
}

export function newListingIds(listings) {
  let suffix;
  do {
    suffix = [...crypto.randomBytes(6)].map((b) => ID_ALPHABET[b % ID_ALPHABET.length]).join('');
  } while (listings.some((l) => l.id.endsWith(suffix)));
  return { id: `LE-${new Date().getFullYear()}-${suffix}`, carId: `ext-${suffix.toLowerCase()}` };
}

// Un même propriétaire : même compte Discord, sinon même email
export const ownerKey = (owner) => (owner.discord ? `discord:${owner.discord.id}` : owner.email);

export function buildListing(id, data) {
  return { id, status: 'en_attente', ...data, createdAt: new Date().toISOString(), validatedAt: null };
}

// Véhicules visibles et réservables sur le site, sans aucune donnée du propriétaire
export function publishedCars(listings) {
  return listings
    .filter((l) => l.status === 'validée')
    .map(({ car }) => ({
      ...car,
      external: true,
      features: [
        ...car.features,
        ...(car.pricePerWeek ? [`Tarif semaine : ${car.pricePerWeek} $`] : []),
        ...(car.pricePerMonth ? [`Tarif mois : ${car.pricePerMonth} $`] : []),
      ],
    }));
}

// Dossier vu par l'admin : ajoute le propriétaire à contacter et à payer
export function withOwner(booking, listings) {
  if (!booking.car.external) return booking;
  const listing = listings.find((l) => l.car.id === booking.car.id);
  return { ...booking, externalOwner: listing ? { listingId: listing.id, plate: listing.plate, ...listing.owner } : null };
}
