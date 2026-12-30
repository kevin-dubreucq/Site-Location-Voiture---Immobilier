import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Car, CarCategory, Booking, BookingRequest, BusyPeriod, ListingInput, Property, PublicReviews, ReviewInput } from './types';
import * as api from './api';
import { contractBookings } from './data/contract';
import { findConflict, formatWall } from './utils/availability';
import { LOGIN_MESSAGES, readDiscordReturn, startDiscordLogin, type TripDates } from './utils/discordLogin';

// Réservations faites par email avant la connexion Discord, gardées sur cet appareil ({ id, email }).
// À la connexion, elles sont rattachées au compte puis retirées d'ici.
const OLD_BOOKINGS_KEY = 'bw_my_bookings_v2';
type OldBookingRef = { id: string; email: string };

const readOldBookings = (): OldBookingRef[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem(OLD_BOOKINGS_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.filter((r) => r && r.id && r.email) : [];
  } catch {
    return [];
  }
};

const upsertBooking = (list: Booking[], booking: Booking) =>
  list.some((b) => b.id === booking.id)
    ? list.map((b) => (b.id === booking.id ? booking : b))
    : [booking, ...list];

// Components
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { WhyNoPayment } from './components/WhyNoPayment';
import { BrandMarquee } from './components/BrandMarquee';
import { SearchResults } from './components/SearchResults';
import { FeaturedSelection } from './components/FeaturedSelection';
import { TripSearch } from './components/SearchForm';
import { CollectionsMenu } from './components/CollectionsMenu';
import { CatalogStatus } from './components/CatalogStatus';
import { FleetCatalog } from './components/FleetCatalog';
import { HowItWorks } from './components/HowItWorks';
import { CustomerReviews } from './components/CustomerReviews';
import { ListVehicleBanner } from './components/ListVehicleBanner';
import { ListVehiclePage } from './components/ListVehiclePage';
import { PropertyBanner } from './components/PropertyBanner';
import { PropertiesPage } from './components/PropertiesPage';
import { CookiesPage } from './components/CookiesPage';
import { PrivacyPage } from './components/PrivacyPage';
import { TextPage } from './components/TextPage';
import { BOOKING_TERMS, LEGAL_SECTIONS } from './data/legal';
import { FaqSection } from './components/FaqSection';
import { Footer } from './components/Footer';
import { VehicleDetailModal } from './components/VehicleDetailModal';
import { BookingModal } from './components/BookingModal';
import { BookingConfirmationModal } from './components/BookingConfirmationModal';
import { ManageBookingModal } from './components/ManageBookingModal';
import { CompareModal } from './components/CompareModal';
import { ToastNotification } from './components/ToastNotification';

// Admin Components
import { AdminLoginModal } from './components/AdminLoginModal';
import { AdminDashboard } from './components/AdminDashboard';
import { AddCarModal } from './components/AddCarModal';

const VIEWS = ['accueil', 'resultats', 'catalogue', 'immobilier', 'proposer', 'cookies', 'confidentialite', 'mentions-legales', 'conditions'] as const;
type View = (typeof VIEWS)[number];

export const App: React.FC = () => {
  // Public catalog state loaded from secure backend API
  const [catalogCars, setCars] = useState<Car[]>([]);
  const [catalogStatus, setCatalogStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  // Avis clients : la note affichée d'un véhicule vient toujours des avis, jamais de sa fiche
  const [publicReviews, setPublicReviews] = useState<PublicReviews>({ reviews: [], carRatings: {}, serviceRating: null });
  // Véhicules de particuliers validés : à part de la flotte B & W, que la feuille Google remplace en entier
  const [externalCars, setExternalCars] = useState<Car[]>([]);
  // Biens immobiliers visibles ; null tant que le serveur n'a pas répondu
  const [properties, setProperties] = useState<Property[] | null>(null);
  const cars = useMemo(
    () =>
      [...catalogCars, ...externalCars].map((car) => {
        const summary = publicReviews.carRatings[car.id];
        return { ...car, rating: summary?.rating ?? 0, reviewsCount: summary?.count ?? 0 };
      }),
    [catalogCars, externalCars, publicReviews]
  );
  // La flotte B & W seule, pour la gestion du parc et des catégories
  const fleetCars = useMemo(() => cars.filter((car) => !car.external), [cars]);
  const applyReviews = ({ reviews, carRatings, serviceRating }: PublicReviews) =>
    setPublicReviews({ reviews, carRatings, serviceRating });
  const [categories, setCategories] = useState<string[]>([]);
  const [collections, setCollections] = useState<string[]>([]);
  // Catégories des filtres publics : une catégorie portée seulement par un véhicule de particulier reste visible
  const publicCategories = useMemo(() => [...new Set([...categories, ...externalCars.map((c) => c.category)])], [categories, externalCars]);
  // true quand le catalogue vient de la feuille Google Sheets (l'admin ne modifie plus les véhicules)
  const [managedBySheet, setManagedBySheet] = useState(false);

  // Bookings state: all bookings for authenticated admin, or only user's own created bookings
  const [bookings, setBookings] = useState<Booking[]>([]);

  // Dates déjà prises par véhicule (relues à chaque ouverture d'une réservation)
  const [busyByCar, setBusyByCar] = useState<Record<string, BusyPeriod[]>>({});
  const loadAvailability = () => {
    api.getAvailability().then(setBusyByCar).catch((e) => console.error('Failed to load availability', e));
  };

  // Admin authentication state (verified via HttpOnly cookie on server)
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState<boolean>(false);
  const [isAdminLoginModalOpen, setIsAdminLoginModalOpen] = useState(false);
  const [isAdminDashboardOpen, setIsAdminDashboardOpen] = useState(false);
  // QR code d'un reçu (#dossier=BW-…) : ouvre ce dossier dans l'admin, après connexion si besoin
  const [scannedBookingId, setScannedBookingId] = useState(() => window.location.hash.match(/^#dossier=(BW-\d{4}-[A-Z0-9]{5,8})$/)?.[1]);
  const [isAddCarModalOpen, setIsAddCarModalOpen] = useState(false);
  const [carToEdit, setCarToEdit] = useState<Car | null>(null);

  // Load initial public catalog + check admin HttpOnly session
  const loadAdminBookings = async () => {
    try {
      const res = await fetch('/api/admin/bookings', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.bookings)) {
          setBookings(data.bookings);
        }
      }
    } catch (e) {
      console.error('Failed to load admin bookings', e);
    }
  };

  // Client connecté avec Discord (null tant que le serveur n'a pas répondu)
  const [discord, setDiscord] = useState<api.ClientSession | null>(null);
  const [discordReturn] = useState(readDiscordReturn);

  const loadDiscord = async (): Promise<api.ClientSession | null> => {
    try {
      const session = await api.getClientSession();
      setDiscord(session);
      return session;
    } catch (e) {
      console.error('Failed to load client session', e);
      setDiscord((prev) => prev ?? { discordEnabled: false, user: null, bookings: [] });
      return null;
    }
  };

  // Envoi refusé : la session Discord a peut-être expiré. On la relit, et la connexion est redemandée s'il le faut.
  const withFreshSession = async <T,>(sending: Promise<T>): Promise<T> => {
    try {
      return await sending;
    } catch (e) {
      await loadDiscord();
      throw e;
    }
  };

  // Dossiers du compte Discord, avec ceux faits par email sur cet appareil avant la connexion
  const loadMyBookings = async () => {
    const session = await loadDiscord();
    if (!session?.user) {
      setBookings([]);
      return;
    }
    const kept: OldBookingRef[] = []; // à réessayer plus tard (réseau, limite de requêtes)
    const claimed = await Promise.all(
      readOldBookings().map((ref) =>
        api.claimBooking(ref.id, ref.email).catch((e) => {
          if (!(e instanceof api.ApiError && e.status === 404)) kept.push(ref);
          return null;
        })
      )
    );
    if (kept.length) localStorage.setItem(OLD_BOOKINGS_KEY, JSON.stringify(kept));
    else localStorage.removeItem(OLD_BOOKINGS_KEY);
    setBookings(claimed.filter((b) => b !== null).reduce(upsertBooking, session.bookings));
  };

  // Véhicules, catégories, collections, biens et avis. Sans réponse, on le dit : jamais de véhicules d'exemple.
  const loadCatalog = async () => {
    setCatalogStatus('loading');
    try {
      const res = await fetch('/api/public/catalog');
      const data = res.ok ? await res.json() : null;
      if (!Array.isArray(data?.cars)) throw new Error(`HTTP ${res.status}`);
      setCars(data.cars);
      if (Array.isArray(data.externalCars)) setExternalCars(data.externalCars);
      if (Array.isArray(data.properties)) setProperties(data.properties);
      if (Array.isArray(data.categories)) setCategories(data.categories);
      if (Array.isArray(data.collections)) setCollections(data.collections);
      setManagedBySheet(data.managedBySheet === true);
      if (Array.isArray(data.reviews)) applyReviews(data);
      setCatalogStatus('ready');
    } catch (e) {
      console.error('Failed to load catalog', e);
      setCatalogStatus('failed');
    }
  };

  useEffect(() => {
    if (scannedBookingId) window.history.replaceState(null, '', window.location.pathname + window.location.search);
    loadAvailability();

    // 1. Load public catalog (cars, categories, collections)
    loadCatalog();

    // 2. Verify HttpOnly admin session cookie
    fetch('/api/admin/me', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.authenticated) {
          setIsAdminLoggedIn(true);
          loadAdminBookings();
          loadDiscord();
          if (scannedBookingId) setIsAdminDashboardOpen(true);
        } else {
          loadMyBookings();
          if (scannedBookingId) setIsAdminLoginModalOpen(true);
        }
      })
      .catch((e) => console.error('Failed to verify session', e));
  }, []);

  // Modals & Navigation state
  const [selectedCategory, setSelectedCategory] = useState<CarCategory>('Toutes');
  const [selectedCollection, setSelectedCollection] = useState<string>('Toutes');
  const [carForDetails, setCarForDetails] = useState<Car | null>(null);
  const [carsToBook, setCarsToBook] = useState<Car[]>([]);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);
  const [isManageBookingOpen, setIsManageBookingOpen] = useState(false);
  const [carIdsToReopen, setCarIdsToReopen] = useState(discordReturn?.context.carIds);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);
  const [comparedCarIds, setComparedCarIds] = useState<string[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(discordReturn ? LOGIN_MESSAGES[discordReturn.result] : null);

  const openBooking = (car: Car) => {
    loadAvailability();
    setCarsToBook([car]);
  };

  // Search parameters from Hero
  const [searchParams, setSearchParams] = useState<TripDates | undefined>(discordReturn?.context.trip);

  // Retour de Discord : rouvre la réservation ou « Mes réservations », une fois le compte et le catalogue chargés
  useEffect(() => {
    if (!discord || catalogStatus !== 'ready' || !carIdsToReopen) return;
    setCarIdsToReopen(undefined);
    setCarsToBook(cars.filter((c) => c.available && carIdsToReopen.includes(c.id)));
  }, [discord, catalogStatus, cars, carIdsToReopen]);

  useEffect(() => {
    if (discord && discordReturn?.context.manage) setIsManageBookingOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Boolean(discord)]);

  const handleDiscordLogout = async () => {
    try {
      await api.clientLogout();
    } catch (e) {
      setToastMessage(e instanceof Error ? e.message : 'Déconnexion impossible.');
      return;
    }
    setIsManageBookingOpen(false);
    if (isAdminLoggedIn) await loadDiscord();
    else await loadMyBookings();
    setToastMessage('Vous êtes déconnecté de Discord.');
  };

  // Pages du site public : accueil (réservation directe), résultats d'une recherche, catalogue complet.
  // Le hash (#resultats, #catalogue, #mentions-legales…) permet d'utiliser le bouton Retour du navigateur.
  const viewFromHash = (): View => VIEWS.find((v) => v === window.location.hash.slice(1)) ?? 'accueil';
  const [view, setViewState] = useState<View>(viewFromHash);
  const [lastSearch, setLastSearch] = useState<TripSearch | undefined>(undefined);

  const setView = (next: View) => {
    setViewState(next);
    const hash = next === 'accueil' ? '' : `#${next}`;
    if (window.location.hash !== hash) {
      window.history.pushState(null, '', hash || window.location.pathname + window.location.search);
    }
    window.scrollTo({ top: 0 });
  };

  useEffect(() => {
    const onPop = () => setViewState(viewFromHash());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Pas de recherche en mémoire (ex. : page rechargée sur #resultats) : retour à l'accueil
  const effectiveView: View = view === 'resultats' && !lastSearch ? 'accueil' : view;

  // Nouvelle page : le clavier et les lecteurs d'écran repartent de son début, pas du lien cliqué
  const mainRef = useRef<HTMLElement>(null);
  const shownView = useRef(effectiveView);
  useEffect(() => {
    if (shownView.current !== effectiveView) mainRef.current?.focus({ preventScroll: true });
    shownView.current = effectiveView;
  }, [effectiveView]);

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Navigation : « flotte » ouvre le catalogue, les autres liens reviennent à l'accueil puis défilent
  const navigateToSection = (sectionId: string) => {
    if (sectionId === 'flotte') {
      setView('catalogue');
      return;
    }
    const page = VIEWS.find((v) => v === sectionId);
    if (page) {
      setView(page);
      return;
    }
    if (effectiveView !== 'accueil') {
      setView('accueil');
      if (sectionId !== 'hero') setTimeout(() => scrollToSection(sectionId), 60);
      return;
    }
    scrollToSection(sectionId);
  };

  const openCatalog = () => setView('catalogue');

  // Recherche depuis l'accueil : on affiche les véhicules disponibles pour ce trajet
  const handleHeroSearch = (params: TripSearch) => {
    setLastSearch(params);
    setSearchParams({
      pickupAgency: params.pickupAgency,
      returnAgency: params.returnAgency,
      pickupDate: params.pickupDate,
      pickupTime: params.pickupTime,
      returnDate: params.returnDate,
      returnTime: params.returnTime
    });
    setSelectedCategory(params.category);
    if (effectiveView !== 'resultats') setView('resultats');
  };

  const handleSelectCollection = (col: string) => {
    setSelectedCollection(col);
    if (effectiveView !== 'catalogue') setView('catalogue');
  };

  // Toggle comparison item
  const handleToggleCompare = (carId: string) => {
    if (comparedCarIds.includes(carId)) {
      setComparedCarIds(comparedCarIds.filter(id => id !== carId));
      setToastMessage('Véhicule retiré du comparateur');
    } else {
      if (comparedCarIds.length >= 3) {
        setToastMessage('Vous pouvez comparer jusqu’à 3 véhicules simultanément');
        return;
      }
      setComparedCarIds([...comparedCarIds, carId]);
      setToastMessage('Véhicule ajouté au comparateur');
    }
  };

  // Shows a toast for a failed admin call; an expired session logs the admin out
  const handleAdminError = (e: unknown) => {
    if (e instanceof api.ApiError && e.status === 401) {
      setIsAdminLoggedIn(false);
      setIsAdminDashboardOpen(false);
      setToastMessage('Session administrateur expirée. Reconnectez-vous.');
      return;
    }
    setToastMessage(e instanceof Error ? e.message : 'Erreur inattendue.');
  };

  // Client booking: the server generates the IDs, prices, status and contract (one booking per vehicle)
  const handleConfirmBooking = async (request: BookingRequest) => {
    // Refusée ou acceptée, les dates prises ont pu changer
    const created = await withFreshSession(api.createBookings(request)).finally(loadAvailability);
    setBookings((prev) => [...created, ...prev]);
    setCarsToBook([]);
    setConfirmedBooking(created[0]);
    const sent = created.length > 1 ? `Demande de ${created.length} véhicules` : `Demande ${created[0].id}`;
    setToastMessage(`${sent} envoyée ! Nous vous appelons pour confirmer et fixer le lieu de retrait.`);
  };

  const handleSubmitListing = (input: ListingInput) => withFreshSession(api.submitListing(input));

  const handleClaimBooking = async (id: string, email: string) => {
    const booking = await withFreshSession(api.claimBooking(id, email));
    setBookings((prev) => upsertBooking(prev, booking));
    return booking;
  };

  const handleClientCancelBooking = async (booking: Booking) => {
    const updated = await withFreshSession(api.cancelBookingAsClient(booking.id));
    setBookings((prev) => upsertBooking(prev, updated));
    loadAvailability();
    setToastMessage(`Réservation ${updated.id} annulée sans aucun frais.`);
    return updated;
  };

  const handleSubmitReview = async (booking: Booking, review: ReviewInput) => {
    const res = await withFreshSession(api.submitReview(booking.id, review));
    setBookings((prev) => upsertBooking(prev, res.booking));
    applyReviews(res);
    setToastMessage('Merci ! Votre avis est publié.');
    return res.booking;
  };

  // Admin booking management
  const handleUpdateBookingStatus = async (bookingId: string, newStatus: Booking['status'], force = false): Promise<void> => {
    try {
      const updated = await api.adminUpdateBookingStatus(bookingId, newStatus, force);
      setBookings((prev) => upsertBooking(prev, updated));
      setToastMessage(`Statut du dossier ${bookingId} mis à jour : ${newStatus}`);
      loadAdminBookings(); // les autres dossiers du véhicule ne sont peut-être plus en chevauchement
      loadAvailability();
    } catch (e) {
      // 409 : le véhicule est déjà pris à ces dates, l'admin peut passer outre
      if (e instanceof api.ApiError && e.status === 409 && !force) {
        if (window.confirm(`${e.message}\n\nConfirmer quand même ce dossier ?`)) await handleUpdateBookingStatus(bookingId, newStatus, true);
        return;
      }
      handleAdminError(e);
    }
  };

  const handleExtendBooking = async (bookingId: string, returnDate: string, returnTime: string): Promise<boolean> => {
    try {
      const updated = await api.adminExtendBooking(bookingId, returnDate, returnTime);
      setBookings((prev) => upsertBooking(prev, updated));
      setToastMessage(`Dossier ${bookingId} : retour prévu le ${formatWall(`${returnDate}T${returnTime}`)}.`);
      loadAdminBookings();
      loadAvailability();
      return true;
    } catch (e) {
      handleAdminError(e);
      return false;
    }
  };

  const handleMoveBooking = async (bookingId: string, pickupDate: string, pickupTime: string): Promise<boolean> => {
    try {
      const updated = await api.adminMoveBooking(bookingId, pickupDate, pickupTime);
      setBookings((prev) => upsertBooking(prev, updated));
      setToastMessage(`Dossier ${bookingId} : départ décalé au ${formatWall(`${pickupDate}T${pickupTime}`)}.`);
      loadAdminBookings();
      loadAvailability();
      return true;
    } catch (e) {
      handleAdminError(e);
      return false;
    }
  };

  const handleAdminCancelBooking = (bookingId: string) => handleUpdateBookingStatus(bookingId, 'annulée');

  const handleDeleteBooking = async (bookingId: string) => {
    try {
      await api.adminDeleteBooking(bookingId);
      setBookings((prev) => prev.filter((b) => b.id !== bookingId));
      loadAdminBookings();
      loadAvailability();
      setToastMessage(`Dossier de réservation ${bookingId} supprimé.`);
    } catch (e) {
      handleAdminError(e);
    }
  };

  const handleEraseClient = async (bookingId: string) => {
    try {
      await api.adminEraseClient(bookingId);
      await loadAdminBookings();
      setToastMessage('Les données de ce client sont effacées. Les montants restent en comptabilité.');
    } catch (e) {
      handleAdminError(e);
    }
  };

  // Admin handlers
  const handleOpenAdmin = () => {
    if (isAdminLoggedIn) {
      setIsAdminDashboardOpen(true);
    } else {
      setIsAdminLoginModalOpen(true);
    }
  };

  const handleAdminLoginSuccess = () => {
    setIsAdminLoggedIn(true);
    loadAdminBookings();
    setIsAdminLoginModalOpen(false);
    setIsAdminDashboardOpen(true);
    setToastMessage('Authentification réussie. Bienvenue dans l’espace Admin B & W !');
  };

  const handleAdminLogout = async () => {
    try {
      await api.adminLogout();
    } catch {
      // the cookie expires anyway; still log out locally
    }
    setIsAdminLoggedIn(false);
    setIsAdminDashboardOpen(false);
    setBookings([]);
    loadMyBookings();
    setToastMessage('Déconnexion de l’espace administrateur effectuée.');
  };

  // Fleet CRUD actions
  const handleAddCar = async (newCar: Car) => {
    try {
      const res = await api.adminCreateCar(newCar);
      setCars(res.cars);
      setCollections(res.collections);
      setToastMessage(`Nouveau véhicule "${newCar.name}" ajouté avec succès à la flotte !`);
    } catch (e) {
      handleAdminError(e);
    }
  };

  const handleUpdateCar = async (updatedCar: Car) => {
    try {
      const res = await api.adminUpdateCar(updatedCar);
      setCars(res.cars);
      setCollections(res.collections);
      setToastMessage(`Le véhicule "${updatedCar.name}" a été mis à jour !`);
    } catch (e) {
      handleAdminError(e);
    }
  };

  // Category CRUD actions (the server stores the list and, on rename, the updated cars)
  const saveCategories = async (nextCategories: string[], nextCars: Car[] | undefined, message: string) => {
    try {
      const res = await api.adminSaveCategories(nextCategories, nextCars);
      setCategories(res.categories);
      setCars(res.cars);
      setToastMessage(message);
      return true;
    } catch (e) {
      handleAdminError(e);
      return false;
    }
  };

  const handleAddCategory = (name: string) => {
    if (categories.some(c => c.toLowerCase() === name.toLowerCase())) {
      setToastMessage(`La catégorie "${name}" existe déjà.`);
      return;
    }
    saveCategories([...categories, name], undefined, `Catégorie "${name}" ajoutée !`);
  };

  const handleRenameCategory = async (oldName: string, newName: string) => {
    if (oldName === newName) return;
    const ok = await saveCategories(
      categories.map(c => (c === oldName ? newName : c)),
      fleetCars.map(car => (car.category === oldName ? { ...car, category: newName } : car)),
      `Catégorie "${oldName}" renommée en "${newName}".`
    );
    if (ok && selectedCategory === oldName) setSelectedCategory(newName);
  };

  const handleDeleteCategory = async (name: string) => {
    const ok = await saveCategories(categories.filter(c => c !== name), undefined, `Catégorie "${name}" supprimée.`);
    if (ok && selectedCategory === name) setSelectedCategory('Toutes');
  };

  // Collection CRUD actions
  const saveCollections = async (nextCollections: string[], nextCars: Car[] | undefined, message: string) => {
    try {
      const res = await api.adminSaveCollections(nextCollections, nextCars);
      setCollections(res.collections);
      setCars(res.cars);
      setToastMessage(message);
      return true;
    } catch (e) {
      handleAdminError(e);
      return false;
    }
  };

  const handleAddCollection = (name: string) => {
    if (collections.some(c => c.toLowerCase() === name.toLowerCase())) {
      setToastMessage(`La collection "${name}" existe déjà.`);
      return;
    }
    saveCollections([...collections, name], undefined, `Collection "${name}" ajoutée !`);
  };

  const handleRenameCollection = async (oldName: string, newName: string) => {
    if (oldName === newName) return;
    const ok = await saveCollections(
      collections.map(c => (c === oldName ? newName : c)),
      fleetCars.map(car => (car.collection === oldName ? { ...car, collection: newName } : car)),
      `Collection "${oldName}" renommée en "${newName}".`
    );
    if (ok && selectedCollection === oldName) setSelectedCollection(newName);
  };

  const handleDeleteCollection = async (name: string) => {
    const ok = await saveCollections(
      collections.filter(c => c !== name),
      fleetCars.map(car => (car.collection === name ? { ...car, collection: undefined } : car)),
      `Collection "${name}" supprimée.`
    );
    if (ok && selectedCollection === name) setSelectedCollection('Toutes');
  };

  const handleDeleteCar = async (carId: string) => {
    const deletedCar = cars.find(c => c.id === carId);
    try {
      const res = await api.adminDeleteCar(carId);
      setCars(res.cars);
      setComparedCarIds(prev => prev.filter(id => id !== carId));
      setToastMessage(`Le véhicule "${deletedCar?.name || carId}" a été retiré de la flotte.`);
    } catch (e) {
      handleAdminError(e);
    }
  };

  const handleToggleCarAvailability = async (carId: string) => {
    const car = cars.find(c => c.id === carId);
    if (!car) return;
    const nextStatus = !car.available;
    try {
      const res = await api.adminUpdateCar({ ...car, available: nextStatus });
      setCars(res.cars);
      setToastMessage(`Disponibilité de ${car.name} mise à jour : ${nextStatus ? 'Disponible' : 'En révision'}`);
    } catch (e) {
      handleAdminError(e);
    }
  };

  const handleResetDefaultFleet = async () => {
    try {
      const res = await api.adminResetFleet();
      setCars(res.cars);
      setToastMessage(`La flotte par défaut a été réinitialisée (${res.cars.length} véhicules).`);
    } catch (e) {
      handleAdminError(e);
    }
  };

  // Résultats d'une recherche : un véhicule déjà pris aux dates demandées y est indisponible
  const tripCars = useMemo(() => {
    if (!lastSearch) return cars;
    const wanted = { from: `${lastSearch.pickupDate}T${lastSearch.pickupTime}`, to: `${lastSearch.returnDate}T${lastSearch.returnTime}` };
    return cars.map((car) => (findConflict(busyByCar[car.id] ?? [], wanted) ? { ...car, available: false } : car));
  }, [cars, busyByCar, lastSearch]);

  // Un admin connecté a tous les dossiers dans `bookings` : « Mes réservations » ne montre que ceux de son compte Discord
  const myBookings = discord?.user ? bookings.filter((b) => b.discord?.id === discord.user?.id) : [];

  const catalogReady = catalogStatus === 'ready';
  const catalogNotice = <CatalogStatus failed={catalogStatus === 'failed'} onRetry={loadCatalog} />;

  const comparedCars = cars.filter(c => comparedCarIds.includes(c.id));

  return (
    <div className="min-h-screen bg-ink-950 text-stone-900 flex flex-col selection:bg-ember-500 selection:text-ink-950">
      
      <button
        onClick={() => {
          mainRef.current?.focus({ preventScroll: true });
          mainRef.current?.scrollIntoView();
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:h-11 focus:px-5 focus:rounded-md focus:bg-white focus:text-ink-950 focus:text-sm focus:font-bold"
      >
        Aller au contenu
      </button>

      {/* Navigation with Admin quick access */}
      <Navbar
        onOpenManageBooking={() => setIsManageBookingOpen(true)}
        onNavigateToSection={navigateToSection}
        bookingCount={myBookings.filter(b => b.status === 'confirmée').length}
        isAdminLoggedIn={isAdminLoggedIn}
        onOpenAdmin={handleOpenAdmin}
        discord={discord}
        onDiscordLogin={() => startDiscordLogin()}
      />

      <main ref={mainRef} tabIndex={-1} className="flex-1 outline-none scroll-mt-[72px]">
        {effectiveView === 'accueil' && (
          <>
            {/* Accueil : module de réservation en premier */}
            <Hero
              categories={publicCategories}
              onSearch={handleHeroSearch}
              onExploreClick={openCatalog}
              cars={cars}
              initialSearch={lastSearch}
            />
            {catalogReady ? (
              <>
                <BrandMarquee cars={cars} />
                <CollectionsMenu
                  cars={cars}
                  collections={collections}
                  selectedCollection={selectedCollection}
                  onSelectCollection={handleSelectCollection}
                />
                <FeaturedSelection cars={cars} onDetails={(car) => setCarForDetails(car)} onBrowseCatalog={openCatalog} />
              </>
            ) : catalogNotice}
            <WhyNoPayment />
            <HowItWorks />
            <CustomerReviews data={publicReviews} onLeaveReview={() => setIsManageBookingOpen(true)} />
            {properties && properties.length > 0 && <PropertyBanner onOpen={() => setView('immobilier')} />}
            <ListVehicleBanner onOpen={() => setView('proposer')} />
            <FaqSection index={publicReviews.reviews.some((r) => r.comment) ? '06' : '05'} />
          </>
        )}

        {(effectiveView === 'resultats' || effectiveView === 'catalogue') && !catalogReady && catalogNotice}

        {effectiveView === 'resultats' && lastSearch && catalogReady && (
          <SearchResults
            cars={tripCars}
            categories={publicCategories}
            search={lastSearch}
            onSearch={handleHeroSearch}
            onBook={openBooking}
            onDetails={(car) => setCarForDetails(cars.find((c) => c.id === car.id) ?? car)}
            onBrowseCatalog={openCatalog}
            onBackHome={() => setView('accueil')}
          />
        )}

        {effectiveView === 'catalogue' && catalogReady && (
          <FleetCatalog
            cars={cars}
            categories={publicCategories}
            collections={collections}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            selectedCollection={selectedCollection}
            onSelectCollection={setSelectedCollection}
            onSelectCarToBook={openBooking}
            onSelectCarDetails={(car) => setCarForDetails(car)}
            comparedCarIds={comparedCarIds}
            onToggleCompare={handleToggleCompare}
            onOpenCompareModal={() => setIsCompareModalOpen(true)}
            onSearchDates={() => setView('accueil')}
          />
        )}

        {(effectiveView === 'immobilier' || effectiveView === 'proposer') && catalogStatus === 'failed' && catalogNotice}

        {effectiveView === 'immobilier' && catalogStatus !== 'failed' && <PropertiesPage properties={properties} />}

        {effectiveView === 'cookies' && <CookiesPage />}

        {effectiveView === 'confidentialite' && <PrivacyPage onOpenCookies={() => setView('cookies')} />}

        {effectiveView === 'mentions-legales' && (
          <TextPage title={<>Mentions <span className="text-outline">légales</span></>} intro="Qui édite ce site, qui l’héberge et ce qu’il est." sections={LEGAL_SECTIONS} />
        )}

        {effectiveView === 'conditions' && (
          <TextPage title={<>Conditions <span className="text-outline">de réservation</span></>} intro="Les règles à accepter pour réserver un véhicule chez B & W, dans le jeu." sections={BOOKING_TERMS} />
        )}

        {effectiveView === 'proposer' && catalogStatus !== 'failed' && <ListVehiclePage categories={categories} collections={collections} onBrowseCatalog={openCatalog} discord={discord} onDiscordLogin={() => startDiscordLogin()} onSubmit={handleSubmitListing} />}
      </main>

      {/* Footer */}
      <Footer
        onNavigateToSection={navigateToSection}
        onOpenManageBooking={() => setIsManageBookingOpen(true)}
      />

      {/* Vehicle Detailed Modal */}
      <VehicleDetailModal
        car={carForDetails}
        reviews={publicReviews.reviews.filter((r) => r.carId === carForDetails?.id)}
        onClose={() => setCarForDetails(null)}
        onBook={(car) => {
          setCarForDetails(null);
          openBooking(car);
        }}
      />

      {/* Booking Stepper Modal (0$ en ligne) */}
      <BookingModal
        cars={carsToBook}
        fleet={cars}
        busyByCar={busyByCar}
        discord={discord}
        onDiscordLogin={(carIds) => startDiscordLogin({ carIds, trip: searchParams })}
        initialParams={searchParams}
        onClose={() => setCarsToBook([])}
        onConfirmBooking={handleConfirmBooking}
      />

      {/* Official Voucher / Booking Confirmation Modal */}
      <BookingConfirmationModal
        booking={confirmedBooking}
        contractBookings={confirmedBooking ? contractBookings(confirmedBooking, bookings) : []}
        onSelectBooking={setConfirmedBooking}
        onClose={() => setConfirmedBooking(null)}
        onCopySuccess={() => setToastMessage('Référence de réservation copiée dans le presse-papier !')}
      />

      {/* Manage / Search Existing Booking Modal */}
      {isManageBookingOpen && (
        <ManageBookingModal
          bookings={myBookings}
          onClose={() => setIsManageBookingOpen(false)}
          discord={discord}
          onDiscordLogin={() => startDiscordLogin({ manage: true })}
          onDiscordLogout={handleDiscordLogout}
          onClaimBooking={handleClaimBooking}
          onCancelBooking={handleClientCancelBooking}
          onSubmitReview={handleSubmitReview}
          onViewVoucher={(booking) => {
            setIsManageBookingOpen(false);
            setConfirmedBooking(booking);
          }}
        />
      )}

      {/* Comparison Modal */}
      {isCompareModalOpen && (
        <CompareModal
          cars={comparedCars}
          onClose={() => setIsCompareModalOpen(false)}
          onBookCar={(car) => {
            setIsCompareModalOpen(false);
            openBooking(car);
          }}
          onRemoveFromCompare={(carId) => {
            setComparedCarIds(comparedCarIds.filter(id => id !== carId));
          }}
        />
      )}

      {/* Admin Login Modal */}
      <AdminLoginModal
        isOpen={isAdminLoginModalOpen}
        onClose={() => setIsAdminLoginModalOpen(false)}
        onLoginSuccess={handleAdminLoginSuccess}
      />

      {/* Admin Dashboard Full View */}
      {isAdminDashboardOpen && (
        <AdminDashboard
          cars={fleetCars}
          bookings={bookings}
          categories={categories}
          collections={collections}
          initialBookingId={scannedBookingId}
          onClose={() => {
            setIsAdminDashboardOpen(false);
            setScannedBookingId(undefined);
          }}
          onLogout={handleAdminLogout}
          onOpenAddCar={() => {
            setCarToEdit(null);
            setIsAddCarModalOpen(true);
          }}
          onOpenEditCar={(car) => {
            setCarToEdit(car);
            setIsAddCarModalOpen(true);
          }}
          onDeleteCar={handleDeleteCar}
          onToggleCarAvailability={handleToggleCarAvailability}
          onResetDefaultFleet={handleResetDefaultFleet}
          onViewCarDetails={(car) => setCarForDetails(car)}
          onViewBookingVoucher={(booking) => setConfirmedBooking(booking)}
          onCancelBooking={handleAdminCancelBooking}
          onUpdateBookingStatus={handleUpdateBookingStatus}
          onExtendBooking={handleExtendBooking}
          onMoveBooking={handleMoveBooking}
          onDeleteBooking={handleDeleteBooking}
          onEraseClient={handleEraseClient}
          onAddCategory={handleAddCategory}
          onRenameCategory={handleRenameCategory}
          onDeleteCategory={handleDeleteCategory}
          onAddCollection={handleAddCollection}
          onRenameCollection={handleRenameCollection}
          onDeleteCollection={handleDeleteCollection}
          managedBySheet={managedBySheet}
          onSheetSynced={(data) => {
            setCars(data.cars);
            setCategories(data.categories);
            setCollections(data.collections);
          }}
          onAdminError={handleAdminError}
          onFleetCarsChanged={setCars}
          onExternalCarsChanged={(next) => {
            setExternalCars(next);
            loadAdminBookings();
          }}
          onPropertiesChanged={setProperties}
          onBookingsChanged={loadAdminBookings}
          onReviewsChanged={(data) => {
            applyReviews(data);
            loadAdminBookings();
          }}
        />
      )}

      {/* Add / Edit Car Modal */}
      <AddCarModal
        isOpen={isAddCarModalOpen}
        onClose={() => {
          setIsAddCarModalOpen(false);
          setCarToEdit(null);
        }}
        onAddCar={handleAddCar}
        onUpdateCar={handleUpdateCar}
        carToEdit={carToEdit}
        categories={categories}
        collections={collections}
      />

      {/* Toast Notification Alert */}
      <ToastNotification
        message={toastMessage}
        onClose={() => setToastMessage(null)}
      />

    </div>
  );
};

export default App;
