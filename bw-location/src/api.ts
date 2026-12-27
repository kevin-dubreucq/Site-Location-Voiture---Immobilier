// Petit client HTTP pour l'API B & W (server/index.mjs).
// Toutes les écritures passent par ici : le serveur reste la source de vérité.
import type { Accounting, AdminProperty, AdminReview, Booking, BusyPeriod, BookingRequest, Car, ExternalListing, JournalRow, ListingInput, PaymentMethod, Property, PropertyInput, PublicReviews, ReviewInput, VehicleBlock } from './types';

export class ApiError extends Error {
  status: number;
  canForce: boolean; // l'admin peut confirmer malgré l'avertissement
  constructor(message: string, status: number, canForce = false) {
    super(message);
    this.status = status;
    this.canForce = canForce;
  }
}

// Jeton anti-CSRF posé par le serveur à la connexion admin (cookie lisible, lié à la session)
function readCsrfToken(): string {
  const match = document.cookie.match(/(?:^|;\s*)(?:__Host-)?bw_csrf=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : '';
}

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (method !== 'GET') headers['X-CSRF-Token'] = readCsrfToken();
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      credentials: 'same-origin',
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Impossible de contacter le serveur B & W.', 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(data.error || `Erreur serveur (${res.status}).`, res.status, data.canForce === true);
  }
  return data as T;
}

// --- Public ---
export const createBookings = (payload: BookingRequest) =>
  request<{ bookings: Booking[] }>('POST', '/api/public/bookings', payload).then((d) => d.bookings);

export const getAvailability = () =>
  request<{ busy: Record<string, BusyPeriod[]> }>('GET', '/api/public/availability').then((d) => d.busy);

// Client connecté avec Discord
export interface ClientAccount {
  id: string;
  username: string;
  name: string;
  avatar: string | null;
}

export interface ClientSession {
  discordEnabled: boolean;
  user: ClientAccount | null;
  bookings: Booking[];
}
export const getClientSession = () => request<ClientSession>('GET', '/api/public/me');
export const clientLogout = () => request<{ success: boolean }>('POST', '/api/public/logout', {});

// Rattache au compte connecté un dossier fait par email, avant Discord
export const claimBooking = (id: string, email: string) =>
  request<{ booking: Booking }>('POST', '/api/public/bookings/claim', { id, email }).then((d) => d.booking);

export const cancelBookingAsClient = (id: string) =>
  request<{ booking: Booking }>('POST', `/api/public/bookings/${encodeURIComponent(id)}/cancel`, {}).then(
    (d) => d.booking
  );

export const submitReview = (id: string, review: ReviewInput) =>
  request<{ booking: Booking } & PublicReviews>('POST', `/api/public/bookings/${encodeURIComponent(id)}/review`, review);

export const submitListing = (input: ListingInput) =>
  request<{ id: string }>('POST', '/api/public/listings', input).then((d) => d.id);

// --- Admin ---
export const adminEraseClient = (bookingId: string) =>
  request<{ erased: number }>('POST', `/api/admin/bookings/${encodeURIComponent(bookingId)}/erase-client`, {});

export interface AdminListings {
  listings: ExternalListing[];
  sheet: { enabled: boolean; lastSuccessAt: string | null; lastError: string | null };
}
export interface ListingsChanged {
  listings: ExternalListing[];
  externalCars: Car[];
}

export const adminListListings = () => request<AdminListings>('GET', '/api/admin/listings');

export const adminPatchListing = (id: string, patch: { status?: ExternalListing['status']; available?: boolean }) =>
  request<ListingsChanged>('PATCH', `/api/admin/listings/${encodeURIComponent(id)}`, patch);

export const adminUpdateListing = (id: string, input: ListingInput) =>
  request<ListingsChanged>('PUT', `/api/admin/listings/${encodeURIComponent(id)}`, input);

export const adminRefusePendingListings = () => request<ListingsChanged>('POST', '/api/admin/listings/refuse-pending');

export const adminDeleteListing = (id: string) =>
  request<ListingsChanged>('DELETE', `/api/admin/listings/${encodeURIComponent(id)}`);

// Immobilier
export interface PropertiesChanged {
  properties: AdminProperty[];
  published: Property[];
}

export const adminListProperties = () =>
  request<{ properties: AdminProperty[] }>('GET', '/api/admin/properties').then((d) => d.properties);

export const adminCreateProperty = (input: PropertyInput) => request<PropertiesChanged>('POST', '/api/admin/properties', input);

export const adminUpdateProperty = (id: string, input: PropertyInput) =>
  request<PropertiesChanged>('PUT', `/api/admin/properties/${encodeURIComponent(id)}`, input);

export const adminDeleteProperty = (id: string) =>
  request<PropertiesChanged>('DELETE', `/api/admin/properties/${encodeURIComponent(id)}`);

export const adminAccounting = () => request<Accounting>('GET', '/api/admin/accounting');

// Chaque écriture renvoie toute la comptabilité recalculée
const accountingWrite = (method: string, path: string, body?: unknown) =>
  request<Accounting>(method, `/api/admin/accounting/${path}`, body);

export const adminPayInstallments = (items: { bookingId: string; number: number }[], date: string, method: PaymentMethod) =>
  accountingWrite('POST', 'payments', { items, date, method });
export const adminAddEntry = (entry: { kind: string; amount: number; label: string; sector?: JournalRow['sector']; bookingId?: string; date: string }) =>
  accountingWrite('POST', 'entries', entry);
export const adminSetDiscount = (bookingId: string, data: { unit: string; value: number; reason: string }) =>
  accountingWrite('PUT', `discounts/${encodeURIComponent(bookingId)}`, data);
export const adminReceiveDeposit = (bookingId: string, date: string) =>
  accountingWrite('POST', 'deposits', { bookingId, date });
export const adminReturnDeposit = (id: string, data: { retained: number; reason: string; date: string }) =>
  accountingWrite('PATCH', `deposits/${id}`, data);
export const adminAddPayout = (key: string, paymentIds: string[], date: string) =>
  accountingWrite('POST', 'payouts', { key, paymentIds, date });
export const adminSetWeekClosed = (start: string, closed: boolean) =>
  accountingWrite('PUT', `weeks/${start}`, { closed });
export const adminUndoAccounting = (kind: 'payments' | 'entries' | 'deposits' | 'payouts', id: string) =>
  accountingWrite('DELETE', `${kind}/${id}`);

export const adminListReviews = () =>
  request<{ reviews: AdminReview[] }>('GET', '/api/admin/reviews').then((d) => d.reviews);

export const adminSetReviewHidden = (id: string, hidden: boolean) =>
  request<{ adminReviews: AdminReview[] } & PublicReviews>('PATCH', `/api/admin/reviews/${encodeURIComponent(id)}`, { hidden });

export const adminDeleteReview = (id: string) =>
  request<{ adminReviews: AdminReview[] } & PublicReviews>('DELETE', `/api/admin/reviews/${encodeURIComponent(id)}`);

export interface AlertStatus {
  enabled: boolean;
  lastSuccessAt: string | null;
  lastError: string | null;
}

export const adminAlertStatus = () => request<AlertStatus>('GET', '/api/admin/alerts');
export const adminTestAlert = () => request<AlertStatus>('POST', '/api/admin/alerts/test');

export const adminLogout = () => request<{ authenticated: false }>('POST', '/api/admin/logout');

export const adminUpdateBookingStatus = (id: string, status: Booking['status'], force = false) =>
  request<{ booking: Booking }>('PATCH', `/api/admin/bookings/${encodeURIComponent(id)}`, { status, force }).then(
    (d) => d.booking
  );

export const adminListBlocks = () => request<{ blocks: VehicleBlock[] }>('GET', '/api/admin/blocks').then((d) => d.blocks);

export const adminAddBlock = (input: { carId: string; firstDay: string; lastDay: string; reason: string; force?: boolean }) =>
  request<{ blocks: VehicleBlock[] }>('POST', '/api/admin/blocks', input).then((d) => d.blocks);

export const adminRemoveBlock = (id: string) =>
  request<{ blocks: VehicleBlock[] }>('DELETE', `/api/admin/blocks/${encodeURIComponent(id)}`).then((d) => d.blocks);

export const adminExtendBooking = (id: string, returnDate: string, returnTime: string) =>
  request<{ booking: Booking }>('PUT', `/api/admin/bookings/${encodeURIComponent(id)}/return`, { returnDate, returnTime }).then((d) => d.booking);

export const adminMoveBooking = (id: string, pickupDate: string, pickupTime: string) =>
  request<{ booking: Booking }>('PUT', `/api/admin/bookings/${encodeURIComponent(id)}/departure`, { pickupDate, pickupTime }).then((d) => d.booking);

export const adminDeleteBooking = (id: string) =>
  request<{ success: true }>('DELETE', `/api/admin/bookings/${encodeURIComponent(id)}`);

export const adminCreateCar = (car: Car) =>
  request<{ cars: Car[]; collections: string[] }>('POST', '/api/admin/cars', car);

export const adminUpdateCar = (car: Car) =>
  request<{ cars: Car[]; collections: string[] }>('PUT', `/api/admin/cars/${encodeURIComponent(car.id)}`, car);

// null : remet la photo d'origine
export const adminSetCarPhoto = (carId: string, url: string | null) =>
  request<{ cars: Car[] }>('PUT', `/api/admin/car-photos/${encodeURIComponent(carId)}`, { url }).then((d) => d.cars);

export const adminDeleteCar = (id: string) =>
  request<{ cars: Car[] }>('DELETE', `/api/admin/cars/${encodeURIComponent(id)}`);

export const adminResetFleet = () => request<{ cars: Car[] }>('POST', '/api/admin/cars/reset');

export interface SheetSyncStatus {
  enabled: boolean;
  intervalMinutes: number;
  lastAttemptAt: string | null;
  lastSuccessAt: string | null;
  lastError: string | null;
  vehicles: number;
  skipped: { line: number; name: string; reason: string }[];
}

export const adminSheetSyncStatus = () => request<SheetSyncStatus>('GET', '/api/admin/sheet-sync');

export const adminSheetSyncNow = () =>
  request<{ status: SheetSyncStatus; cars: Car[]; categories: string[]; collections: string[] }>(
    'POST',
    '/api/admin/sheet-sync'
  );

export const adminSaveCategories = (categories: string[], cars?: Car[]) =>
  request<{ categories: string[]; cars: Car[] }>('PUT', '/api/admin/categories', { categories, cars });

export const adminSaveCollections = (collections: string[], cars?: Car[]) =>
  request<{ collections: string[]; cars: Car[] }>('PUT', '/api/admin/collections', { collections, cars });

// --- Comptes admin ---
export interface AdminAccount {
  id: string;
  email: string;
  owner: boolean;
  createdAt: string | null;
  lastLoginAt: string | null;
  twoFactor: boolean;
}
export interface TwoFactorStatus {
  enabled: boolean;
  recoveryLeft: number;
}
/** `accounts` est vide si le compte connecté n'est pas le compte principal. */
export interface AdminAccounts {
  email: string;
  owner: boolean;
  twoFactor: TwoFactorStatus; // du compte connecté
  accounts: AdminAccount[];
}

export const adminAccounts = () => request<AdminAccounts>('GET', '/api/admin/accounts');

export const adminCreateAccount = (data: { email: string; password: string; currentPassword: string }) =>
  request<AdminAccounts>('POST', '/api/admin/accounts', data);

export const adminDeleteAccount = (id: string) =>
  request<AdminAccounts>('DELETE', `/api/admin/accounts/${encodeURIComponent(id)}`);

export const adminChangePassword = (currentPassword: string, newPassword: string) =>
  request<{ success: true }>('POST', '/api/admin/change-password', { currentPassword, newPassword });

// Double authentification du compte connecté
export const adminTwoFactorSetup = (currentPassword: string) =>
  request<{ secret: string; uri: string }>('POST', '/api/admin/two-factor/setup', { currentPassword });

export const adminTwoFactorEnable = (code: string) =>
  request<{ twoFactor: TwoFactorStatus; codes: string[] }>('POST', '/api/admin/two-factor/enable', { code });

export const adminTwoFactorDisable = (currentPassword: string, code: string) =>
  request<{ twoFactor: TwoFactorStatus }>('POST', '/api/admin/two-factor/disable', { currentPassword, code });

export const adminRenewRecoveryCodes = (currentPassword: string, code: string) =>
  request<{ twoFactor: TwoFactorStatus; codes: string[] }>('POST', '/api/admin/two-factor/recovery-codes', { currentPassword, code });

// Compte principal : retire la double authentification d'un employé qui a perdu son téléphone
export const adminResetTwoFactor = (id: string, currentPassword: string) =>
  request<AdminAccounts>('POST', `/api/admin/accounts/${encodeURIComponent(id)}/reset-two-factor`, { currentPassword });
