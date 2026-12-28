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
  'v-8582': '/vehicules/remorque-ts3.jpg',
  'v-8593': '/vehicules/bobcat-xl.jpg',
  'v-9144': '/vehicules/slamvan-custom-martin.jpg',
  'v-12652': '/vehicules/bf400.jpg',
  'v-11033': '/vehicules/remus-ff.jpg',
  'v-17774': '/vehicules/blista.jpg',
  'v-15145': '/vehicules/uranus-lozspeed-15145.jpg',
  'v-14670': '/vehicules/pounder-custom.jpg',
  'v-13635': '/vehicules/zion-classique.jpg',
  'v-14049': '/vehicules/rhinehart.jpg',
  'v-14314': '/vehicules/tailgater-s-honey.jpg',
  'v-14671': '/vehicules/shinobi.jpg',
  'v-15141': '/vehicules/draugur.jpg',
  'v-16969': '/vehicules/growler.jpg',
  'v-14340': '/vehicules/paragon-r-14340.jpg',
  'v-13909': '/vehicules/hardy.jpg',
  'v-18701': '/vehicules/specter.jpg',
  'v-19229': '/vehicules/club-19229.jpg',
  'v-18223': '/vehicules/blista-kanjo-18223.jpg',
  'v-19230': '/vehicules/prairie.jpg',
  'v-18222': '/vehicules/blista-kanjo-18222.jpg',
  'v-18286': '/vehicules/jugular.jpg',
  'v-19602': '/vehicules/vamos.jpg',
  'v-18546': '/vehicules/baller-st-d.jpg',
  'v-18574': '/vehicules/tulip-m-100.jpg',
  'v-18740': '/vehicules/everon-rs.jpg',
  'v-18869': '/vehicules/sultan-classique.jpg',
  'v-11002': '/vehicules/penumbra-ff-ff.jpg',
  'v-11032': '/vehicules/banshee-900r-ff.jpg',
  'v-10943': '/vehicules/firebolt-asp-ff.jpg',
  'v-11001': '/vehicules/elegy-retro-custom-ff-11001.jpg',
  'v-11035': '/vehicules/euros-ff.jpg',
  'v-11034': '/vehicules/rt3000-ff-11034.jpg',
  'v-10999': '/vehicules/sultan-rs.jpg',
  'v-10942': '/vehicules/flatbed.jpg',
  'v-11196': '/vehicules/vigero-zx.jpg',
  'v-11339': '/vehicules/outlaw-11339.jpg',
  'v-11036': '/vehicules/euros.jpg',
  'v-8978': '/vehicules/infernus-classique.jpg',
  'v-11009': '/vehicules/rhapsody.jpg',
  'v-11340': '/vehicules/outlaw-11340.jpg',
  'v-11341': '/vehicules/outlaw-11341.jpg',
  'v-12581': '/vehicules/paragon-r-12581.jpg',
  'v-13287': '/vehicules/x80-proto.jpg',
  'v-13556': '/vehicules/issi-classique.jpg',
  'v-8305': '/vehicules/z-type.jpg',
  'v-8306': '/vehicules/cavalcade-xl.jpg',
  'v-4439': '/vehicules/avarus.jpg',
  'v-7878': '/vehicules/uranus-lozspeed-7878.jpg',
  'v-7562': '/vehicules/uranus-lozspeed-7562.jpg',
  'v-7239': '/vehicules/vigero-zx-decapotable.jpg',
  'v-4919': '/vehicules/elegy-retro-custom.jpg',
  'v-2562': '/vehicules/hakuchou.jpg',
  'v-6706': '/vehicules/terminus.jpg',
  'v-7869': '/vehicules/kanjo-sj-ff.jpg',
  'v-8311': '/vehicules/vorschlaghammer.jpg',
  'v-6439': '/vehicules/dukes-ff.jpg',
  'v-8979': '/vehicules/cheetah-classique.jpg',
  'v-8991': '/vehicules/impaler-anticipation.jpg',
  'v-8417': '/vehicules/paragon-r-8417.jpg',
  'v-10309': '/vehicules/imorgon.jpg',
  'v-10308': '/vehicules/rt3000-ff-10308.jpg',
  'v-10710': '/vehicules/v-str.jpg',
  'v-10713': '/vehicules/tampa-drift.jpg',
  'v-10875': '/vehicules/paragon-r-10875.jpg',
  'v-10712': '/vehicules/windsor.jpg',
  'v-9042': '/vehicules/remorque-tb4.jpg',
  'v-8990': '/vehicules/gauntlet-classique-custom-le-king.jpg',
  'v-8988': '/vehicules/imperator-apocalypse-snot-rod.jpg',
  'v-9704': '/vehicules/massacro-course-nigel-gearsley.jpg',
  'v-9705': '/vehicules/asbo-dj.jpg',
  'v-9146': '/vehicules/voodoo-custom-ramone.jpg',
  'v-9706': '/vehicules/vectre-boost.jpg',
  'v-9147': '/vehicules/hustler-lizzie.jpg',
  'v-9703': '/vehicules/jb-700w-finn-mcmissile.jpg',
  'v-9520': '/vehicules/tulip-m-100-chicks.jpg',
  'v-10169': '/vehicules/dominator-asp-wingo.jpg',
  'v-10172': '/vehicules/manana-custom-patron-dinoco.jpg',
  'v-10171': '/vehicules/slamvan-custom-martin-japon.jpg',
  'v-10170': '/vehicules/slamvan-custom-smokey.jpg',
  'v-10307': '/vehicules/khamelion-holley-shiftwell.jpg',
  'v-10173': '/vehicules/buccaneer-custom-darrell-cartrip.jpg',
  'v-9040': '/vehicules/packer-mac.jpg',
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
