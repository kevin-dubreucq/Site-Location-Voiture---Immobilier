export interface GtaBrandInfo {
  name: string;
  origin: string; // Equivalent réel / Lore GTA
  category: 'Luxe & Supercars' | 'Sport & Muscle' | 'Berlines & VIP' | 'Généraliste & 4x4' | 'Japonaises & Import';
}

export const GTA_BRANDS: GtaBrandInfo[] = [
  // Supercars & Hypercars
  { name: 'Pegassi', origin: 'Équivalent Lamborghini / Pagani / Ducati', category: 'Luxe & Supercars' },
  { name: 'Grotti', origin: 'Équivalent Ferrari', category: 'Luxe & Supercars' },
  { name: 'Pfister', origin: 'Équivalent Porsche', category: 'Luxe & Supercars' },
  { name: 'Truffade', origin: 'Équivalent Bugatti', category: 'Luxe & Supercars' },
  { name: 'Progen', origin: 'Équivalent McLaren', category: 'Luxe & Supercars' },
  { name: 'Overflod', origin: 'Équivalent Koenigsegg / Apollo', category: 'Luxe & Supercars' },
  { name: 'Dewbauchee', origin: 'Équivalent Aston Martin', category: 'Luxe & Supercars' },
  { name: 'Lampadati', origin: 'Équivalent Maserati / Alfa Romeo / De Tomaso', category: 'Luxe & Supercars' },
  { name: 'Ocelot', origin: 'Équivalent Jaguar / Lotus', category: 'Luxe & Supercars' },
  { name: 'Coil', origin: 'Équivalent Tesla / Rimac (100% Électrique)', category: 'Luxe & Supercars' },

  // Allemandes & Exécutives
  { name: 'Benefactor', origin: 'Équivalent Mercedes-Benz / AMG / Maybach', category: 'Berlines & VIP' },
  { name: 'Übermacht', origin: 'Équivalent BMW / Alpina', category: 'Berlines & VIP' },
  { name: 'Obey', origin: 'Équivalent Audi / Audi Sport', category: 'Berlines & VIP' },
  { name: 'Enus', origin: 'Équivalent Rolls-Royce / Bentley', category: 'Berlines & VIP' },
  { name: 'Vulcar', origin: 'Équivalent Volvo', category: 'Berlines & VIP' },

  // Américaines Muscle & Puissance
  { name: 'Bravado', origin: 'Équivalent Dodge / SRT', category: 'Sport & Muscle' },
  { name: 'Vapid', origin: 'Équivalent Ford / SVT', category: 'Sport & Muscle' },
  { name: 'Declasse', origin: 'Équivalent Chevrolet', category: 'Sport & Muscle' },
  { name: 'Invetero', origin: 'Équivalent Corvette', category: 'Sport & Muscle' },
  { name: 'Imponte', origin: 'Équivalent Pontiac', category: 'Sport & Muscle' },
  { name: 'Albany', origin: 'Équivalent Cadillac', category: 'Berlines & VIP' },

  // Japonaises & Tuners JDM
  { name: 'Annis', origin: 'Équivalent Nissan / Nismo', category: 'Japonaises & Import' },
  { name: 'Karin', origin: 'Équivalent Toyota / Subaru', category: 'Japonaises & Import' },
  { name: 'Dinka', origin: 'Équivalent Honda / Acura', category: 'Japonaises & Import' },

  // Tout-terrain & Baroudeurs
  { name: 'Gallivanter', origin: 'Équivalent Land Rover / Range Rover', category: 'Généraliste & 4x4' },
  { name: 'Canis', origin: 'Équivalent Jeep', category: 'Généraliste & 4x4' },
  { name: 'Mammoth', origin: 'Équivalent Hummer', category: 'Généraliste & 4x4' },
  { name: 'Weeny', origin: 'Équivalent Mini Cooper', category: 'Généraliste & 4x4' },
  { name: 'Bollokan', origin: 'Équivalent Hyundai', category: 'Généraliste & 4x4' },
  { name: 'BF', origin: 'Équivalent Volkswagen Buggy', category: 'Généraliste & 4x4' }
];

export const GTA_BRAND_NAMES = GTA_BRANDS.map(b => b.name);
