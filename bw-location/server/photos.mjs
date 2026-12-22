// Photos envoyées depuis l'admin, et photos choisies pour la flotte.
// db.carPhotos = { [id du véhicule]: adresse } : à part de db.cars, que la synchro Google Sheets remplace en entier.
import crypto from 'crypto';

export const MAX_PHOTO_BYTES = 1_500_000;
const MAX_CACHED = 40;

// Le type est lu dans le fichier lui-même, jamais cru sur parole (pas de SVG : il peut contenir du code)
function imageType(buf) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP') return 'image/webp';
  return null;
}

export function withPhoto(car, photos) {
  const url = Object.hasOwn(photos, car.id) ? photos[car.id] : null;
  if (!url) return car;
  return { ...car, image: url, gallery: [url, ...(car.gallery ?? []).filter((u) => u !== car.image && u !== url)], customPhoto: true };
}

export function createPhotoStore({ get, set }) {
  const cache = new Map();
  const remember = (id, photo) => {
    cache.set(id, photo);
    if (cache.size > MAX_CACHED) cache.delete(cache.keys().next().value);
    return photo;
  };
  return {
    // Renvoie { url } ou { error }
    async add(base64) {
      if (typeof base64 !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) return { error: 'Photo illisible.' };
      const data = Buffer.from(base64, 'base64');
      if (data.length > MAX_PHOTO_BYTES) return { error: 'Photo trop lourde.' };
      const type = imageType(data);
      if (!type) return { error: 'Format de photo non accepté (JPG, PNG ou WebP).' };
      const id = crypto.randomBytes(16).toString('hex');
      await set(`photo-${id}`, { type, base64 });
      remember(id, { type, data });
      return { url: `/photos/${id}` };
    },
    async read(id) {
      if (cache.has(id)) return cache.get(id);
      const saved = await get(`photo-${id}`);
      return saved ? remember(id, { type: saved.type, data: Buffer.from(saved.base64, 'base64') }) : null;
    },
  };
}
