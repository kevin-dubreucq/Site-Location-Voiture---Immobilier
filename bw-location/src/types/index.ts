export type CarCategory = string;

export const DEFAULT_CATEGORIES = [
  'Sport & Supercars',
  'Berlines Exécutives',
  '100% Électriques',
  'SUV & Baroudeurs',
  'Citadines & Compactes',
  'Vans & Familiales',
] as const;

export const DEFAULT_COLLECTIONS = [
  'Prestige & Diamond',
  'Sport & Drift',
  'Exécutive & VIP',
  'Off-Road & SUV',
  'Électrique Futur',
] as const;

export type FuelType = 'Thermique' | 'Électrique';
export type TransmissionType = 'Thermique' | 'Électrique';

export interface TuningSpecs {
  engineLevel: number;       // Niveau Moteur 1 à 5
  transmissionLevel: number; // Niveau Transmission 1 à 5
  brakesLevel: number;       // Niveau Freins 1 à 5
  suspensionLevel: number;   // Niveau Suspension 1 à 5
  turbo?: boolean;           // Turbo installé
}

export type PaymentMethod = 'cash_los_santos' | 'maze_bank' | 'facture_entreprise';

export type RateType = 'jour' | 'semaine' | 'mois';

export const RATE_LABELS: Record<RateType, { unit: string; units: string; days: number }> = {
  jour: { unit: 'jour', units: 'jours', days: 1 },
  semaine: { unit: 'semaine', units: 'semaines', days: 7 },
  mois: { unit: 'mois', units: 'mois', days: 30 },
};

/** Durée facturée, convertie en mois de 30 jours, semaines et jours. */
export type BilledPeriods = Record<RateType, number>;

export interface Car {
  id: string;
  name: string;
  brand: string;
  model: string;
  category: CarCategory;
  collection?: string;
  pricePerDay: number;
  pricePerWeek?: number;
  pricePerMonth?: number;
  originalPrice?: number;
  transmission?: string;
  tuning: TuningSpecs; // Performance GTA Tuning (1 à 5)
  seats: number | null; // null : pas renseigné dans la feuille, donc pas affiché
  doors: number | null;
  luggage: number | null;
  fuelType: FuelType;
  autonomyOrConsumption?: string;
  power?: string;
  image: string;
  gallery: string[];
  features: string[];
  rating: number; // moyenne des avis clients, 0 si aucun avis (calculée dans App.tsx)
  reviewsCount: number;
  tag?: string;
  depositAmount: number; // Caution en jeu (sans débit sur le site)
  includedKm: string;
  available: boolean;
  highlightText: string;
  customPhoto?: boolean; // photo choisie dans l'admin, à la place de celle du Google Sheet
  external?: boolean; // véhicule d'un particulier, loué par B & W
}

// Clés : voir data/rentalOptions.ts (les anciennes réservations peuvent avoir d'autres clés)
export type BookingOptions = Record<string, boolean>;

// Compte Discord vérifié : l'identifiant ne change jamais, le pseudo peut changer
export interface DiscordIdentity {
  id: string;
  username: string;
  name?: string; // nom affiché, absent des premiers dossiers
}

export interface DriverInfo {
  civility: 'M.' | 'Mme';
  firstName: string;
  lastName: string;
  email: string; // vide pour un client connecté avec Discord
  phone: string;
  licenseNumber: string;
  flightOrTrainNumber?: string;
  specialRequests?: string;
}

// Paiement et caution d'un dossier, d'après la comptabilité. Dates : AAAA-MM-JJ
export interface BookingSettlement {
  paid: number;
  paidOn: string | null;
  remaining: number; // remise déduite
  refunded: number;
  deposit: { amount: number; receivedOn: string; returnedOn: string | null; retained: number } | null;
}

export interface Booking {
  id: string;
  car: Car;
  pickupAgency: string;
  returnAgency: string;
  pickupDate: string;
  pickupTime: string;
  returnDate: string;
  returnTime: string;
  originalReturn?: string; // retour prévu au départ (AAAA-MM-JJTHH:MM), si la location a été prolongée
  erasedAt?: string; // données du client effacées (demande, ou durée de conservation dépassée)
  days: number;
  billed?: BilledPeriods; // découpage facturé, fixé par le serveur
  rateType?: RateType; // dossiers d'avant la conversion automatique : formule choisie
  periods?: number;
  options: BookingOptions;
  driver: DriverInfo;
  paidWith?: PaymentMethod; // choisi par l'employé en cliquant sur « Payé »
  settlement?: BookingSettlement; // calculé par le serveur, absent juste après la demande
  totalEstimatedPrice: number; // prix avant remise
  discount?: number; // remise en $, accordée depuis la comptabilité
  amountPaidOnline: 0; // Toujours 0$ en ligne
  createdAt: string;
  status: 'en_attente' | 'confirmée' | 'clés_remises' | 'terminée' | 'annulée';
  discord?: DiscordIdentity; // compte Discord vérifié du client, s'il était connecté
  contract?: { id: string; version: number; acceptedAt: string }; // commun aux véhicules d'une même demande, absent des anciens dossiers
  review?: BookingReview | null; // avis laissé par le client après la location
  // Véhicule de particulier : partage calculé par le serveur, propriétaire visible par l'admin seulement
  split?: { base: number; taxes: number; owner: number; bw: number };
  overlaps?: BookingOverlap[]; // dossiers du même véhicule aux mêmes dates (admin seulement)
  externalOwner?: (ListingOwner & { listingId: string; plate: string }) | null;
}

// Dates déjà prises d'un véhicule, en heure de Paris : AAAA-MM-JJTHH:MM
export interface BusyPeriod {
  from: string;
  to: string;
}

// Véhicule bloqué quelques jours par l'admin (réparation, prêt…)
export interface VehicleBlock extends BusyPeriod {
  id: string;
  carId: string;
  carName: string;
  reason: string;
}

export interface BookingOverlap extends BusyPeriod {
  id: string;
  status: Booking['status'];
  client: string;
}

// Comptabilité admin, calculée par server/accounting.mjs. Semaines du lundi au dimanche.
export type AdjustmentKind = 'remise' | 'remboursement' | 'amende' | 'degats' | 'ajustement_plus' | 'ajustement_moins';
export type ExpenseKind = 'prime' | 'salaire' | 'reparation' | 'achat' | 'autre';

export interface AccountingTotals {
  ca: number; // argent reçu : paiements + ajustements
  caVehicles: number;
  caProperty: number;
  payments: number;
  adjustments: number;
  expenses: number;
  taxes: number;
  owner: number;
  commissions: number;
  bonuses: number; // primes, déjà comptées dans expenses
  profit: number; // CA − taxes − part des propriétaires − commissions − dépenses
}

export interface AccountingWeek extends AccountingTotals {
  start: string; // lundi, AAAA-MM-JJ
  employees: EmployeeRevenue[];
  remaining: number; // échéances de la semaine pas encore payées
  closed: { by: string; at: string } | null;
}

export interface VehicleRevenue {
  carId: string;
  carName: string;
  amount: number;
  payments: number;
}

// Locations encaissées par un employé
export interface EmployeeRevenue {
  name: string;
  amount: number;
  payments: number;
  commission: number;
}

export interface JournalRow {
  id: string;
  type: 'paiement' | 'caution_retenue' | 'loyer' | 'vente' | AdjustmentKind | ExpenseKind;
  sector: 'vehicules' | 'immobilier';
  expense?: boolean;
  date: string;
  week: string;
  amount: number; // négatif pour une dépense, une remise ou un remboursement
  taxes: number;
  owner: number;
  bw: number;
  commission?: number; // paiements de location seulement
  bookingId: string;
  client: string;
  carId: string;
  carName: string;
  by: string;
  label: string;
}

export interface UnpaidInstallment {
  bookingId: string;
  number: number; // plus de 1 = solde d'un dossier déjà payé en partie
  dueDate: string;
  week: string;
  amount: number; // remise déjà déduite
  discount: number;
  bw: number;
  client: string;
  clientKey: string;
  phone: string;
  carName: string;
  external: boolean;
  state: 'late' | 'due' | 'keys'; // en retard, à encaisser, clés non remises
}

export interface ExpectedDeposit {
  bookingId: string;
  client: string;
  phone: string;
  carName: string;
  amount: number;
}

export interface Deposit extends ExpectedDeposit {
  id: string;
  receivedOn: string;
  receivedBy: string;
  returnedOn: string | null;
  returnedBy: string;
  retained: number;
  reason: string;
}

export interface OutstandingShare {
  key: string;
  kind: 'owner' | 'taxes' | 'commission';
  name: string;
  phone: string;
  amount: number;
  paymentIds: string[];
}

export interface Payout {
  id: string;
  kind: 'owner' | 'taxes' | 'commission';
  name: string;
  amount: number;
  date: string;
  by: string;
}

// Remise en cours sur un dossier
export interface Discount {
  bookingId: string;
  client: string;
  carName: string;
  amount: number;
  used: number; // part déjà déduite de paiements reçus
  reason: string;
  by: string;
}

export interface Accounting {
  today: string;
  currentWeek: string;
  weeks: AccountingWeek[];
  months: (AccountingTotals & { month: string; vehicles: VehicleRevenue[]; employees: EmployeeRevenue[] })[];
  vehicles: VehicleRevenue[];
  employees: EmployeeRevenue[];
  journal: JournalRow[];
  unpaid: UnpaidInstallment[];
  expectedDeposits: ExpectedDeposit[];
  deposits: Deposit[];
  outstanding: OutstandingShare[];
  payouts: Payout[];
  discounts: Discount[];
  reports: { enabled: boolean; error: string | null; pending: string[] }; // PDF des semaines dans Google Drive
}

export interface ListingOwner {
  firstName: string;
  lastName: string;
  phone: string;
  email: string; // vide si le propriétaire a proposé le véhicule avec Discord
  discord?: DiscordIdentity;
}

// Formulaire « Louer mon véhicule » (proposition publique et modification admin)
export interface ListingInput {
  owner: ListingOwner;
  vehicle: {
    name: string;
    brand: string;
    category: string;
    collection: string;
    plate: string;
    fuelType: FuelType;
    seats: number;
    doors: number;
    luggage: number;
    tuning: TuningSpecs;
    pricingMode: 'manual' | 'day' | 'new';
    newPrice: number | null; // prix neuf, seulement pour le mode « new »
    pricePerDay: number | null;
    pricePerWeek: number | null;
    pricePerMonth: number | null;
    image: string;
    description: string;
  };
  acceptShare: boolean;
}

export interface ExternalListing {
  id: string;
  status: 'en_attente' | 'validée' | 'refusée' | 'retirée';
  owner: ListingOwner;
  plate: string;
  pricing?: { mode: 'manual' | 'day' | 'new'; newPrice?: number }; // absent des premières demandes
  car: Car;
  createdAt: string;
  validatedAt: string | null;
}

// Bien immobilier tel que saisi dans l'admin
export interface PropertyInput {
  title: string;
  type: string;
  deal: 'location' | 'vente';
  status: 'brouillon' | 'disponible' | 'réservé' | 'conclu';
  district: string;
  price: number; // loyer par semaine, ou prix de vente
  deposit: number; // location seulement, 0 = pas de caution affichée
  rooms: number; // 0 = non précisé
  parking: number;
  furnished: boolean;
  photos: string[];
  description: string;
  privateNote: string; // admin seulement
}

export interface AdminProperty extends PropertyInput {
  id: string;
  createdAt: string;
  updatedAt: string;
}

// Bien visible sur le site (disponible ou réservé)
export type Property = Omit<AdminProperty, 'privateNote' | 'updatedAt'>;

export interface ReviewInput {
  serviceRating: number; // Prestation B & W, 1 à 5
  vehicleRating: number; // Véhicule loué, 1 à 5
  comment: string;
}

export interface BookingReview extends ReviewInput {
  createdAt: string;
}

export interface Review extends BookingReview {
  id: string;
  carId: string;
  carName: string;
  author: string;
}

export interface AdminReview extends Review {
  bookingId: string;
  hidden: boolean;
}

export interface RatingSummary {
  rating: number;
  count: number;
}

// Avis visibles + moyennes calculées par le serveur
export interface PublicReviews {
  reviews: Review[];
  carRatings: Record<string, RatingSummary>;
  serviceRating: RatingSummary | null;
}

export interface FilterState {
  category: CarCategory;
  fuel: string;
  transmission: string;
  minSeats: number;
  maxPrice: number;
  searchQuery: string;
  sortBy: 'price_asc' | 'price_desc' | 'rating' | 'popular';
}

// Données envoyées par le formulaire client. Le serveur génère l'ID,
// recalcule la durée et le prix, et fixe le statut.
export interface BookingRequest {
  carIds: string[]; // un dossier créé par véhicule
  pickupAgency: string;
  returnAgency: string;
  pickupDate: string;
  pickupTime: string;
  returnDate: string;
  returnTime: string;
  options: BookingOptions; // appliquées à chaque véhicule
  driver: DriverInfo;
  acceptLiability: boolean;
  acceptDisclosure: boolean;
}

export const BOOKING_STATUS_LABELS: Record<Booking['status'], string> = {
  en_attente: 'En attente de validation',
  'confirmée': 'Confirmée',
  'clés_remises': 'Clés remises',
  'terminée': 'Terminée',
  'annulée': 'Annulée sans frais',
};
