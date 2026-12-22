// Avis clients : un avis par location terminée (note de la prestation + note du véhicule).
// Les avis sont rangés dans db.reviews, à part des véhicules : la synchro Google Sheets
// remplace db.cars en entier et effacerait des notes stockées dedans.
import crypto from 'crypto';
import { cleanStr } from './security.mjs';

const MAX_COMMENT = 500;
const MAX_PUBLIC_REVIEWS = 300;

const isStars = (n) => Number.isInteger(n) && n >= 1 && n <= 5;
const average = (list) => Math.round((list.reduce((sum, n) => sum + n, 0) / list.length) * 10) / 10;

export function validateReview(body) {
  if (!isStars(body.serviceRating) || !isStars(body.vehicleRating)) {
    return { error: 'Donnez une note de 1 à 5 étoiles à la prestation et au véhicule.' };
  }
  if (body.comment !== undefined && typeof body.comment !== 'string') return { error: 'Commentaire invalide.' };
  if ((body.comment || '').length > MAX_COMMENT) return { error: `Commentaire trop long (${MAX_COMMENT} caractères maximum).` };
  return {
    data: {
      serviceRating: body.serviceRating,
      vehicleRating: body.vehicleRating,
      comment: cleanStr(body.comment, MAX_COMMENT),
    },
  };
}

export function buildReview(booking, data) {
  return {
    id: `avis-${crypto.randomBytes(8).toString('hex')}`,
    bookingId: booking.id,
    carId: booking.car.id,
    carName: booking.car.name,
    // Prénom + initiale seulement : l'avis est public
    author: `${booking.driver.firstName} ${booking.driver.lastName.charAt(0).toUpperCase()}.`,
    ...data,
    createdAt: new Date().toISOString(),
    hidden: false,
  };
}

// Dossier renvoyé au client, avec l'avis déjà laissé (ou null)
export function withReview(booking, reviews) {
  const r = reviews.find((x) => x.bookingId === booking.id);
  return {
    ...booking,
    review: r
      ? { serviceRating: r.serviceRating, vehicleRating: r.vehicleRating, comment: r.comment, createdAt: r.createdAt }
      : null,
  };
}

// Partie publique : jamais la référence du dossier ni les avis masqués
export function publicReviews(reviews) {
  const visible = reviews.filter((r) => !r.hidden);
  const byCar = new Map();
  for (const r of visible) byCar.set(r.carId, [...(byCar.get(r.carId) || []), r.vehicleRating]);
  return {
    reviews: visible
      .slice(0, MAX_PUBLIC_REVIEWS)
      .map(({ id, carId, carName, author, serviceRating, vehicleRating, comment, createdAt }) => ({
        id, carId, carName, author, serviceRating, vehicleRating, comment, createdAt,
      })),
    carRatings: Object.fromEntries([...byCar].map(([id, notes]) => [id, { rating: average(notes), count: notes.length }])),
    serviceRating: visible.length ? { rating: average(visible.map((r) => r.serviceRating)), count: visible.length } : null,
  };
}
