import { Logo } from './ui/Logo';
import { useBackToClose } from '../utils/useBackToClose';
import React, { useEffect } from 'react';
import { selectedOptionLabels } from '../data/rentalOptions';
import { bookingDurationLabel } from '../utils/pricing';
import confetti from 'canvas-confetti';
import { QRCodeSVG } from 'qrcode.react';
import { Booking } from '../types';
import { locationLabel } from '../data/agencies';
import { CONTACTS } from '../data/contacts';
import { 
  CheckCircle, 
  Printer, 
  Copy, 
  X, 
  Calendar, 
  MapPin, 
  Phone, 
  ShieldCheck, 
  AlertCircle,
  FileText,
  Clock,
  Sparkles
} from 'lucide-react';

interface BookingConfirmationModalProps {
  booking: Booking | null;
  onClose: () => void;
  onCopySuccess: () => void;
}

// Le bon dit où en est vraiment le dossier : une demande n'est confirmée qu'après l'appel de l'équipe
const STATES: Record<Booking['status'], { badge: string; tone: string; title: (name: string) => string; text: string }> = {
  en_attente: {
    badge: 'DEMANDE ENVOYÉE',
    tone: 'bg-amber-100 text-amber-800',
    title: (name) => `Merci ${name} !`,
    text: 'Votre demande est bien reçue, elle reste à valider. Nous vous gardons ces dates 24 heures, le temps de vous appeler pour confirmer et fixer le lieu de retrait.',
  },
  'confirmée': {
    badge: 'RÉSERVATION CONFIRMÉE',
    tone: 'bg-emerald-100 text-emerald-800',
    title: (name) => `C’est confirmé, ${name} !`,
    text: 'Le véhicule est réservé à votre nom. Présentez ce bon pour récupérer les clés et régler sur place.',
  },
  'clés_remises': {
    badge: 'LOCATION EN COURS',
    tone: 'bg-sky-100 text-sky-800',
    title: (name) => `Bonne route, ${name} !`,
    text: 'Les clés vous ont été remises. Pensez à la date et à l’heure de restitution ci-dessous.',
  },
  'terminée': {
    badge: 'LOCATION TERMINÉE',
    tone: 'bg-stone-100 text-stone-700',
    title: (name) => `Merci ${name} !`,
    text: 'Le véhicule a été restitué. Vous pouvez laisser un avis depuis « Mes réservations ».',
  },
  'annulée': {
    badge: 'RÉSERVATION ANNULÉE',
    tone: 'bg-rose-100 text-rose-800',
    title: () => 'Réservation annulée',
    text: 'Ce bon n’est plus valable. Aucun montant n’est dû.',
  },
};

export const BookingConfirmationModal: React.FC<BookingConfirmationModalProps> = ({
  booking,
  onClose,
  onCopySuccess
}) => {
  useBackToClose(booking !== null, onClose);

  useEffect(() => {
    if (booking && (booking.status === 'en_attente' || booking.status === 'confirmée')) {
      // Launch celebratory confetti!
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#e76933', '#11242d', '#ded6c4', '#34574e']
        });
      } catch (err) {
        // Safe fallback
      }
    }
  }, [booking]);

  if (!booking) return null;

  const state = STATES[booking.status];
  const isOpen = booking.status === 'en_attente' || booking.status === 'confirmée';


  const handlePrint = () => {
    window.print();
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(booking.id);
    onCopySuccess();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-xs overflow-y-auto m-overlay">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-sand-300 overflow-hidden my-6 m-panel">
        
        {/* Modal Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 m-close w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-700 flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Printable Area Wrapper */}
        <div id="printable-voucher" className="p-4 sm:p-8 space-y-4 sm:space-y-6 m-body m-read">
          
          {/* Header Brand & Voucher Status */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-sand-200">
            <div>
              {/* Logo clair : il lui faut son fond noir, imprimé aussi */}
              <div className="inline-block rounded-xl bg-ink-950 px-4 py-2 [print-color-adjust:exact]">
                <Logo />
              </div>
              <p className="text-xs text-stone-500 mt-0.5">Bon de réservation officiel B & W</p>
            </div>

            <div className="text-left sm:text-right">
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${state.tone}`}>
                {booking.status === 'en_attente' ? <Clock className="w-3.5 h-3.5" /> : booking.status === 'annulée' ? <AlertCircle className="w-3.5 h-3.5" /> : <CheckCircle className="w-3.5 h-3.5" />}
                {state.badge}
              </span>
              <div className="mt-1 flex items-center sm:justify-end gap-1.5">
                <span className="text-xs text-stone-500">Réf :</span>
                <span className="text-sm font-mono font-bold text-petrol-950 bg-sand-100 px-2 py-0.5 rounded">
                  {booking.id}
                </span>
              </div>
            </div>
          </div>

          {/* Success Banner */}
          <div className="bg-gradient-to-r from-petrol-900 to-petrol-950 text-white p-5 rounded-2xl flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-terracotta-500/20 border border-terracotta-500/40 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-terracotta-400" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-base text-sand-50">
                {state.title(`${booking.driver.civility} ${booking.driver.lastName}`)}
              </h3>
              <p className="text-xs text-sand-200 mt-1 leading-relaxed">
                {state.text}
              </p>
            </div>
          </div>

          {/* Reserved Car Summary */}
          <div className="bg-sand-50 p-4 rounded-2xl border border-sand-200 flex flex-col sm:flex-row items-center gap-4">
            <img
              src={booking.car.image}
              alt={booking.car.name}
              className="w-full sm:w-36 h-24 object-cover rounded-xl"
            />
            <div className="w-full text-xs space-y-1">
              <span className="text-[10px] font-bold text-terracotta-600 uppercase tracking-wider">
                {booking.car.category}
              </span>
              <h4 className="text-base font-bold text-petrol-950 font-serif">
                {booking.car.name}
              </h4>
              <p className="text-stone-500 text-[11px]">
                {booking.car.brand} • {booking.car.fuelType} • {booking.car.seats} places
              </p>
              <div className="pt-1 flex flex-wrap gap-2 text-[11px] text-stone-700">
                <span className="bg-white px-2 py-0.5 rounded border border-sand-200">
                  {bookingDurationLabel(booking)}
                </span>
                <span className="bg-white px-2 py-0.5 rounded border border-sand-200 font-mono text-[10px] text-terracotta-800 font-bold">
                  Config GTA : Moteur Nv.{booking.car.tuning?.engineLevel || 3} • Trans. Nv.{booking.car.tuning?.transmissionLevel || 3} • Freins Nv.{booking.car.tuning?.brakesLevel || 3} • Susp. Nv.{booking.car.tuning?.suspensionLevel || 3}
                </span>
                {selectedOptionLabels(booking.options).map((l) => (
                  <span key={l} className="bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded font-medium">
                    {l}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Dates & lieu */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-white border border-sand-200 space-y-1.5">
              <span className="font-bold text-petrol-950 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-terracotta-600" />
                Prise en charge
              </span>
              <p className="font-semibold text-stone-800">{locationLabel(booking.pickupAgency)}</p>
              <div className="flex items-center gap-1.5 text-stone-600 pt-1">
                <Calendar className="w-3 h-3 text-stone-400" />
                <span>{booking.pickupDate} à {booking.pickupTime}</span>
              </div>
              <div className="flex items-center gap-1.5 text-stone-500 text-[11px]">
                <Phone className="w-3 h-3 text-stone-400" />
                <span>{CONTACTS.map((c) => `${c.phone} (${c.name})`).join(' · ')}</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-sand-200 space-y-1.5">
              <span className="font-bold text-petrol-950 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-stone-400" />
                Restitution
              </span>
              <p className="font-semibold text-stone-800">{locationLabel(booking.returnAgency)}</p>
              <div className="flex items-center gap-1.5 text-stone-600 pt-1">
                <Calendar className="w-3 h-3 text-stone-400" />
                <span>{booking.returnDate} à {booking.returnTime}</span>
              </div>
            </div>
          </div>

          {/* QR code : ouvre le dossier dans l'admin, une fois connecté */}
          {isOpen && <div className="p-4 rounded-2xl bg-sand-100/70 border border-sand-200 flex items-center justify-between gap-4">
            <div className="text-xs space-y-1">
              <span className="font-bold text-petrol-950 block">Pass de retrait express</span>
              <p className="text-stone-500 text-[11px]">
                Montrez ce QR code lors du retrait : il ouvre votre dossier chez notre équipe.
              </p>
              <span className="text-[10px] text-terracotta-700 font-mono">
                CODE: {booking.id}
              </span>
            </div>

            <div className="bg-white p-2 rounded-xl border border-sand-300 shrink-0">
              <QRCodeSVG value={`${window.location.origin}/#dossier=${booking.id}`} size={104} title={`QR code du dossier ${booking.id}`} />
            </div>
          </div>}

          {/* Documents required checklist */}
          <div className="bg-sand-50 p-4 rounded-2xl border border-sand-200 text-xs">
            <span className="font-bold text-petrol-950 block mb-2">
              📋 Documents à présenter le jour du retrait :
            </span>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-stone-600 text-[11px]">
              <li className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Permis de conduire physique original</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Pièce d'identité (CNI ou Passeport)</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Moyen de paiement pour régler {booking.totalEstimatedPrice} €</span>
              </li>
            </ul>
          </div>

          {/* Pricing summary banner */}
          <div className="p-3 bg-stone-100 rounded-xl flex items-center justify-between text-xs">
            <span className="text-stone-600">Montant total à régler sur place :</span>
            <span className="font-bold text-petrol-950 text-sm">{booking.totalEstimatedPrice} €</span>
          </div>
        </div>

        {/* Modal Action Buttons */}
        <div className="p-4 sm:p-6 bg-sand-50 border-t border-sand-200 flex flex-wrap items-center justify-between gap-2 sm:gap-3 m-foot">
          <div className="flex items-center gap-2 max-sm:w-full max-sm:*:flex-1">
            <button
              onClick={handleCopyCode}
              className="px-3.5 py-2 rounded-xl border border-sand-300 bg-white hover:bg-sand-100 text-stone-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Copy className="w-3.5 h-3.5 text-terracotta-600" />
              <span>Copier la référence</span>
            </button>

            <button
              onClick={handlePrint}
              className="px-3.5 py-2 rounded-xl border border-sand-300 bg-white hover:bg-sand-100 text-stone-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Printer className="w-3.5 h-3.5 text-petrol-700" />
              <span>Imprimer le Bon</span>
            </button>
          </div>

          <button
            onClick={onClose}
            className="max-sm:w-full px-6 py-2.5 rounded-xl bg-petrol-900 hover:bg-petrol-800 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            Fermer et conserver le bon
          </button>
        </div>

      </div>
    </div>
  );
};
