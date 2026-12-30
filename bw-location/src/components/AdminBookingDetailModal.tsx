import { DiscordContact } from './DiscordAccount';
import { Logo } from './ui/Logo';
import { useBackToClose } from '../utils/useBackToClose';
import { useDialog } from '../utils/useDialog';
import React from 'react';
import { selectedOptionLabels } from '../data/rentalOptions';
import { bookingDurationLabel } from '../utils/pricing';
import { amountDue } from '../utils/accounting';
import { PAYMENT_LABELS } from '../utils/receipt';
import { Booking, BOOKING_STATUS_LABELS } from '../types';
import { formatWall, lateLabel, parisNow } from '../utils/availability';
import { locationLabel } from '../data/agencies';
import { ExtendBookingForm } from './ExtendBookingForm';
import { MoveBookingForm } from './MoveBookingForm';
import { GtaTuningBadge } from './GtaTuningBadge';
import { 
  X, 
  User, 
  Phone, 
  Mail, 
  Calendar, 
  MapPin, 
  CheckCircle2, 
  Clock, 
  Trash2, 
  XCircle, 
  Sparkles,
  FileText,
  ShieldCheck,
  Car as CarIcon,
  MessageSquare
} from 'lucide-react';

interface AdminBookingDetailModalProps {
  booking: Booking | null;
  contractBookings: Booking[]; // dossiers de la même demande, celui-ci compris
  onSelectBooking: (bookingId: string) => void;
  onClose: () => void;
  onUpdateStatus: (bookingId: string, newStatus: Booking['status']) => void;
  onExtend: (bookingId: string, returnDate: string, returnTime: string) => Promise<boolean>;
  onMove: (bookingId: string, pickupDate: string, pickupTime: string) => Promise<boolean>;
  onDeleteBooking: (bookingId: string) => void;
  onEraseClient: (bookingId: string) => void;
  onPrintVoucher: (booking: Booking) => void;
}

export const AdminBookingDetailModal: React.FC<AdminBookingDetailModalProps> = ({
  booking,
  contractBookings,
  onSelectBooking,
  onClose,
  onUpdateStatus,
  onExtend,
  onMove,
  onDeleteBooking,
  onEraseClient,
  onPrintVoucher
}) => {
  useBackToClose(booking !== null, onClose);
  const dialog = useDialog(booking !== null, `Dossier ${booking?.id ?? ''}`, onClose);

  if (!booking) return null;
  const late = lateLabel(booking);

  const pickupPassed = (booking.status === 'en_attente' || booking.status === 'confirmée') && `${booking.pickupDate}T${booking.pickupTime}` < parisNow();

  // Une fois les clés remises, plus d'annulation : le prix entier reste dû (le serveur la refuse aussi)
  const started = booking.status === 'clés_remises' || booking.status === 'terminée';

  const getStatusBadge = (status: Booking['status']) => {
    switch (status) {
      case 'en_attente':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
            <Clock className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
            Nouvelle demande reçue (En attente)
          </span>
        );
      case 'confirmée':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-sky-100 text-sky-800 border border-sky-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-sky-600" />
            Validée / Prête au retrait
          </span>
        );
      case 'clés_remises':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Véhicule en circulation (Clés remises)
          </span>
        );
      case 'terminée':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-stone-100 text-stone-700 border border-stone-200">
            Terminée / Restituée
          </span>
        );
      case 'annulée':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">
            <XCircle className="w-3.5 h-3.5 text-rose-600" />
            Dossier Annulé / Refusé
          </span>
        );
      default:
        return null;
    }
  };

  const handleErase = () => {
    const ok = window.confirm(
      `Effacer les données de ${booking.driver.firstName} ${booking.driver.lastName} ? Le nom, le téléphone, le permis et le compte Discord sont retirés de tous ses dossiers terminés ou annulés, et ses fiches de véhicule sont supprimées. Les montants restent en comptabilité. C’est définitif.`
    );
    if (ok) onEraseClient(booking.id);
  };

  const handleDelete = () => {
    const ok = window.confirm(`Supprimer définitivement la réservation ${booking.id} du registre ? Un dossier déjà payé ne peut pas être supprimé, seulement annulé.`);
    if (ok) {
      onDeleteBooking(booking.id);
      onClose();
    }
  };

  return (
    <div {...dialog} className="outline-none fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-xs overflow-y-auto m-overlay">
      <div className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-sand-300 overflow-hidden my-6 m-panel">
        
        {/* Header */}
        <div className="bg-petrol-950 text-white p-4 sm:p-6 flex items-start justify-between gap-4">
          <div className="sm:flex sm:items-start sm:gap-5 min-w-0">
            <Logo className="shrink-0 max-sm:h-10! max-sm:mb-2" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-terracotta-500 text-white">
                  DOSSIER CLIENT COMPLET
                </span>
                <span className="text-sand-400 text-xs font-mono">
                  Reçu le {new Date(booking.createdAt).toLocaleDateString('fr-FR')} à {new Date(booking.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl font-serif font-bold text-sand-50 flex items-center gap-2">
                <span>Réservation {booking.id}</span>
              </h2>
              <div className="mt-2">
                {getStatusBadge(booking.status)}
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Fermer"
            className="m-close w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-7 max-h-[70vh] overflow-y-auto space-y-4 sm:space-y-6 m-body m-read">
          
          {/* Quick Status Bar */}
          <div className="bg-sand-100/70 p-3.5 rounded-2xl border border-sand-200 flex flex-col sm:flex-row items-center justify-between gap-3">
            <span className="text-xs font-bold text-petrol-950">
              Modifier l'état du dossier :
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => onUpdateStatus(booking.id, 'en_attente')}
                className={`max-sm:min-h-11 max-sm:px-3 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  booking.status === 'en_attente' ? 'bg-amber-600 text-white' : 'bg-white border border-sand-300 text-stone-700 hover:bg-sand-50'
                }`}
              >
                En attente
              </button>
              <button
                onClick={() => onUpdateStatus(booking.id, 'confirmée')}
                className={`max-sm:min-h-11 max-sm:px-3 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  booking.status === 'confirmée' ? 'bg-sky-600 text-white' : 'bg-white border border-sand-300 text-stone-700 hover:bg-sand-50'
                }`}
              >
                Prête au retrait
              </button>
              <button
                onClick={() => onUpdateStatus(booking.id, 'clés_remises')}
                className={`max-sm:min-h-11 max-sm:px-3 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  booking.status === 'clés_remises' ? 'bg-emerald-600 text-white' : 'bg-white border border-sand-300 text-stone-700 hover:bg-sand-50'
                }`}
              >
                Clés remises
              </button>
              <button
                onClick={() => onUpdateStatus(booking.id, 'terminée')}
                className={`max-sm:min-h-11 max-sm:px-3 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  booking.status === 'terminée' ? 'bg-stone-700 text-white' : 'bg-white border border-sand-300 text-stone-700 hover:bg-sand-50'
                }`}
              >
                Restituée
              </button>
              {!started && (
                <button
                  onClick={() => onUpdateStatus(booking.id, 'annulée')}
                  className={`max-sm:min-h-11 max-sm:px-3 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    booking.status === 'annulée' ? 'bg-rose-600 text-white' : 'bg-white border border-sand-300 text-stone-700 hover:bg-sand-50'
                  }`}
                >
                  Annulée
                </button>
              )}
            </div>
          </div>

          {contractBookings.length > 1 && (
            <div className="p-4 rounded-2xl border border-sand-300 text-xs space-y-2">
              <p className="text-stone-700">
                <strong className="text-petrol-950">Demande de {contractBookings.length} véhicules</strong>, contrat {booking.contract?.id}. Chaque dossier se valide séparément.
              </p>
              <div className="flex flex-wrap gap-2">
                {contractBookings.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => onSelectBooking(b.id)}
                    aria-pressed={b.id === booking.id}
                    className={`max-sm:min-h-11 px-3 py-1.5 rounded-lg font-semibold cursor-pointer transition-colors ${
                      b.id === booking.id ? 'bg-petrol-900 text-white' : 'bg-sand-100 text-stone-700 hover:bg-sand-200'
                    }`}
                  >
                    {b.car.name} · {BOOKING_STATUS_LABELS[b.status]}
                  </button>
                ))}
              </div>
            </div>
          )}

          {late && (
            <p role="alert" className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-900">
              <strong>En retard de {late}.</strong> Le retour était prévu le {formatWall(`${booking.returnDate}T${booking.returnTime}`)}. Client : {booking.driver.phone || 'téléphone non renseigné'}.
            </p>
          )}

          {pickupPassed && <MoveBookingForm key={`depart-${booking.id}-${booking.pickupDate}-${booking.pickupTime}`} booking={booking} onMove={onMove} />}

          {(booking.status === 'confirmée' || booking.status === 'clés_remises') && (
            <ExtendBookingForm key={`${booking.id}-${booking.returnDate}-${booking.returnTime}`} booking={booking} onExtend={onExtend} />
          )}

          {Boolean(booking.overlaps?.length) && (
            <div role="alert" className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-1">
              <h3 className="font-bold text-sm">Même véhicule, mêmes dates</h3>
              {booking.overlaps?.map((o) => (
                <p key={o.id}>
                  {o.id} · {o.client} · du {formatWall(o.from)} au {formatWall(o.to)} · {BOOKING_STATUS_LABELS[o.status]}
                </p>
              ))}
            </div>
          )}

          {/* Section 1 : Client Info (Formulaire rempli par le client) */}
          <div className="bg-white rounded-2xl border border-sand-200 p-4 sm:p-5 shadow-2xs space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-petrol-950 font-serif flex items-center gap-2 border-b border-sand-100 pb-2">
              <User className="w-4 h-4 text-terracotta-600" />
              <span>Coordonnées du Client (Formulaire envoyé)</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-stone-400 block text-[11px]">Nom et prénom</span>
                <strong className="text-sm text-petrol-950 font-serif">
                  {booking.driver.civility} {booking.driver.firstName} {booking.driver.lastName}
                </strong>
              </div>

              <div>
                <span className="text-stone-400 block text-[11px]">Numéro Téléphone / Fréquence Radio</span>
                <strong className="text-sm text-terracotta-700 font-mono flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5" />
                  {booking.driver.phone || 'Non renseigné'}
                </strong>
              </div>

              <div>
                <span className="text-stone-400 block text-[11px]">{booking.discord ? 'Compte Discord vérifié' : 'Email'}</span>
                {booking.discord && <DiscordContact account={booking.discord} />}
                {booking.driver.email && (
                  <span className="text-stone-800 font-medium flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-stone-400" />
                    {booking.driver.email}
                  </span>
                )}
              </div>

              <div>
                <span className="text-stone-400 block text-[11px]">Numéro de Permis / ID Citoyen</span>
                <span className="font-mono font-bold text-petrol-950 bg-sand-100 px-2 py-0.5 rounded inline-block">
                  {booking.driver.licenseNumber}
                </span>
              </div>
            </div>

            {booking.driver.flightOrTrainNumber && (
              <div className="pt-2 text-xs text-stone-600 border-t border-sand-100">
                <span className="text-stone-400 text-[11px] block">Lieu de RDV / Numéro de Vol :</span>
                <strong className="text-petrol-950">{booking.driver.flightOrTrainNumber}</strong>
              </div>
            )}

            {booking.driver.specialRequests && (
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 mt-2">
                <span className="font-bold flex items-center gap-1.5 mb-0.5">
                  <MessageSquare className="w-3.5 h-3.5 text-amber-700" />
                  Message / Demande spéciale du client :
                </span>
                <p className="italic">« {booking.driver.specialRequests} »</p>
              </div>
            )}
          </div>

          {/* Section 2 : Véhicule & Configs GTA Tuning */}
          <div className="bg-white rounded-2xl border border-sand-200 p-4 sm:p-5 shadow-2xs space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-petrol-950 font-serif flex items-center gap-2 border-b border-sand-100 pb-2">
              <CarIcon className="w-4 h-4 text-terracotta-600" />
              <span>Véhicule Réservé & Tuning</span>
            </h3>

            <div className="flex flex-col sm:flex-row items-center gap-4">
              <img
                src={booking.car.image}
                alt={booking.car.name}
                className="w-full sm:w-40 h-24 object-cover rounded-xl border border-sand-200"
              />
              <div className="w-full text-xs space-y-1">
                <span className="text-[10px] font-bold text-terracotta-600 uppercase tracking-wider">
                  {booking.car.category}
                </span>
                <h4 className="text-base font-bold text-petrol-950 font-serif">
                  {booking.car.name}
                </h4>
                <p className="text-stone-500 text-[11px]">
                  {booking.car.brand} • {booking.car.fuelType}{booking.car.seats !== null && ` • ${booking.car.seats} places`}
                </p>
                <div className="text-[11px] text-stone-700 pt-1">
                  Tarif journalier : <strong className="text-petrol-950">{booking.car.pricePerDay} $ / jour</strong> (Caution : {booking.car.depositAmount} $)
                </div>
              </div>
            </div>

            {/* Performance GTA Tuning */}
            <div className="pt-2">
              <GtaTuningBadge
                tuning={booking.car.tuning || {
                  engineLevel: 3,
                  transmissionLevel: 3,
                  brakesLevel: 3,
                  suspensionLevel: 3,
                  turbo: true
                }}
              />
            </div>
          </div>

          {/* Véhicule de particulier : propriétaire à prévenir et partage du prix de location */}
          {booking.car.external && booking.split && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-2">
              <h3 className="font-bold text-sm">Véhicule d’un particulier</h3>
              {booking.externalOwner ? (
                <p>
                  {booking.externalOwner.firstName} {booking.externalOwner.lastName} · {booking.externalOwner.phone} · {booking.externalOwner.discord ? `Discord @${booking.externalOwner.discord.username}` : booking.externalOwner.email} · plaque {booking.externalOwner.plate} ({booking.externalOwner.listingId})
                </p>
              ) : (
                <p>La fiche du propriétaire a été supprimée.</p>
              )}
              <p>
                Location hors options : <strong>{booking.split.base.toLocaleString('fr-FR')} $</strong>, soit {booking.split.taxes.toLocaleString('fr-FR')} $ de taxes,{' '}
                <strong>{booking.split.owner.toLocaleString('fr-FR')} $ au propriétaire</strong> et {booking.split.bw.toLocaleString('fr-FR')} $ à B & W.
              </p>
            </div>
          )}

          {/* Section 3 : Lieu & Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-white border border-sand-200 space-y-1.5">
              <span className="font-bold text-petrol-950 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-terracotta-600" />
                Lieu de Prise en Charge
              </span>
              <p className="font-semibold text-stone-900">{locationLabel(booking.pickupAgency)}</p>
              <div className="flex items-center gap-1.5 text-stone-700 pt-1">
                <Calendar className="w-3 h-3 text-stone-400" />
                <span>Le <strong>{booking.pickupDate}</strong> à <strong>{booking.pickupTime}</strong></span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-sand-200 space-y-1.5">
              <span className="font-bold text-petrol-950 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-stone-400" />
                Lieu de Restitution
              </span>
              <p className="font-semibold text-stone-900">{locationLabel(booking.returnAgency)}</p>
              <div className="flex items-center gap-1.5 text-stone-700 pt-1">
                <Calendar className="w-3 h-3 text-stone-400" />
                <span>Le <strong>{booking.returnDate}</strong> à <strong>{booking.returnTime}</strong></span>
              </div>
            </div>
          </div>

          {/* Section 4 : Montant In-Game & Mode de Paiement */}
          <div className="p-4 rounded-2xl bg-petrol-950 text-white space-y-3">
            {booking.paidWith && (
              <div className="flex items-center justify-between gap-3 text-xs pb-2 border-b border-petrol-800">
                <span className="text-sand-300">Payé par :</span>
                <span className="font-bold text-sand-50 bg-petrol-900 px-3 py-1 rounded-lg border border-petrol-700">{PAYMENT_LABELS[booking.paidWith]}</span>
              </div>
            )}

            <div className="flex items-center justify-between text-xs">
              <span className="text-sand-300">Durée de la location :</span>
              <span className="font-bold text-white">{bookingDurationLabel(booking)}</span>
            </div>

            <div className="flex items-start justify-between gap-3 text-xs pt-2 border-t border-petrol-800">
              <span className="text-sand-300 shrink-0">Options :</span>
              <span className="font-bold text-white text-right">{selectedOptionLabels(booking.options).join(', ') || 'Aucune'}</span>
            </div>

            {booking.discount && (
              <div className="flex items-center justify-between gap-3 text-xs pt-2 border-t border-petrol-800">
                <span className="text-sand-300">Prix de {booking.totalEstimatedPrice} $, remise de :</span>
                <span className="font-bold text-white">{booking.discount} $</span>
              </div>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-petrol-800">
              <div>
                <span className="text-xs text-sand-400 block">Total à encaisser sur place :</span>
              </div>
              <div className="text-2xl font-bold font-serif text-terracotta-400">
                {amountDue(booking)} $
              </div>
            </div>
          </div>

        </div>

        {/* Modal Actions Footer */}
        <div className="p-4 sm:p-6 bg-sand-50 border-t border-sand-200 flex flex-wrap items-center justify-between gap-2 sm:gap-3 m-foot">
          <div className="flex items-center gap-2 max-sm:w-full max-sm:*:flex-1">
            <button
              onClick={() => onPrintVoucher(booking)}
              className="px-3.5 max-sm:px-2 py-2 rounded-xl border border-sand-300 bg-white hover:bg-sand-100 text-stone-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <FileText className="w-3.5 h-3.5 text-petrol-800" />
              <span>{booking.contract ? 'Reçu et contrat' : 'Voir le reçu (PDF)'}</span>
            </button>

            <button
              onClick={handleDelete}
              className="px-3.5 max-sm:px-2 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Supprimer le dossier</span>
            </button>

            {!booking.erasedAt && (booking.status === 'terminée' || booking.status === 'annulée') && (
              <button
                onClick={handleErase}
                className="px-3.5 max-sm:px-2 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <User className="w-3.5 h-3.5" />
                <span>Effacer les données du client</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 max-sm:w-full max-sm:*:flex-1">
            {booking.status === 'en_attente' && (
              <button
                onClick={() => onUpdateStatus(booking.id, 'clés_remises')}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Valider & Remettre les Clés</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="px-5 py-2 rounded-xl bg-petrol-900 hover:bg-petrol-800 text-white text-xs font-semibold cursor-pointer"
            >
              Fermer
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
