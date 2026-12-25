// Photos choisies pour la flotte : des liens https, rien n'est envoyé ni copié sur le site.
// Les photos envoyées avant le 25/12/2026 restent lisibles à leur adresse /photos/<id>.
// db.carPhotos = { [id du véhicule]: adresse } : à part de db.cars, que la synchro Google Sheets remplace en entier.
const MAX_CACHED = 40;

export function withPhoto(car, photos) {
  const url = Object.hasOwn(photos, car.id) ? photos[car.id] : null;
  if (!url) return car;
  return { ...car, image: url, gallery: [url, ...(car.gallery ?? []).filter((u) => u !== car.image && u !== url)], customPhoto: true };
}

export function createPhotoStore({ get }) {
  const cache = new Map();
  const remember = (id, photo) => {
    cache.set(id, photo);
    if (cache.size > MAX_CACHED) cache.delete(cache.keys().next().value);
    return photo;
  };
  return {
    async read(id) {
      if (cache.has(id)) return cache.get(id);
      const saved = await get(`photo-${id}`);
      return saved ? remember(id, { type: saved.type, data: Buffer.from(saved.base64, 'base64') }) : null;
    },
  };
}
