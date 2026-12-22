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
  turbo?: boolean;           // Turbo Los Santos Customs
}

export type RateType = 'jour' | 'semaine' | 'mois';

export const RATE_LABELS: Record<RateType, { unit: string; units: string; days: number }> = {
  jour: { unit: 'jour', units: 'jours', days: 1 },
  semaine: { unit: 'semaine', units: 'semaines', days: 7 },
  mois: { unit: 'mois', units: 'mois', days: 30 },
};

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
  seats: number;
  doors: number;
  luggage: number;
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
}

// Clés : voir data/rentalOptions.ts (les anciennes réservations peuvent avoir d'autres clés)
export type BookingOptions = Record<string, boolean>;

export interface DriverInfo {
  civility: 'M.' | 'Mme';
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  birthDate: string;
  licenseNumber: string;
  licenseYear: string;
  flightOrTrainNumber?: string;
  specialRequests?: string;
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
  days: number;
  rateType?: RateType;
  periods?: number;
  options: BookingOptions;
  driver: DriverInfo;
  paymentMethodAtCounter: 'cash_los_santos' | 'maze_bank' | 'facture_entreprise';
  totalEstimatedPrice: number;
  amountPaidOnline: 0; // Toujours 0$ en ligne
  createdAt: string;
  status: 'en_attente' | 'confirmée' | 'clés_remises' | 'terminée' | 'annulée';
  review?: BookingReview | null; // avis laissé par le client après la location
}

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
  carId: string;
  pickupAgency: string;
  returnAgency: string;
  pickupDate: string;
  pickupTime: string;
  returnDate: string;
  returnTime: string;
  rateType: RateType;
  options: BookingOptions;
  driver: DriverInfo;
  paymentMethodAtCounter: Booking['paymentMethodAtCounter'];
}

export const BOOKING_STATUS_LABELS: Record<Booking['status'], string> = {
  en_attente: 'En attente de validation',
  'confirmée': 'Confirmée',
  'clés_remises': 'Clés remises',
  'terminée': 'Terminée',
  'annulée': 'Annulée sans frais',
};
