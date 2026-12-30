import { Logo } from './ui/Logo';
import { AdminAccounts } from './AdminAccounts';
import { useBackToClose } from '../utils/useBackToClose';
import { useDialog } from '../utils/useDialog';
import { locationLabel } from '../data/agencies';
import { bookingDurationLabel } from '../utils/pricing';
import React, { useEffect, useState } from 'react';
import { Accounting, Car, Booking, Property, PublicReviews } from '../types';
import { amountDue, dollars } from '../utils/accounting';
import { PAYMENT_LABELS } from '../utils/receipt';
import { AdminReviewsPanel } from './AdminReviewsPanel';
import { lateLabel } from '../utils/availability';
import { AdminPlanningPanel } from './AdminPlanningPanel';
import { AdminAlertsBar } from './AdminAlertsBar';
import { CarPhotoModal } from './CarPhotoModal';
import { AdminListingsPanel } from './AdminListingsPanel';
import { AdminPropertiesPanel } from './AdminPropertiesPanel';
import { AdminAccountingPanel } from './AdminAccountingPanel';
import * as api from '../api';
import { contractBookings } from '../data/contract';
import { AdminBookingDetailModal } from './AdminBookingDetailModal';
import { 
  Car as CarIcon, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  XCircle, 
  Eye, 
  LogOut, 
  RotateCcw, 
  RefreshCw, 
  FileSpreadsheet, 
  Camera,
  Search, 
  TrendingUp, 
  Calendar, 
  CalendarDays,
  MapPin, 
  Phone, 
  Printer, 
  FileCheck, 
  ShieldCheck, 
  Sparkles,
  ArrowLeft,
  Users,
  Clock,
  MessageSquare,
  FileText,
  Pencil,
  Layers,
  Tag,
  Check,
  Star,
  Wallet,
  KeyRound,
  Building2,
  X
} from 'lucide-react';

interface AdminDashboardProps {
  cars: Car[];
  bookings: Booking[];
  categories: string[];
  collections: string[];
  onClose: () => void;
  onLogout: () => void;
  onOpenAddCar: () => void;
  onOpenEditCar: (car: Car) => void;
  onDeleteCar: (carId: string) => void;
  onToggleCarAvailability: (carId: string) => void;
  onResetDefaultFleet: () => void;
  onViewCarDetails: (car: Car) => void;
  onViewBookingVoucher: (booking: Booking) => void;
  onCancelBooking: (bookingId: string) => void;
  onUpdateBookingStatus: (bookingId: string, newStatus: Booking['status']) => void;
  onExtendBooking: (bookingId: string, returnDate: string, returnTime: string) => Promise<boolean>;
  onMoveBooking: (bookingId: string, pickupDate: string, pickupTime: string) => Promise<boolean>;
  onDeleteBooking: (bookingId: string) => void;
  onEraseClient: (bookingId: string) => void;
  onAddCategory: (name: string) => void;
  onRenameCategory: (oldName: string, newName: string) => void;
  onDeleteCategory: (name: string) => void;
  onAddCollection: (name: string) => void;
  onRenameCollection: (oldName: string, newName: string) => void;
  onDeleteCollection: (name: string) => void;
  managedBySheet?: boolean;
  initialBookingId?: string; // dossier à ouvrir tout de suite (QR code du reçu)
  onSheetSynced?: (data: { cars: Car[]; categories: string[]; collections: string[] }) => void;
  onAdminError?: (e: unknown) => void;
  onBookingsChanged?: () => void;
  onReviewsChanged?: (data: PublicReviews) => void;
  onExternalCarsChanged?: (cars: Car[]) => void;
  onFleetCarsChanged?: (cars: Car[]) => void;
  onPropertiesChanged?: (properties: Property[]) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  cars,
  bookings,
  categories,
  collections,
  onClose,
  onLogout,
  onOpenAddCar,
  onOpenEditCar,
  onDeleteCar,
  onToggleCarAvailability,
  onResetDefaultFleet,
  onViewCarDetails,
  onViewBookingVoucher,
  onCancelBooking,
  onUpdateBookingStatus,
  onExtendBooking,
  onMoveBooking,
  onDeleteBooking,
  onEraseClient,
  onAddCategory,
  onRenameCategory,
  onDeleteCategory,
  onAddCollection,
  onRenameCollection,
  onDeleteCollection,
  managedBySheet = false,
  initialBookingId,
  onSheetSynced,
  onAdminError,
  onBookingsChanged,
  onReviewsChanged,
  onExternalCarsChanged,
  onFleetCarsChanged,
  onPropertiesChanged
}) => {
  const [photoCar, setPhotoCar] = useState<Car | null>(null);
  const [activeTab, setActiveTab] = useState<'fleet' | 'bookings' | 'planning' | 'categories' | 'reviews' | 'listings' | 'properties' | 'accounting'>(initialBookingId ? 'bookings' : 'fleet');

  // Véhicules proposés par des particuliers (chargés dès l'ouverture pour afficher le nombre à valider)
  const [listings, setListings] = useState<api.AdminListings | null>(null);
  const loadListings = () => {
    api.adminListListings().then(setListings).catch((e) => onAdminError?.(e));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(loadListings, []);
  const planningCars = [...cars, ...(listings?.listings.filter((l) => l.status === 'validée').map((l) => l.car) ?? [])];
  const pendingListings = listings?.listings.filter((l) => l.status === 'en_attente').length ?? 0;

  // Comptabilité, rechargée à chaque changement de dossier
  const [accounting, setAccounting] = useState<Accounting | null>(null);
  const [accountingFailed, setAccountingFailed] = useState(false);
  useEffect(() => {
    let current = true;
    api
      .adminAccounting()
      .then((d) => {
        if (current) setAccounting(d);
      })
      .catch((e) => {
        if (!current) return;
        setAccountingFailed(true);
        onAdminError?.(e);
      });
    return () => {
      current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookings]);

  // Synchro Google Sheets (quand la feuille fait foi pour le catalogue)
  const [sheetStatus, setSheetStatus] = useState<api.SheetSyncStatus | null>(null);
  const [sheetSyncing, setSheetSyncing] = useState(false);
  useEffect(() => {
    if (!managedBySheet) return;
    api.adminSheetSyncStatus().then(setSheetStatus).catch(() => setSheetStatus(null));
  }, [managedBySheet]);
  const handleSheetSync = async () => {
    setSheetSyncing(true);
    try {
      const res = await api.adminSheetSyncNow();
      setSheetStatus(res.status);
      onSheetSynced?.(res);
    } catch (e) {
      onAdminError?.(e);
    } finally {
      setSheetSyncing(false);
    }
  };
  const formatTime = (iso: string | null) =>
    iso ? new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : 'jamais';

  useBackToClose(true, onClose);
  const dialog = useDialog(true, 'Espace admin'); // Échap ne quitte pas l'admin : un appui par erreur ferait perdre la saisie

  // Category & Collection management state
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [editingCategoryValue, setEditingCategoryValue] = useState('');

  const [newCollectionName, setNewCollectionName] = useState('');
  const [editingCollection, setEditingCollection] = useState<string | null>(null);
  const [editingCollectionValue, setEditingCollectionValue] = useState('');
  
  // Fleet search & filters
  const [searchCarQuery, setSearchCarQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Toutes');
  const [brandFilter, setBrandFilter] = useState('Toutes');

  // Bookings search & filters
  const [searchBookingQuery, setSearchBookingQuery] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState<string>('toutes');
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(initialBookingId ?? null);
  const selectedBookingForModal = bookings.find((b) => b.id === selectedBookingId) ?? null;

  // Filtered cars
  const filteredCars = cars.filter(car => {
    if (categoryFilter !== 'Toutes' && car.category !== categoryFilter) return false;
    if (brandFilter !== 'Toutes' && (car.brand || '').toLowerCase() !== brandFilter.toLowerCase()) return false;
    if (searchCarQuery.trim()) {
      const q = searchCarQuery.toLowerCase();
      return (
        car.name.toLowerCase().includes(q) ||
        car.brand.toLowerCase().includes(q) ||
        car.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Filtered bookings
  const filteredBookings = bookings.filter(b => {
    if (bookingStatusFilter !== 'toutes' && b.status !== bookingStatusFilter) {
      return false;
    }
    if (searchBookingQuery.trim()) {
      const q = searchBookingQuery.toLowerCase();
      const matchId = b.id.toLowerCase().includes(q);
      const matchName = `${b.driver.firstName} ${b.driver.lastName}`.toLowerCase().includes(q);
      const matchPhone = b.driver.phone?.toLowerCase().includes(q) || false;
      const matchCar = b.car.name.toLowerCase().includes(q);
      const matchDiscord = b.discord ? `${b.discord.username} ${b.discord.name ?? ''} ${b.discord.id}`.toLowerCase().includes(q) : false;
      return matchId || matchName || matchPhone || matchCar || matchDiscord;
    }
    return true;
  });

  // Financial and fleet calculations
  const totalCars = cars.length;
  const availableCars = cars.filter(c => c.available).length;
  const averagePrice = totalCars > 0 
    ? Math.round(cars.reduce((acc, c) => acc + c.pricePerDay, 0) / totalCars) 
    : 0;

  const pendingBookings = bookings.filter(b => b.status === 'en_attente');
  const activeBookings = bookings.filter(b => b.status === 'confirmée' || b.status === 'clés_remises');
  const currentWeek = accounting?.weeks.find((w) => w.start === accounting.currentWeek);

  const handleDeleteWithPrompt = (car: Car) => {
    const ok = window.confirm(
      `Êtes-vous certain de vouloir retirer définitivement "${car.name}" de la flotte B & W ?`
    );
    if (ok) {
      onDeleteCar(car.id);
    }
  };

  const handleResetWithPrompt = () => {
    const ok = window.confirm(
      'Voulez-vous restaurer la flotte de démonstration d’origine ?'
    );
    if (ok) {
      onResetDefaultFleet();
    }
  };

  const getStatusBadge = (status: Booking['status']) => {
    switch (status) {
      case 'en_attente':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
            <Clock className="w-3 h-3 text-amber-600 animate-pulse" />
            Demande reçue (En attente)
          </span>
        );
      case 'confirmée':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-800 border border-sky-300">
            <CheckCircle2 className="w-3 h-3 text-sky-600" />
            Validée / Prête
          </span>
        );
      case 'clés_remises':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            Clés remises
          </span>
        );
      case 'terminée':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-stone-100 text-stone-700">
            Restituée
          </span>
        );
      case 'annulée':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
            <XCircle className="w-3 h-3 text-rose-600" />
            Annulée
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div {...dialog} className="outline-none fixed inset-0 z-50 bg-sand-100 flex flex-col overflow-y-auto">
      
      {/* Admin Top Navigation Bar */}
      <header className="bg-petrol-950 text-white border-b border-petrol-800 sticky top-0 z-20 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-18 flex items-center justify-between gap-3">
          
          {/* Brand & Admin Badge */}
          <div className="flex items-center gap-3">
            <Logo className="shrink-0 max-sm:h-10!" />
            <div>
              <div className="flex items-center gap-2">
                <span className="max-[439px]:hidden font-serif font-bold text-lg whitespace-nowrap text-sand-50"><span className="hidden sm:inline">B & W </span>Backoffice</span>
                <span className="hidden sm:inline text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  Mode Administrateur
                </span>
              </div>
              <p className="hidden sm:block text-[11px] text-sand-400">
                Gestionnaire Flotte & Formulaires Réservations
              </p>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={onClose}
              className="max-sm:h-11 whitespace-nowrap px-3.5 py-2 rounded-xl bg-petrol-800 hover:bg-petrol-700 text-sand-200 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span><span className="hidden sm:inline">Voir le </span><span className="max-sm:capitalize">site</span><span className="hidden sm:inline"> public</span></span>
            </button>

            <AdminAccounts />

            <button
              onClick={onLogout}
              aria-label="Déconnexion"
              className="max-sm:h-11 px-3.5 py-2 rounded-xl border border-petrol-700 hover:border-rose-400 text-sand-300 hover:text-rose-300 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Se déconnecter"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Déconnexion</span>
            </button>
          </div>

        </div>
      </header>

      {/* Main Backoffice Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8 w-full flex-1 space-y-4 sm:space-y-6 m-read">
        
        {/* KPI Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
          <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-sand-200 shadow-2xs min-w-0">
            <div className="flex items-start sm:items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold text-stone-500 sm:uppercase sm:tracking-wider">Flotte Totale</span>
              <CarIcon className="w-4 h-4 text-terracotta-600" />
            </div>
            <div className="text-2xl sm:text-3xl font-bold font-serif text-petrol-950">
              {totalCars}
            </div>
            <span className="text-[11px] text-emerald-700 font-medium">
              {availableCars} disponibles immédiatement
            </span>
          </div>

          <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-sand-200 shadow-2xs min-w-0">
            <div className="flex items-start sm:items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold text-stone-500 sm:uppercase sm:tracking-wider">Demandes en attente</span>
              <Clock className="w-4 h-4 text-amber-600" />
            </div>
            <div className="text-2xl sm:text-3xl font-bold font-serif text-petrol-950">
              {pendingBookings.length}
            </div>
            <span className="text-[11px] text-amber-700 font-medium">
              Formulaires clients à traiter
            </span>
          </div>

          <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-sand-200 shadow-2xs min-w-0">
            <div className="flex items-start sm:items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold text-stone-500 sm:uppercase sm:tracking-wider">Réservations Actives</span>
              <FileCheck className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl sm:text-3xl font-bold font-serif text-petrol-950">
              {activeBookings.length}
            </div>
            <span className="text-[11px] text-stone-500">
              Sur {bookings.length} dossiers reçus
            </span>
          </div>

          <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-sand-200 shadow-2xs min-w-0">
            <div className="flex items-start sm:items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold text-stone-500 sm:uppercase sm:tracking-wider">CA de la semaine</span>
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl sm:text-3xl font-bold font-serif text-petrol-950">
              {accounting ? dollars(currentWeek?.ca ?? 0) : '…'}
            </div>
            <span className="text-[11px] text-terracotta-700 font-medium">
              {accounting ? `${dollars(currentWeek?.remaining ?? 0)} encore à encaisser` : 'Chargement…'}
            </span>
          </div>
        </div>

        {/* Tab navigation bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-sand-300 pb-3 gap-3">
          <div className="flex sm:flex-wrap items-center gap-2 sm:gap-3 max-sm:-mx-4 max-sm:px-4 max-sm:overflow-x-auto max-sm:*:shrink-0 max-sm:*:min-h-11 no-scrollbar">
            <button
              onClick={() => setActiveTab('fleet')}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center gap-2 ${
                activeTab === 'fleet'
                  ? 'bg-petrol-900 text-white shadow-xs'
                  : 'bg-white text-stone-600 border border-sand-200 hover:bg-sand-50'
              }`}
            >
              <CarIcon className="w-4 h-4" />
              <span>Gestion du Parc ({cars.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('bookings')}
              className={`relative px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center gap-2 ${
                activeTab === 'bookings'
                  ? 'bg-petrol-900 text-white shadow-xs'
                  : 'bg-white text-stone-600 border border-sand-200 hover:bg-sand-50'
              }`}
            >
              <FileCheck className="w-4 h-4" />
              <span>Dossiers Réservations ({bookings.length})</span>
              {pendingBookings.length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold animate-pulse">
                  {pendingBookings.length} nouveau{pendingBookings.length > 1 ? 'x' : ''}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('planning')}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center gap-2 ${
                activeTab === 'planning'
                  ? 'bg-petrol-900 text-white shadow-xs'
                  : 'bg-white text-stone-600 border border-sand-200 hover:bg-sand-50'
              }`}
            >
              <CalendarDays className="w-4 h-4" />
              <span>Planning</span>
            </button>

            <button
              onClick={() => setActiveTab('accounting')}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center gap-2 ${
                activeTab === 'accounting'
                  ? 'bg-petrol-900 text-white shadow-xs'
                  : 'bg-white text-stone-600 border border-sand-200 hover:bg-sand-50'
              }`}
            >
              <Wallet className="w-4 h-4" />
              <span>Comptabilité</span>
            </button>

            <button
              onClick={() => setActiveTab('categories')}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center gap-2 ${
                activeTab === 'categories'
                  ? 'bg-petrol-900 text-white shadow-xs'
                  : 'bg-white text-stone-600 border border-sand-200 hover:bg-sand-50'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>Catégories & Collections ({categories.length + collections.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('reviews')}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center gap-2 ${
                activeTab === 'reviews'
                  ? 'bg-petrol-900 text-white shadow-xs'
                  : 'bg-white text-stone-600 border border-sand-200 hover:bg-sand-50'
              }`}
            >
              <Star className="w-4 h-4" />
              <span>Avis clients</span>
            </button>

            <button
              onClick={() => {
                setActiveTab('listings');
                loadListings();
              }}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center gap-2 ${
                activeTab === 'listings'
                  ? 'bg-petrol-900 text-white shadow-xs'
                  : 'bg-white text-stone-600 border border-sand-200 hover:bg-sand-50'
              }`}
            >
              <KeyRound className="w-4 h-4" />
              <span>Véhicules de particuliers</span>
              {pendingListings > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-amber-500 text-ink-950 text-[10px] font-bold">
                  {pendingListings} à valider
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('properties')}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center gap-2 ${
                activeTab === 'properties'
                  ? 'bg-petrol-900 text-white shadow-xs'
                  : 'bg-white text-stone-600 border border-sand-200 hover:bg-sand-50'
              }`}
            >
              <Building2 className="w-4 h-4" />
              <span>Immobilier</span>
            </button>
          </div>

          {activeTab === 'fleet' && managedBySheet ? (
            <button
              onClick={handleSheetSync}
              disabled={sheetSyncing}
              className="max-sm:min-h-11 max-sm:justify-center px-4 py-2 rounded-xl bg-terracotta-600 hover:bg-terracotta-700 disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-2 shadow-sm transition-all cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${sheetSyncing ? 'animate-spin' : ''}`} />
              <span>{sheetSyncing ? 'Synchronisation…' : 'Relire la feuille maintenant'}</span>
            </button>
          ) : activeTab === 'fleet' ? (
            <div className="flex items-center gap-2">
              <button
                onClick={handleResetWithPrompt}
                aria-label="Flotte par défaut"
                className="max-sm:min-h-11 px-3 py-2 rounded-xl border border-sand-300 bg-white hover:bg-sand-50 text-stone-600 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Restaurer la liste d'origine"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Flotte par défaut</span>
              </button>

              <button
                onClick={onOpenAddCar}
                className="max-sm:min-h-11 max-sm:justify-center px-4 py-2 rounded-xl bg-terracotta-600 hover:bg-terracotta-700 text-white text-xs font-semibold flex items-center gap-2 shadow-sm transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Ajouter un véhicule</span>
              </button>
            </div>
          ) : activeTab === 'planning' || activeTab === 'reviews' || activeTab === 'listings' || activeTab === 'properties' || activeTab === 'accounting' ? null : (
            <div className="text-xs text-stone-500 font-medium bg-sand-200/80 px-3 py-1.5 rounded-lg">
              {filteredBookings.length} formulaire{filteredBookings.length > 1 ? 's' : ''} affiché{filteredBookings.length > 1 ? 's' : ''}
            </div>
          )}
        </div>

        {/* TAB 1: FLEET MANAGEMENT */}
        {activeTab === 'fleet' && (
          <div className="space-y-4">

            {managedBySheet && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 p-4 rounded-2xl text-xs space-y-1.5">
                <div className="flex items-center gap-2 font-semibold">
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Catalogue géré depuis Google Sheets</span>
                </div>
                <p>
                  Ajoute, modifie ou retire les véhicules dans la feuille : le site la relit
                  {sheetStatus ? ` toutes les ${sheetStatus.intervalMinutes} min` : ' automatiquement'}. Les changements faits ici seraient refusés, sauf les photos : le bouton « Photo » fonctionne.
                </p>
                {sheetStatus && (
                  <p>
                    Dernière lecture réussie : <strong>{formatTime(sheetStatus.lastSuccessAt)}</strong> · {sheetStatus.vehicles} véhicule(s) publiés
                    {sheetStatus.skipped.length > 0 && ` · ${sheetStatus.skipped.length} ligne(s) ignorée(s)`}
                  </p>
                )}
                {sheetStatus?.lastError && (
                  <p className="text-red-700 font-semibold">
                    Dernière lecture en échec ({sheetStatus.lastError}) : le catalogue précédent reste affiché.
                  </p>
                )}
                {sheetStatus && sheetStatus.skipped.length > 0 && (
                  <details>
                    <summary className="cursor-pointer font-semibold">Voir les lignes ignorées</summary>
                    <ul className="mt-1 max-h-48 overflow-auto list-disc pl-5">
                      {sheetStatus.skipped.map((s) => (
                        <li key={`${s.line}-${s.name}`}>
                          Ligne {s.line} « {s.name} » : {s.reason}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
            )}
            
            {/* Filter toolbar inside admin */}
            <div className="bg-white p-4 rounded-2xl border border-sand-200 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-2xs">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filtrer par nom, marque..."
                  value={searchCarQuery}
                  onChange={(e) => setSearchCarQuery(e.target.value)}
                  className="w-full max-sm:h-11 pl-9 pr-3 py-2 rounded-xl border border-sand-300 text-xs bg-sand-50/50 focus:outline-hidden"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                {/* GTA Brand Filter */}
                <select
                  value={brandFilter}
                  onChange={(e) => setBrandFilter(e.target.value)}
                  className="w-full min-w-0 max-sm:h-11 sm:w-auto py-2 px-3 rounded-xl border border-sand-300 text-xs bg-sand-50/50 font-semibold cursor-pointer"
                >
                  <option value="Toutes">🏎️ Toutes marques GTA</option>
                  {Array.from(new Set(cars.map((c) => (c.brand || '').trim()).filter(Boolean)))
                    .sort((x, y) => x.localeCompare(y, 'fr'))
                    .map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                </select>

                {/* Category Filter */}
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-full min-w-0 max-sm:h-11 sm:w-auto py-2 px-3 rounded-xl border border-sand-300 text-xs bg-sand-50/50 cursor-pointer"
                >
                  <option value="Toutes">Toutes catégories</option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Cars List Table */}
            <div className="bg-white rounded-2xl border border-sand-200 overflow-hidden shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse m-cards">
                  <thead>
                    <tr className="bg-sand-50 border-b border-sand-200 text-stone-500 font-semibold uppercase tracking-wider text-[10px]">
                      <th className="p-3.5">Véhicule</th>
                      <th className="p-3.5">Catégorie</th>
                      <th className="p-3.5">Config GTA (1 à 5)</th>
                      <th className="p-3.5">Tarif / jour</th>
                      <th className="p-3.5">Caution</th>
                      <th className="p-3.5">Statut</th>
                      <th className="p-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand-100 text-stone-700">
                    {filteredCars.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="m-full p-8 text-center text-stone-500">
                          Aucun véhicule ne correspond aux critères de recherche.
                        </td>
                      </tr>
                    ) : (
                      filteredCars.map((car) => (
                        <tr key={car.id} className="hover:bg-sand-50/60 transition-colors">
                          <td className="m-full p-3.5">
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => setPhotoCar(car)}
                                className="group relative shrink-0 cursor-pointer rounded-lg"
                                title="Changer la photo"
                                aria-label={`Changer la photo de ${car.name}`}
                              >
                                <img
                                  src={car.image}
                                  alt=""
                                  className="w-16 h-11 object-cover rounded-lg border border-sand-200"
                                />
                                <span className="absolute bottom-0.5 right-0.5 p-0.5 rounded bg-petrol-950/85 text-white group-hover:bg-terracotta-600">
                                  <Camera className="w-3 h-3" />
                                </span>
                              </button>
                              <div>
                                <strong className="font-bold text-petrol-950 text-xs block font-serif">
                                  {car.name}
                                </strong>
                                <span className="text-[11px] text-stone-500">{car.brand} • {car.model}</span>
                                {car.tag && (
                                  <span className="inline-block px-1.5 py-0.2 rounded text-[9px] font-bold bg-sand-200 text-stone-700 ml-1">
                                    {car.tag}
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>

                          <td data-label="Catégorie" className="p-3.5">
                            <span className="font-medium text-stone-800 block">{car.category}</span>
                            {car.collection && (
                              <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-petrol-900/10 text-petrol-900">
                                {car.collection}
                              </span>
                            )}
                          </td>

                          <td data-label="Préparation" className="p-3.5">
                            <div className="flex items-center gap-1 text-[10px] font-mono font-bold">
                              <span className="px-1.5 py-0.5 rounded bg-terracotta-100 text-terracotta-800" title="Moteur EMS">
                                M:{car.tuning?.engineLevel || 3}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800" title="Transmission">
                                T:{car.tuning?.transmissionLevel || 3}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800" title="Freins">
                                F:{car.tuning?.brakesLevel || 3}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800" title="Suspension">
                                S:{car.tuning?.suspensionLevel || 3}
                              </span>
                            </div>
                            <span className="text-[10px] text-stone-400 block mt-0.5">
                              {car.tuning?.turbo ? '⚡ Turbo inclus' : 'Sans turbo'}
                            </span>
                          </td>

                          <td data-label="Tarif" className="p-3.5">
                            <div className="font-bold text-petrol-950 font-serif text-sm">
                              {car.pricePerDay} $
                            </div>
                            <span className="text-[10px] text-stone-400">/ jour</span>
                          </td>

                          <td data-label="Caution" className="p-3.5 font-medium text-stone-600">
                            {car.depositAmount} $
                          </td>

                          <td data-label="Statut" className="p-3.5">
                            <button
                              onClick={() => onToggleCarAvailability(car.id)}
                              className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-colors cursor-pointer flex items-center gap-1 ${
                                car.available
                                  ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                  : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                              }`}
                              title="Cliquez pour changer le statut"
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${car.available ? 'bg-emerald-600' : 'bg-amber-600'}`}></span>
                              <span>{car.available ? 'Disponible' : 'En révision'}</span>
                            </button>
                          </td>

                          <td className="p-3.5 text-right m-full m-actions">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => onViewCarDetails(car)}
                                className="p-1.5 rounded-lg border border-sand-300 text-stone-600 hover:bg-sand-100 hover:text-petrol-950 transition-colors cursor-pointer"
                                title="Voir la fiche détaillée"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>

                              <button
                                onClick={() => setPhotoCar(car)}
                                className="px-2 py-1.5 inline-flex items-center gap-1 rounded-lg border border-sand-300 text-[11px] font-semibold text-stone-700 hover:bg-sand-100 hover:text-petrol-950 transition-colors cursor-pointer"
                                title="Changer la photo"
                              >
                                <Camera className="w-3.5 h-3.5" /> Photo
                              </button>

                              <button
                                onClick={() => onOpenEditCar(car)}
                                className="p-1.5 rounded-lg border border-amber-200 text-amber-700 hover:bg-amber-50 hover:border-amber-400 transition-colors cursor-pointer"
                                title="Modifier ce véhicule"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>

                              <button
                                onClick={() => handleDeleteWithPrompt(car)}
                                className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 hover:border-rose-400 transition-colors cursor-pointer"
                                title="Retirer ce véhicule de la flotte"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {photoCar && (
          <CarPhotoModal car={photoCar} onClose={() => setPhotoCar(null)} onSaved={(next) => onFleetCarsChanged?.(next)} />
        )}

        {/* TAB 2: BOOKINGS MANAGEMENT (FORMULAIRES REMPLIS PAR LES CLIENTS) */}
        {activeTab === 'bookings' && (
          <div className="space-y-4">
            <AdminAlertsBar onError={onAdminError} />

            {/* Filter toolbar for bookings */}
            <div className="bg-white p-4 rounded-2xl border border-sand-200 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-2xs">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Rechercher par référence, nom client, radio..."
                  value={searchBookingQuery}
                  onChange={(e) => setSearchBookingQuery(e.target.value)}
                  className="w-full max-sm:h-11 pl-9 pr-3 py-2 rounded-xl border border-sand-300 text-xs bg-sand-50/50 focus:outline-hidden"
                />
              </div>

              {/* Status filter buttons */}
              <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
                {[
                  { id: 'toutes', label: 'Toutes' },
                  { id: 'en_attente', label: 'En attente' },
                  { id: 'confirmée', label: 'Validées' },
                  { id: 'clés_remises', label: 'Clés remises' },
                  { id: 'annulée', label: 'Annulées' }
                ].map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setBookingStatusFilter(s.id)}
                    className={`max-sm:min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      bookingStatusFilter === s.id
                        ? 'bg-petrol-900 text-white'
                        : 'bg-sand-100 text-stone-600 hover:bg-sand-200'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Bookings Table */}
            <div className="bg-white rounded-2xl border border-sand-200 overflow-hidden shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse m-cards">
                  <thead>
                    <tr className="bg-sand-50 border-b border-sand-200 text-stone-500 font-semibold uppercase tracking-wider text-[10px]">
                      <th className="p-3.5">Réf & Reçu le</th>
                      <th className="p-3.5">Conducteur (client)</th>
                      <th className="p-3.5">Véhicule & Config GTA</th>
                      <th className="p-3.5">Prise en charge</th>
                      <th className="p-3.5">Paiement sur place</th>
                      <th className="p-3.5">État du dossier</th>
                      <th className="p-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand-100 text-stone-700">
                    {filteredBookings.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="m-full p-10 text-center text-stone-500">
                          <FileText className="w-8 h-8 text-stone-400 mx-auto mb-2" />
                          <p className="font-semibold text-stone-700 text-sm">Aucun formulaire de réservation trouvé</p>
                          <p className="text-xs text-stone-400 mt-0.5">
                            Les réservations envoyées par les clients via le site apparaîtront directement ici.
                          </p>
                        </td>
                      </tr>
                    ) : (
                      filteredBookings.map((booking) => (
                        <tr 
                          key={booking.id} 
                          className={`hover:bg-sand-50/80 transition-colors ${
                            booking.status === 'en_attente' ? 'bg-amber-50/30' : ''
                          }`}
                        >
                          <td data-label="Référence" className="p-3.5">
                            <span className="font-mono font-bold text-petrol-950 block">
                              {booking.id}
                            </span>
                            <span className="text-[10px] text-stone-400">
                              {new Date(booking.createdAt).toLocaleDateString('fr-FR')} {new Date(booking.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </td>

                          <td data-label="Client" className="p-3.5">
                            <strong className="text-petrol-950 block text-xs font-serif">
                              {booking.driver.civility} {booking.driver.firstName} {booking.driver.lastName}
                            </strong>
                            <div className="text-[11px] text-terracotta-700 font-mono flex items-center gap-1">
                              <Phone className="w-3 h-3" />
                              <span>{booking.driver.phone || 'Non renseigné'}</span>
                            </div>
                            {booking.discord && (
                              <div className="text-[11px] text-stone-600">Discord : @{booking.discord.username}</div>
                            )}
                            <div className="text-[10px] text-stone-400">
                              ID/Permis : {booking.driver.licenseNumber}
                            </div>
                            {booking.driver.specialRequests && (
                              <span className="inline-flex items-center gap-1 text-[9px] font-bold text-amber-800 bg-amber-100 px-1.5 py-0.2 rounded mt-0.5">
                                <MessageSquare className="w-2.5 h-2.5" /> Note client
                              </span>
                            )}
                          </td>

                          <td className="m-full p-3.5">
                            <div className="flex items-center gap-2.5">
                              <img
                                src={booking.car.image}
                                alt={booking.car.name}
                                className="w-12 h-8 object-cover rounded border border-sand-200 shrink-0"
                              />
                              <div>
                                <strong className="font-bold text-petrol-950 text-xs">{booking.car.name}</strong>
                                <div className="text-[10px] font-mono text-stone-500">
                                  M:{booking.car.tuning?.engineLevel || 3} • T:{booking.car.tuning?.transmissionLevel || 3} • F:{booking.car.tuning?.brakesLevel || 3} • S:{booking.car.tuning?.suspensionLevel || 3}
                                </div>
                                <span className="text-[10px] text-stone-400">{bookingDurationLabel(booking)}</span>
                              </div>
                            </div>
                          </td>

                          <td data-label="Prise en charge" className="p-3.5">
                            <div className="font-semibold text-stone-800 text-[11px]">{locationLabel(booking.pickupAgency)}</div>
                            <div className="text-[11px] text-stone-500">Du {booking.pickupDate} au {booking.returnDate}</div>
                          </td>

                          <td data-label="À payer sur place" className="p-3.5">
                            <div className="font-bold text-petrol-950 font-serif text-sm">
                              {amountDue(booking)} $
                            </div>
                            {booking.discount && <div className="text-[11px] text-stone-500">Remise de {booking.discount} $ déduite</div>}
                            {booking.paidWith && <div className="text-[11px] text-stone-500">Payé par {PAYMENT_LABELS[booking.paidWith].toLowerCase()}</div>}
                          </td>

                          <td className="m-full p-3.5">
                            {getStatusBadge(booking.status)}
                            {lateLabel(booking) && <span className="block mt-1 text-[10px] font-bold text-rose-700">En retard de {lateLabel(booking)}</span>}
                            {Boolean(booking.overlaps?.length) && (
                              <span className="block mt-1 text-[10px] font-bold text-rose-700">Dates en double avec {booking.overlaps?.map((o) => o.id).join(', ')}</span>
                            )}
                          </td>

                          <td className="p-3.5 text-right m-full m-actions">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => setSelectedBookingId(booking.id)}
                                className="px-2.5 py-1.5 rounded-lg bg-petrol-900 hover:bg-petrol-800 text-white text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                                title="Voir le formulaire client complet"
                              >
                                <Eye className="w-3 h-3" />
                                <span>Inspecter</span>
                              </button>

                              <button
                                onClick={() => onViewBookingVoucher(booking)}
                                className="p-1.5 rounded-lg border border-sand-300 text-stone-700 hover:bg-sand-100 transition-colors cursor-pointer"
                                title="Voir le reçu (PDF)"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>

                              <button
                                onClick={() => {
                                  const ok = window.confirm(`Supprimer le dossier ${booking.id} ? Un dossier déjà payé ne peut pas être supprimé, seulement annulé.`);
                                  if (ok) onDeleteBooking(booking.id);
                                }}
                                className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                title="Supprimer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'planning' && (
          <AdminPlanningPanel
            cars={planningCars}
            bookings={bookings}
            onOpenBooking={(b) => setSelectedBookingId(b.id)}
            onError={onAdminError}
          />
        )}

        {activeTab === 'listings' && (
          <AdminListingsPanel
            data={listings}
            categories={categories}
            collections={collections}
            onChanged={(res) => {
              setListings((prev) => prev && { ...prev, listings: res.listings });
              onExternalCarsChanged?.(res.externalCars);
            }}
            onError={onAdminError}
          />
        )}

        {activeTab === 'properties' && <AdminPropertiesPanel onChanged={onPropertiesChanged} onError={onAdminError} />}

        {activeTab === 'accounting' && (
          <AdminAccountingPanel
            data={accounting}
            failed={accountingFailed}
            bookings={bookings}
            onChange={(d) => {
              setAccounting(d);
              onBookingsChanged?.(); // paiement, remise et caution s'affichent aussi sur le dossier et le reçu
            }}
            onOpenBooking={(b) => setSelectedBookingId(b.id)}
            onError={onAdminError}
          />
        )}

        {activeTab === 'reviews' && <AdminReviewsPanel onChanged={onReviewsChanged} onError={onAdminError} />}

        {/* TAB 3: CATEGORIES & COLLECTIONS MANAGEMENT */}
        {activeTab === 'categories' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Catégories Panel */}
            <div className="bg-white rounded-2xl border border-sand-200 p-4 sm:p-6 shadow-2xs space-y-4">
              <div className="flex items-center justify-between border-b border-sand-200 pb-3">
                <div className="flex items-center gap-2">
                  <Tag className="w-5 h-5 text-terracotta-600" />
                  <div>
                    <h3 className="font-serif font-bold text-base text-petrol-950">Catégories de véhicules</h3>
                    <p className="text-[11px] text-stone-500">Ajoutez, renommez ou supprimez des catégories</p>
                  </div>
                </div>
                <span className="text-xs font-bold bg-sand-100 text-petrol-950 px-2.5 py-1 rounded-full">
                  {categories.length}
                </span>
              </div>

              {/* Add Category Form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const trimmed = newCategoryName.trim();
                  if (!trimmed) return;
                  onAddCategory(trimmed);
                  setNewCategoryName('');
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Nouvelle catégorie (ex: Drift & Rallye)..."
                  className="flex-1 min-w-0 p-2.5 rounded-xl border border-sand-300 text-xs bg-sand-50/50 focus:outline-hidden focus:border-terracotta-500"
                />
                <button
                  type="submit"
                  className="max-sm:min-h-11 max-sm:justify-center px-4 py-2 rounded-xl bg-terracotta-600 hover:bg-terracotta-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Ajouter</span>
                </button>
              </form>

              {/* Categories List */}
              <div className="divide-y divide-sand-200 border border-sand-200 rounded-xl overflow-hidden">
                {categories.map((cat) => {
                  const count = cars.filter((c) => c.category === cat).length;
                  const isEditingThis = editingCategory === cat;

                  return (
                    <div key={cat} className="p-3 bg-white hover:bg-sand-50/60 flex items-center justify-between gap-2 text-xs">
                      {isEditingThis ? (
                        <div className="flex items-center gap-2 flex-1">
                          <input
                            type="text"
                            value={editingCategoryValue}
                            onChange={(e) => setEditingCategoryValue(e.target.value)}
                            className="flex-1 min-w-0 p-1.5 rounded-lg border border-terracotta-400 text-xs bg-white focus:outline-hidden"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (editingCategoryValue.trim()) {
                                onRenameCategory(cat, editingCategoryValue.trim());
                              }
                              setEditingCategory(null);
                            }}
                            className="max-sm:p-3 p-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                            title="Valider"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingCategory(null)}
                            className="max-sm:p-3 p-1.5 rounded-lg border border-sand-300 text-stone-600 hover:bg-sand-100 cursor-pointer"
                            title="Annuler"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-petrol-950">{cat}</span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-sand-100 text-stone-600">
                              {count} véhicule{count > 1 ? 's' : ''}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCategory(cat);
                                setEditingCategoryValue(cat);
                              }}
                              className="max-sm:p-3 p-1.5 rounded-lg border border-amber-200 text-amber-700 hover:bg-amber-50 cursor-pointer"
                              title="Renommer la catégorie"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (categories.length <= 1) {
                                  alert('Vous devez conserver au moins une catégorie.');
                                  return;
                                }
                                const ok = window.confirm(`Supprimer la catégorie "${cat}" ?`);
                                if (ok) onDeleteCategory(cat);
                              }}
                              className="max-sm:p-3 p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                              title="Supprimer la catégorie"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Collections Panel */}
            <div className="bg-white rounded-2xl border border-sand-200 p-4 sm:p-6 shadow-2xs space-y-4">
              <div className="flex items-center justify-between border-b border-sand-200 pb-3">
                <div className="flex items-center gap-2">
                  <Layers className="w-5 h-5 text-terracotta-600" />
                  <div>
                    <h3 className="font-serif font-bold text-base text-petrol-950">Collections B & W</h3>
                    <p className="text-[11px] text-stone-500">Ajoutez, renommez ou supprimez des collections</p>
                  </div>
                </div>
                <span className="text-xs font-bold bg-sand-100 text-petrol-950 px-2.5 py-1 rounded-full">
                  {collections.length}
                </span>
              </div>

              {/* Add Collection Form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const trimmed = newCollectionName.trim();
                  if (!trimmed) return;
                  onAddCollection(trimmed);
                  setNewCollectionName('');
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={newCollectionName}
                  onChange={(e) => setNewCollectionName(e.target.value)}
                  placeholder="Nouvelle collection (ex: Édition Vinewood)..."
                  className="flex-1 min-w-0 p-2.5 rounded-xl border border-sand-300 text-xs bg-sand-50/50 focus:outline-hidden focus:border-terracotta-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-petrol-900 hover:bg-petrol-800 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Ajouter</span>
                </button>
              </form>

              {/* Collections List */}
              <div className="divide-y divide-sand-200 border border-sand-200 rounded-xl overflow-hidden">
                {collections.map((col) => {
                  const count = cars.filter((c) => c.collection === col).length;
                  const isEditingThis = editingCollection === col;

                  return (
                    <div key={col} className="p-3 bg-white hover:bg-sand-50/60 flex items-center justify-between gap-2 text-xs">
                      {isEditingThis ? (
                        <div className="flex items-center gap-2 flex-1">
                          <input
                            type="text"
                            value={editingCollectionValue}
                            onChange={(e) => setEditingCollectionValue(e.target.value)}
                            className="flex-1 min-w-0 p-1.5 rounded-lg border border-terracotta-400 text-xs bg-white focus:outline-hidden"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (editingCollectionValue.trim()) {
                                onRenameCollection(col, editingCollectionValue.trim());
                              }
                              setEditingCollection(null);
                            }}
                            className="max-sm:p-3 p-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                            title="Valider"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingCollection(null)}
                            className="max-sm:p-3 p-1.5 rounded-lg border border-sand-300 text-stone-600 hover:bg-sand-100 cursor-pointer"
                            title="Annuler"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-petrol-950">{col}</span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-sand-100 text-stone-600">
                              {count} véhicule{count > 1 ? 's' : ''}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCollection(col);
                                setEditingCollectionValue(col);
                              }}
                              className="max-sm:p-3 p-1.5 rounded-lg border border-amber-200 text-amber-700 hover:bg-amber-50 cursor-pointer"
                              title="Renommer la collection"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const ok = window.confirm(`Supprimer la collection "${col}" ?`);
                                if (ok) onDeleteCollection(col);
                              }}
                              className="max-sm:p-3 p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                              title="Supprimer la collection"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

          </div>
        )}

      </main>

      {/* Complete Booking Form Detail Modal */}
      {selectedBookingForModal && (
        <AdminBookingDetailModal
          booking={selectedBookingForModal}
          contractBookings={contractBookings(selectedBookingForModal, bookings)}
          onSelectBooking={setSelectedBookingId}
          onClose={() => setSelectedBookingId(null)}
          onUpdateStatus={onUpdateBookingStatus}
          onExtend={onExtendBooking}
          onMove={onMoveBooking}
          onDeleteBooking={(id) => {
            onDeleteBooking(id);
            setSelectedBookingId(null);
          }}
          onEraseClient={onEraseClient}
          onPrintVoucher={(b) => {
            setSelectedBookingId(null);
            onViewBookingVoucher(b);
          }}
        />
      )}

    </div>
  );
};
