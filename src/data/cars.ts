import { Car } from '../types';

export const CARS: Car[] = [
  {
    id: 'car-grotti-itali-rsx',
    name: 'Grotti Itali RSX',
    brand: 'Grotti',
    model: 'Itali RSX V8 Bi-Turbo Hybrid AWD',
    category: 'Sport & Supercars',
    collection: 'Prestige & Diamond',
    pricePerDay: 290,
    originalPrice: 350,
    tuning: {
      engineLevel: 5,       // Moteur Nv. 5 Full Compétition
      transmissionLevel: 5, // Transmission Nv. 5
      brakesLevel: 5,       // Freins Céramique Nv. 5
      suspensionLevel: 5,   // Suspension Slammed Nv. 5
      turbo: true
    },
    seats: 2,
    doors: 2,
    luggage: 2,
    fuelType: 'Thermique',
    image: 'https://images.unsplash.com/photo-1583121274602-3e2820c69888?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1583121274602-3e2820c69888?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&w=1200&q=80'
    ],
    features: [
      'Moteur EMS Niveau 5 Full Reprog',
      'Transmission Sport Compétition Niveau 5',
      'Freins de piste céramique Niveau 5',
      'Suspension sport abaissée Niveau 5',
      'Aileron aéro-actif dynamique & Turbo'
    ],
    rating: 4.98,
    reviewsCount: 142,
    tag: 'Supercar n°1 Los Santos',
    depositAmount: 2500,
    includedKm: 'Kilométrage illimité dans tout San Andreas',
    available: true,
    highlightText: 'La supercar la plus redoutable pour dominer Vinewood Boulevard et les autoroutes de l’ouest.'
  },
  {
    id: 'car-pegassi-toros',
    name: 'Pegassi Toros',
    brand: 'Pegassi',
    model: 'Toros Super SUV V12 Bi-Turbo',
    category: 'SUV & Baroudeurs',
    collection: 'Off-Road & SUV',
    pricePerDay: 230,
    originalPrice: 280,
    tuning: {
      engineLevel: 4,
      transmissionLevel: 4,
      brakesLevel: 5,
      suspensionLevel: 4,
      turbo: true
    },
    seats: 5,
    doors: 5,
    luggage: 5,
    fuelType: 'Thermique',
    image: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80'
    ],
    features: [
      'Upgrade Moteur Niveau 4 + Turbo',
      'Transmission intégrale Sport Niveau 4',
      'Freins ventilés surdimensionnés Niveau 5',
      'Suspension pneumatique pilotée Niveau 4',
      'Habitacle sport en alcantara surpiqué'
    ],
    rating: 4.95,
    reviewsCount: 98,
    tag: 'Super-SUV V12',
    depositAmount: 1800,
    includedKm: 'Kilométrage illimité',
    available: true,
    highlightText: 'Vitesse de supercar et habitabilité de SUV pour rouler en groupe avec panache.'
  },
  {
    id: 'car-pfister-neon',
    name: 'Pfister Neon',
    brand: 'Pfister',
    model: 'Neon Dual Motor AWD Performance',
    category: '100% Électriques',
    collection: 'Électrique Futur',
    pricePerDay: 240,
    originalPrice: 290,
    tuning: {
      engineLevel: 5,
      transmissionLevel: 5,
      brakesLevel: 5,
      suspensionLevel: 4,
      turbo: false
    },
    seats: 4,
    doors: 4,
    luggage: 3,
    fuelType: 'Électrique',
    image: 'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=1200&q=80'
    ],
    features: [
      'Upgrade Moteur Électrique Niveau 5 (Full EMS Tuning)',
      'Transmission directe Niveau 5',
      'Kit Freins Régénératifs Niveau 5',
      'Suspension sport rabaissée Niveau 4',
      'Accélération silencieuse foudroyante'
    ],
    rating: 4.96,
    reviewsCount: 88,
    tag: 'Furtive & Ultra-Rapide',
    depositAmount: 1600,
    includedKm: 'Kilométrage illimité',
    available: true,
    highlightText: 'Monstre d’accélération silencieuse pour sillonner les quartiers chics sans faire de bruit.'
  },
  {
    id: 'car-pfister-comet-s2',
    name: 'Pfister Comet S2',
    brand: 'Pfister',
    model: 'Comet S2 Coupé Flat-6 Bi-Turbo',
    category: 'Sport & Supercars',
    collection: 'Prestige & Diamond',
    pricePerDay: 260,
    originalPrice: 310,
    tuning: {
      engineLevel: 5,
      transmissionLevel: 5,
      brakesLevel: 4,
      suspensionLevel: 4,
      turbo: true
    },
    seats: 2,
    doors: 2,
    luggage: 2,
    fuelType: 'Thermique',
    image: 'https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&w=1200&q=80'
    ],
    features: [
      'Moteur Flat-6 arrière Niveau 5 + Turbo',
      'Transmission de compétition Niveau 5',
      'Freins de piste Niveau 4',
      'Suspension sportive abaissée Niveau 4',
      'Sonorité rauque incomparable'
    ],
    rating: 4.94,
    reviewsCount: 104,
    tag: 'Légende des Pistes',
    depositAmount: 2000,
    includedKm: 'Kilométrage illimité',
    available: true,
    highlightText: 'L’icône indémodable de Pfister, prête pour les runs sur Great Ocean Highway.'
  },
  {
    id: 'car-truffade-thrax',
    name: 'Truffade Thrax',
    brand: 'Truffade',
    model: 'Thrax W16 Quad-Turbo Carbon',
    category: 'Sport & Supercars',
    collection: 'Prestige & Diamond',
    pricePerDay: 350,
    originalPrice: 420,
    tuning: {
      engineLevel: 5,
      transmissionLevel: 5,
      brakesLevel: 5,
      suspensionLevel: 4,
      turbo: true
    },
    seats: 2,
    doors: 2,
    luggage: 1,
    fuelType: 'Thermique',
    image: 'https://images.unsplash.com/photo-1544829099-b9a0c07fad1a?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1544829099-b9a0c07fad1a?auto=format&fit=crop&w=1200&q=80'
    ],
    features: [
      'Monstre W16 Quadri-Turbo Niveau 5',
      'Transmission Ultra-Luxe Niveau 5',
      'Freins Carbone-Céramique Compétition Niveau 5',
      'Suspension aérodynamique pilotée Niveau 4',
      'Carrosserie intégrale en fibre de carbone apparente'
    ],
    rating: 4.99,
    reviewsCount: 65,
    tag: 'Hypercar d’Exception',
    depositAmount: 3500,
    includedKm: '500 km / jour inclus',
    available: true,
    highlightText: 'Le summum de l’ingénierie Truffade réservé à l’élite fortunée de Los Santos.'
  },
  {
    id: 'car-obey-omnis-egt',
    name: 'Obey Omnis e-GT',
    brand: 'Obey',
    model: 'Omnis e-GT Quattro Performance',
    category: '100% Électriques',
    collection: 'Électrique Futur',
    pricePerDay: 220,
    originalPrice: 260,
    tuning: {
      engineLevel: 4,
      transmissionLevel: 4,
      brakesLevel: 5,
      suspensionLevel: 4,
      turbo: false
    },
    seats: 5,
    doors: 4,
    luggage: 3,
    fuelType: 'Électrique',
    image: 'https://images.unsplash.com/photo-1603584173870-7f23fdae1b7a?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1603584173870-7f23fdae1b7a?auto=format&fit=crop&w=1200&q=80'
    ],
    features: [
      'Upgrade Moteur Électrique Niveau 4',
      'Transmission intégrale Quattro Niveau 4',
      'Freins surdimensionnés Niveau 5',
      'Suspension ferme de précision Niveau 4',
      'Technologie de blindage léger compatible'
    ],
    rating: 4.93,
    reviewsCount: 76,
    tag: 'AWD Haute Sécurité',
    depositAmount: 1500,
    includedKm: 'Kilométrage illimité',
    available: true,
    highlightText: 'Idéale pour les convois rapides et la sécurité des VIP à Los Santos.'
  },
  {
    id: 'car-benefactor-schafter-v12',
    name: 'Benefactor Schafter V12',
    brand: 'Benefactor',
    model: 'Schafter V12 6.0L Bi-Turbo Armored',
    category: 'Berlines Exécutives',
    collection: 'Exécutive & VIP',
    pricePerDay: 180,
    originalPrice: 220,
    tuning: {
      engineLevel: 5,
      transmissionLevel: 4,
      brakesLevel: 4,
      suspensionLevel: 3,
      turbo: true
    },
    seats: 4,
    doors: 4,
    luggage: 4,
    fuelType: 'Thermique',
    image: 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1200&q=80'
    ],
    features: [
      'Moteur V12 Biturbo Niveau 5 + Turbo',
      'Transmission sport renforcée Niveau 4',
      'Freins renforcés pour convoi lourd Niveau 4',
      'Suspension confort présidentielle Niveau 3',
      'Vitrage feuilleté pare-balles & protection renforcée'
    ],
    rating: 4.96,
    reviewsCount: 135,
    tag: 'Blindée VIP V12',
    depositAmount: 1400,
    includedKm: 'Kilométrage illimité',
    available: true,
    highlightText: 'La berline exécutive légendaire des leaders d’organisations et patrons de Pillbox Hill.'
  },
  {
    id: 'car-benefactor-dubsta-6x6',
    name: 'Benefactor Dubsta 6x6',
    brand: 'Benefactor',
    model: 'Dubsta 6x6 V8 Supercharged Off-Road',
    category: 'SUV & Baroudeurs',
    collection: 'Off-Road & SUV',
    pricePerDay: 220,
    originalPrice: 270,
    tuning: {
      engineLevel: 4,
      transmissionLevel: 3,
      brakesLevel: 4,
      suspensionLevel: 5,
      turbo: true
    },
    seats: 6,
    doors: 4,
    luggage: 6,
    fuelType: 'Thermique',
    image: 'https://images.unsplash.com/photo-1520031441872-265e4ff70366?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1520031441872-265e4ff70366?auto=format&fit=crop&w=1200&q=80'
    ],
    features: [
      'Transmission 6x6 permanente tous terrains',
      'Moteur V8 Compressé Niveau 4 + Turbo',
      'Garde au sol rehaussée Niveau 5 tout-terrain',
      'Treuil avant & rampe LED longue portée',
      'Pneus anti-crevaison renforcés'
    ],
    rating: 4.91,
    reviewsCount: 84,
    tag: 'Monstre 6 Roues',
    depositAmount: 1700,
    includedKm: 'Kilométrage illimité dans le comté',
    available: true,
    highlightText: 'Rien ne l’arrête, du sable de Sandy Shores aux rochers les plus abrupts de Blaine County.'
  },
  {
    id: 'car-ubermacht-cypher',
    name: 'Übermacht Cypher',
    brand: 'Übermacht',
    model: 'Cypher Track Edition 3.0L Bi-Turbo',
    category: 'Sport & Supercars',
    collection: 'Sport & Drift',
    pricePerDay: 175,
    originalPrice: 210,
    tuning: {
      engineLevel: 4,
      transmissionLevel: 4,
      brakesLevel: 4,
      suspensionLevel: 4,
      turbo: true
    },
    seats: 4,
    doors: 2,
    luggage: 3,
    fuelType: 'Thermique',
    image: 'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1200&q=80'
    ],
    features: [
      'Ligne d’échappement titane Übermacht M-Sport',
      'Moteur 6 cylindres en ligne Niveau 4 + Turbo',
      'Transmission de course Niveau 4',
      'Suspension pilotée réglable Niveau 4',
      'Différentiel autobloquant spécial drift'
    ],
    rating: 4.93,
    reviewsCount: 119,
    tag: 'Drift & Run Nocturne',
    depositAmount: 1200,
    includedKm: '400 km / jour inclus',
    available: true,
    highlightText: 'La voiture préférée des adeptes de rassemblements auto au Los Santos Car Meet.'
  },
  {
    id: 'car-ubermacht-rebla-gts',
    name: 'Übermacht Rebla GTS',
    brand: 'Übermacht',
    model: 'Rebla GTS V8 4.4L Competition AWD',
    category: 'SUV & Baroudeurs',
    collection: 'Off-Road & SUV',
    pricePerDay: 190,
    originalPrice: 230,
    tuning: {
      engineLevel: 4,
      transmissionLevel: 4,
      brakesLevel: 4,
      suspensionLevel: 3,
      turbo: true
    },
    seats: 5,
    doors: 5,
    luggage: 5,
    fuelType: 'Thermique',
    image: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1200&q=80'
    ],
    features: [
      'V8 Bi-Turbo puissant Niveau 4 + Turbo',
      'Transmission xDrive Sport Niveau 4',
      'Freins ventilés sport Niveau 4',
      'Suspension pneumatique adaptative Niveau 3',
      'Coffre géant pour tout votre équipement'
    ],
    rating: 4.9,
    reviewsCount: 71,
    tag: 'SUV Sportif Puissant',
    depositAmount: 1300,
    includedKm: 'Kilométrage illimité',
    available: true,
    highlightText: 'Polyvalent, ultra-rapide et confortable pour sillonner l’État de San Andreas en famille.'
  },
  {
    id: 'car-bravado-buffalo-stx',
    name: 'Bravado Buffalo STX',
    brand: 'Bravado',
    model: 'Buffalo STX Supercharged 6.2L V8',
    category: 'Berlines Exécutives',
    collection: 'Exécutive & VIP',
    pricePerDay: 160,
    originalPrice: 195,
    tuning: {
      engineLevel: 4,
      transmissionLevel: 4,
      brakesLevel: 4,
      suspensionLevel: 3,
      turbo: true
    },
    seats: 4,
    doors: 4,
    luggage: 4,
    fuelType: 'Thermique',
    image: 'https://images.unsplash.com/photo-1570374910699-2a9446d49ca7?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1570374910699-2a9446d49ca7?auto=format&fit=crop&w=1200&q=80'
    ],
    features: [
      'Compresseur volumétrique V8 rugissant',
      'Upgrade Moteur Niveau 4 + Turbo',
      'Transmission automatique renforcée Niveau 4',
      'Freins sport haute endurance Niveau 4',
      'Compatible technologie de brouilleur'
    ],
    rating: 4.95,
    reviewsCount: 168,
    tag: 'Muscle 4 Portes',
    depositAmount: 1000,
    includedKm: 'Kilométrage illimité',
    available: true,
    highlightText: 'L’incarnation pure de la puissance américaine moderne pour les rues de South Central.'
  },
  {
    id: 'car-coil-raiden',
    name: 'Coil Raiden Plaid',
    brand: 'Coil',
    model: 'Raiden Tri-Motor All-Wheel Drive',
    category: '100% Électriques',
    collection: 'Électrique Futur',
    pricePerDay: 150,
    originalPrice: 185,
    tuning: {
      engineLevel: 5,
      transmissionLevel: 5,
      brakesLevel: 4,
      suspensionLevel: 3,
      turbo: false
    },
    seats: 5,
    doors: 4,
    luggage: 5,
    fuelType: 'Électrique',
    image: 'https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&w=1200&q=80'
    ],
    features: [
      'Triple moteur électrique Coil Niveau 5',
      'Transmission directe intégrale Niveau 5',
      'Système de conduite assistée autonome',
      'Écran tactile 17" avec GPS San Andreas HD',
      'Absence totale de bruit moteur'
    ],
    rating: 4.89,
    reviewsCount: 94,
    tag: 'Accélération Foudroyante',
    depositAmount: 1100,
    includedKm: 'Kilométrage illimité',
    available: true,
    highlightText: 'Déposez n’importe quelle thermique au feu rouge sans émettre le moindre décibel.'
  },
  {
    id: 'car-enus-paragon-r',
    name: 'Enus Paragon R',
    brand: 'Enus',
    model: 'Paragon R Armored V12 Grand Tourer',
    category: 'Berlines Exécutives',
    collection: 'Prestige & Diamond',
    pricePerDay: 210,
    originalPrice: 250,
    tuning: {
      engineLevel: 4,
      transmissionLevel: 4,
      brakesLevel: 4,
      suspensionLevel: 3,
      turbo: true
    },
    seats: 4,
    doors: 2,
    luggage: 3,
    fuelType: 'Thermique',
    image: 'https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=1200&q=80'
    ],
    features: [
      'Moteur W12 britannique Niveau 4 + Turbo',
      'Finition bois précieux et cuir noble cousu main',
      'Freins haute performance Niveau 4',
      'Suspension grand luxe feutrée Niveau 3',
      'Blindage protecteur intégré Enus VIP'
    ],
    rating: 4.97,
    reviewsCount: 62,
    tag: 'Prestige Diamond Casino',
    depositAmount: 1800,
    includedKm: '350 km / jour inclus',
    available: true,
    highlightText: 'Pour arriver au Diamond Casino & Resort avec le respect que vous méritez.'
  },
  {
    id: 'car-gallivanter-baller-st',
    name: 'Gallivanter Baller ST',
    brand: 'Gallivanter',
    model: 'Baller ST Supercharged 5.0L V8 AWD',
    category: 'SUV & Baroudeurs',
    collection: 'Off-Road & SUV',
    pricePerDay: 170,
    originalPrice: 205,
    tuning: {
      engineLevel: 4,
      transmissionLevel: 4,
      brakesLevel: 4,
      suspensionLevel: 4,
      turbo: true
    },
    seats: 5,
    doors: 5,
    luggage: 4,
    fuelType: 'Thermique',
    image: 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=1200&q=80'
    ],
    features: [
      'V8 Compressé rugissant Niveau 4',
      'Transmission tout-terrain Terrain Response Niveau 4',
      'Freins sport Brembo Niveau 4',
      'Suspension pneumatique réglable Niveau 4',
      'Habitacle spacieux ultra-confortable'
    ],
    rating: 4.88,
    reviewsCount: 105,
    tag: 'Le SUV des Stars',
    depositAmount: 1100,
    includedKm: 'Kilométrage illimité',
    available: true,
    highlightText: 'Le SUV de référence stationné devant toutes les villas de Rockford Hills.'
  },
  {
    id: 'car-annis-elegy-retro',
    name: 'Annis Elegy Retro Custom',
    brand: 'Annis',
    model: 'Elegy Retro Custom Twin-Turbo AWD',
    category: 'Sport & Supercars',
    collection: 'Sport & Drift',
    pricePerDay: 165,
    originalPrice: 200,
    tuning: {
      engineLevel: 5,
      transmissionLevel: 5,
      brakesLevel: 4,
      suspensionLevel: 4,
      turbo: true
    },
    seats: 4,
    doors: 2,
    luggage: 2,
    fuelType: 'Thermique',
    image: 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=1200&q=80'
    ],
    features: [
      'Moteur 6 cylindres en ligne Bi-Turbo Niveau 5',
      'Transmission de course Niveau 5',
      'Transmission intégrale ATTESA AWD',
      'Suspension combinés filetés réglables Niveau 4',
      'Kit carrosserie large Benny’s Original Motor Works'
    ],
    rating: 4.96,
    reviewsCount: 184,
    tag: 'Légende JDM Benny’s',
    depositAmount: 1000,
    includedKm: 'Kilométrage illimité',
    available: true,
    highlightText: 'Le mythe japonais customisé chez Benny’s. Précision diabolique et pop-and-bang à l’échappement.'
  },
  {
    id: 'car-declasse-granger-3600lx',
    name: 'Declasse Granger 3600LX',
    brand: 'Declasse',
    model: 'Granger 3600LX Presidential 7 Places',
    category: 'Vans & Familiales',
    collection: 'Exécutive & VIP',
    pricePerDay: 195,
    originalPrice: 235,
    tuning: {
      engineLevel: 4,
      transmissionLevel: 3,
      brakesLevel: 4,
      suspensionLevel: 3,
      turbo: true
    },
    seats: 7,
    doors: 5,
    luggage: 7,
    fuelType: 'Thermique',
    image: 'https://images.unsplash.com/photo-1511919884226-fd3cad34687c?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1511919884226-fd3cad34687c?auto=format&fit=crop&w=1200&q=80'
    ],
    features: [
      'Configuration 7 places grand format',
      'Moteur V8 Heavy Duty Niveau 4 + Turbo',
      'Freins renforcés pour convoi blindé',
      'Suspension robuste tout-chemin Niveau 3',
      'Marchepieds extérieurs pour gardes du corps'
    ],
    rating: 4.92,
    reviewsCount: 78,
    tag: 'Escorte Officielle 7 Places',
    depositAmount: 1500,
    includedKm: 'Kilométrage illimité',
    available: true,
    highlightText: 'Le véhicule officiel des services de sécurité, agences fédérales et organisations criminelles.'
  },
  {
    id: 'car-vapid-dominator-gt',
    name: 'Vapid Dominator GT',
    brand: 'Vapid',
    model: 'Dominator GT V8 5.0L Coyote',
    category: 'Sport & Supercars',
    collection: 'Sport & Drift',
    pricePerDay: 145,
    originalPrice: 175,
    tuning: {
      engineLevel: 4,
      transmissionLevel: 4,
      brakesLevel: 3,
      suspensionLevel: 3,
      turbo: true
    },
    seats: 4,
    doors: 2,
    luggage: 3,
    fuelType: 'Thermique',
    image: 'https://images.unsplash.com/photo-1584345604476-8ec5e12e42dd?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1584345604476-8ec5e12e42dd?auto=format&fit=crop&w=1200&q=80'
    ],
    features: [
      'Moteur V8 atmosphérique chantant Niveau 4 + Turbo',
      'Transmission Sport Niveau 4',
      'Freins sport rainurés Niveau 3',
      'Suspension ferme street Niveau 3',
      'Mode burnout & launch control'
    ],
    rating: 4.87,
    reviewsCount: 112,
    tag: 'Pur Muscle Américain',
    depositAmount: 900,
    includedKm: '400 km / jour inclus',
    available: true,
    highlightText: 'Des burnouts fumants à chaque feu rouge sur Del Perro Freeway.'
  },
  {
    id: 'car-weeny-issi-rally',
    name: 'Weeny Issi Rally',
    brand: 'Weeny',
    model: 'Issi Rally Edition 4WD Turbo',
    category: 'Citadines & Compactes',
    collection: 'Sport & Drift',
    pricePerDay: 85,
    originalPrice: 110,
    tuning: {
      engineLevel: 3,
      transmissionLevel: 4,
      brakesLevel: 3,
      suspensionLevel: 3,
      turbo: true
    },
    seats: 4,
    doors: 3,
    luggage: 2,
    fuelType: 'Thermique',
    image: 'https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=1200&q=80'
    ],
    features: [
      'Moteur turbo compact nerveux Niveau 3',
      'Transmission Sport Niveau 4',
      'Transmission intégrale 4WD',
      'Suspension rehaussée spéciale rallye',
      'Agilité maximale pour se faufiler dans les ruelles'
    ],
    rating: 4.85,
    reviewsCount: 129,
    tag: 'Citadine de Rallye',
    depositAmount: 500,
    includedKm: 'Kilométrage illimité',
    available: true,
    highlightText: 'Petite mais ultra-nerveuse, capable de semer n’importe qui dans les ruelles étroites de Vespucci.'
  }
];
