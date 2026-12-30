import { Logo } from './ui/Logo';
import { useBackToClose } from '../utils/useBackToClose';
import { useDialog } from '../utils/useDialog';
import React, { useState } from 'react';
import type { ClientSession } from '../api';
import { Booking, ReviewInput, BOOKING_STATUS_LABELS } from '../types';
import { DiscordAccount } from './DiscordAccount';
import { ReviewForm } from './ReviewForm';
import { amountDue, dollars } from '../utils/accounting';
import { locationLabel } from '../data/agencies';
import { 
  X, 
  FileCheck, 
  Calendar, 
  MapPin, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  FileText, 
  ArrowRight,
  ShieldCheck,
  RotateCcw
} from 'lucide-react';

interface ManageBookingModalProps {
  bookings: Booking[];
  discord: ClientSession | null;
  onDiscordLogin: () => void;
  onDiscordLogout: () => void;
  onClose: () => void;
  onClaimBooking: (bookingId: string, email: string) => Promise<Booking>;
  onCancelBooking: (booking: Booking) => Promise<Booking>;
  onViewVoucher: (booking: Booking) => void;
  onSubmitReview: (booking: Booking, review: ReviewInput) => Promise<Booking>;
}

export const ManageBookingModal: React.FC<ManageBookingModalProps> = ({
  bookings,
  discord,
  onDiscordLogin,
  onDiscordLogout,
  onClose,
  onClaimBooking,
  onCancelBooking,
  onViewVoucher,
  onSubmitReview
}) => {
  useBackToClose(true, onClose);
  const dialog = useDialog(true, 'Mes réservations', onClose);
  const [searchRef, setSearchRef] = useState('');
  const [searchEmail, setSearchEmail] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [chosenBooking, setSelectedBooking] = useState<Booking | null>(null);
  const selectedBooking = discord?.user ? chosenBooking ?? bookings[0] ?? null : null;
  const [cancelSuccessId, setCancelSuccessId] = useState<string | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchRef.trim() || !searchEmail.trim()) {
      setActionError('Indiquez la référence du dossier et l’email du conducteur.');
      return;
    }
    setIsSearching(true);
    setActionError(null);
    try {
      const found = await onClaimBooking(searchRef.trim(), searchEmail.trim());
      setSelectedBooking(found);
      setCancelSuccessId(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Recherche impossible.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleCancel = async (booking: Booking) => {
    const confirm = window.confirm(
      `Êtes-vous sûr de vouloir annuler gratuitement votre réservation ${booking.id} (${booking.car.name}) ?\n\nPuisque vous n'avez rien payé en ligne, aucun montant n'est retenu.`
    );
    if (!confirm) return;
    setActionError(null);
    try {
      const updated = await onCancelBooking(booking);
      setCancelSuccessId(updated.id);
      setSelectedBooking(updated);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Annulation impossible.');
    }
  };


  return (
    <div {...dialog} className="outline-none fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-xs overflow-y-auto m-overlay">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-sand-300 overflow-hidden my-6 m-panel">
        
        {/* Header */}
        <div className="bg-petrol-950 text-white p-4 sm:p-6 relative">
          <button
            onClick={onClose}
            aria-label="Fermer"
            className="absolute top-3 right-3 sm:top-5 sm:right-5 m-close w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="sm:flex sm:items-start sm:gap-5 sm:pr-12">
            <Logo className="shrink-0 max-sm:h-10! max-sm:mb-3" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <FileCheck className="w-4 h-4 text-terracotta-400" />
                <span className="text-xs font-semibold uppercase tracking-wider text-sand-300">
                  Espace Réservation Client
                </span>
              </div>
              <h2 className="pr-10 sm:pr-0 text-xl sm:text-2xl font-serif font-bold text-sand-50">
                Retrouver ou gérer votre dossier
              </h2>
              <p className="text-sand-300 text-xs mt-0.5">
                Consultez votre reçu, annulez sans frais ou notez une location terminée.
              </p>
            </div>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 max-h-[60vh] overflow-y-auto space-y-4 m-body m-read">
          
          <DiscordAccount
            session={discord}
            invite="Connectez-vous avec Discord pour voir et gérer vos réservations. Celles faites par email sur cet appareil seront ajoutées à votre compte."
            onLogin={onDiscordLogin}
            onLogout={onDiscordLogout}
          />

          {actionError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">
              {actionError}
            </div>
          )}

          {cancelSuccessId && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-rose-600 shrink-0" />
              <span>La réservation {cancelSuccessId} a été annulée avec succès sans aucun frais ni pénalité.</span>
            </div>
          )}

          {!discord?.user ? null : bookings.length === 0 ? (
            <div className="text-center py-10 bg-sand-50 rounded-2xl border border-sand-200 p-6">
              <FileCheck className="w-10 h-10 text-stone-400 mx-auto mb-2" />
              <h3 className="font-bold text-petrol-950 text-sm">Aucune réservation active enregistrée</h3>
              <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto">
                Aucune réservation sur votre compte Discord. Choisissez un modèle dans la flotte pour réserver à 0 $.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              
              {/* Selector if multiple bookings exist */}
              {bookings.length > 1 && (
                <div>
                  <label className="text-[11px] font-semibold text-stone-500 block mb-1">
                    Sélectionner parmi vos réservations ({bookings.length}) :
                  </label>
                  <div className="flex gap-2 overflow-x-auto pb-2">
                    {bookings.map(b => (
                      <button
                        key={b.id}
                        onClick={() => setSelectedBooking(b)}
                        className={`max-sm:min-h-10 px-3 py-1.5 rounded-lg text-xs font-mono font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                          selectedBooking?.id === b.id
                            ? 'bg-petrol-900 text-white'
                            : 'bg-sand-100 text-stone-700 hover:bg-sand-200'
                        }`}
                      >
                        {b.id} ({b.car.name})
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {selectedBooking && (
                <div className="bg-sand-50 rounded-2xl border border-sand-200 p-4 sm:p-5 space-y-4">
                  {/* Status header */}
                  <div className="flex items-center justify-between pb-3 border-b border-sand-200">
                    <div>
                      <span className="text-xs text-stone-500">Référence dossier :</span>
                      <div className="text-sm font-mono font-bold text-petrol-950">
                        {selectedBooking.id}
                      </div>
                    </div>

                    <div>
                      {selectedBooking.status === 'annulée' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
                          <XCircle className="w-3.5 h-3.5 text-rose-600" />
                          {BOOKING_STATUS_LABELS[selectedBooking.status]}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          {BOOKING_STATUS_LABELS[selectedBooking.status] ?? selectedBooking.status}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Vehicle snippet */}
                  <div className="flex items-center gap-3">
                    <img
                      src={selectedBooking.car.image}
                      alt={selectedBooking.car.name}
                      className="w-20 h-14 object-cover rounded-xl"
                    />
                    <div className="text-xs">
                      <h4 className="font-bold text-petrol-950 text-sm">{selectedBooking.car.name}</h4>
                      <div className="text-stone-500">{selectedBooking.car.brand} • {selectedBooking.car.fuelType}</div>
                      <div className="text-[10px] text-terracotta-800 font-mono font-bold">
                        Config GTA : Moteur Nv.{selectedBooking.car.tuning?.engineLevel || 3} • Trans. Nv.{selectedBooking.car.tuning?.transmissionLevel || 3} • Freins Nv.{selectedBooking.car.tuning?.brakesLevel || 3} • Susp. Nv.{selectedBooking.car.tuning?.suspensionLevel || 3}
                      </div>
                      <div className="text-stone-600 mt-0.5">
                        Conducteur : {selectedBooking.driver.civility} {selectedBooking.driver.firstName} {selectedBooking.driver.lastName}
                      </div>
                    </div>
                  </div>

                  {/* Schedule */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-white p-3 rounded-xl border border-sand-200">
                    <div>
                      <span className="text-stone-500 block text-[11px]">Prise en charge</span>
                      <strong className="text-petrol-950">{locationLabel(selectedBooking.pickupAgency)}</strong>
                      <div className="text-stone-600 text-[11px] mt-0.5">
                        {selectedBooking.pickupDate} à {selectedBooking.pickupTime}
                      </div>
                    </div>
                    <div>
                      <span className="text-stone-500 block text-[11px]">Restitution</span>
                      <strong className="text-petrol-950">{locationLabel(selectedBooking.returnAgency)}</strong>
                      <div className="text-stone-600 text-[11px] mt-0.5">
                        {selectedBooking.returnDate} à {selectedBooking.returnTime}
                      </div>
                      {selectedBooking.originalReturn && (
                        <div className="text-emerald-700 text-[11px] font-semibold mt-0.5">Location prolongée sans supplément</div>
                      )}
                    </div>
                  </div>

                  {/* Financial Recap */}
                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="text-stone-600">Montant à régler sur place :</span>
                    <span className="font-bold text-petrol-950 text-sm text-right">
                      {dollars(amountDue(selectedBooking))}
                      {selectedBooking.discount && <span className="block text-xs font-normal text-stone-600">Remise de {dollars(selectedBooking.discount)} déduite</span>}
                    </span>
                  </div>

                  {selectedBooking.status === 'terminée' && (
                    <ReviewForm
                      key={selectedBooking.id}
                      booking={selectedBooking}
                      onSubmit={async (review) => setSelectedBooking(await onSubmitReview(selectedBooking, review))}
                    />
                  )}

                  {/* Actions on this booking */}
                  <div className="pt-3 border-t border-sand-200 flex flex-wrap items-center justify-between gap-2">
                    <button
                      onClick={() => {
                        onClose();
                        onViewVoucher(selectedBooking);
                      }}
                      className="max-sm:w-full max-sm:min-h-11 max-sm:justify-center px-3.5 py-2 rounded-xl bg-petrol-900 text-white text-xs font-semibold hover:bg-petrol-800 transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 text-terracotta-400" />
                      <span>{selectedBooking.contract ? 'Voir le reçu et le contrat' : 'Voir le reçu (PDF)'}</span>
                    </button>

                    {(selectedBooking.status === 'confirmée' || selectedBooking.status === 'en_attente') && (
                      <button
                        onClick={() => handleCancel(selectedBooking)}
                        className="max-sm:w-full max-sm:min-h-11 max-sm:justify-center px-3.5 py-2 rounded-xl border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Annuler sans frais</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

            </div>
          )}

          {discord?.user && (
            <details className="text-xs text-stone-700">
              <summary className="py-2 font-semibold cursor-pointer">Ajouter une réservation faite par email</summary>
              <form onSubmit={handleSearch} className="mt-2 flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  aria-label="Référence du dossier"
                  placeholder="Ex : BW-2026-K7Q2MX"
                  value={searchRef}
                  onChange={(e) => setSearchRef(e.target.value)}
                  className="sm:flex-1 max-sm:h-11 px-3 py-2 rounded-xl border border-sand-300 bg-white"
                />
                <input
                  type="text"
                  aria-label="Email du conducteur"
                  placeholder="Email donné à la réservation"
                  value={searchEmail}
                  onChange={(e) => setSearchEmail(e.target.value)}
                  className="sm:flex-1 max-sm:h-11 px-3 py-2 rounded-xl border border-sand-300 bg-white"
                />
                <button
                  type="submit"
                  disabled={isSearching}
                  className="max-sm:h-11 px-4 py-2 rounded-xl bg-petrol-900 hover:bg-petrol-800 text-white font-semibold transition-colors cursor-pointer"
                >
                  {isSearching ? 'Ajout…' : 'Ajouter'}
                </button>
              </form>
            </details>
          )}

          {discord?.user && (
            <p className="text-xs text-stone-700">
              <a href="/api/public/my-data" download className="inline-block py-2 font-semibold underline hover:text-petrol-950">
                Télécharger mes données
              </a>
            </p>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 bg-sand-50 border-t border-sand-200 text-right">
          <button
            onClick={onClose}
            className="max-sm:w-full max-sm:min-h-11 px-5 py-2 rounded-xl bg-stone-200 text-stone-700 text-xs font-semibold hover:bg-stone-300 cursor-pointer"
          >
            Fermer
          </button>
        </div>

      </div>
    </div>
  );
};
