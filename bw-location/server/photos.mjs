// Photos choisies pour la flotte : des liens https, rien n'est envoyé ni copié sur le site.
// Les photos envoyées avant le 25/12/2026 restent lisibles à leur adresse /photos/<id>.
// db.carPhotos = { [id du véhicule]: adresse } : à part de db.cars, que la synchro Google Sheets remplace en entier.
const MAX_CACHED = 40;

// Photos de nos propres véhicules, rangées dans public/vehicules/ : { [id du véhicule]: adresse }.
// Elles passent avant la photo de la feuille Google ; un choix fait dans l'admin passe avant elles.
const SITE_PHOTOS = {
  'v-9142': '/vehicules/banshee-900r-flash-mcqueen.jpg',
  'v-9140': '/vehicules/brioso-300-luigi.jpg',
  'v-9145': '/vehicules/surfer-custom.jpg',
  'v-9041': '/vehicules/winky-le-general.jpg',
  'v-9519': '/vehicules/flash-gt-raoul-caroule.jpg',
  'v-9707': '/vehicules/specter-custom.jpg',
  'v-5658': '/vehicules/buffalo-stx.jpg',
  'v-6929': '/vehicules/turismo-classique.jpg',
  'v-11003': '/vehicules/penumbra-ff.jpg',
  'v-10711': '/vehicules/jester-classique-ff.jpg',
  'v-8581': '/vehicules/monstrociti.jpg',
  'v-10168': '/vehicules/cheburek.jpg',
  'v-11000': '/vehicules/elegy-retro-custom-ff.jpg',
  'v-10714': '/vehicules/cinquemila.jpg',
  'v-10167': '/vehicules/club.jpg',
  'v-10165': '/vehicules/zr350.jpg',
  'v-10166': '/vehicules/zr350.jpg',
  'v-9143': '/vehicules/eudora-flo.jpg',
  'v-16938': '/vehicules/sugoi.jpg',
  'v-8989': '/vehicules/hermes-hudson-hornet-doc.jpg',
  'v-11008': '/vehicules/stafford.jpg',
  'v-9141': '/vehicules/comet-s2-sally.jpg',
  'v-2187': '/vehicules/xa-21.jpg',
  'v-7597': '/vehicules/woodlander.jpg',
  'v-8992': '/vehicules/gauntlet-classique.jpg',
};

export function withPhoto(car, photos) {
  const chosen = Object.hasOwn(photos, car.id) ? photos[car.id] : null;
  const url = chosen || (Object.hasOwn(SITE_PHOTOS, car.id) ? SITE_PHOTOS[car.id] : null);
  if (!url) return car;
  const gallery = [url, ...(car.gallery ?? []).filter((u) => u !== car.image && u !== url)];
  return { ...car, image: url, gallery, ...(chosen && { customPhoto: true }) };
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
