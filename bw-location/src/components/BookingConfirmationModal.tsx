import { Logo } from './ui/Logo';
import { useBackToClose } from '../utils/useBackToClose';
import { useDialog } from '../utils/useDialog';
import React, { useEffect, useRef, useState } from 'react';
import { amountDue, dollars } from '../utils/accounting';
import { bookingDurationLabel } from '../utils/pricing';
import { NO_REFUND, RECEIPT_STATES, formatDateTime, extensionNote, isUpcoming, priceLines, settlementLines, showNoRefund } from '../utils/receipt';
import confetti from 'canvas-confetti';
import { QRCodeCanvas } from 'qrcode.react';
import { Booking } from '../types';
import { locationLabel } from '../data/agencies';
import { CONTACTS } from '../data/contacts';
import { 
  CheckCircle, 
  Download, 
  Copy, 
  X, 
  Calendar, 
  MapPin, 
  Phone, 
  ShieldCheck, 
  AlertCircle,
  Clock,
  Sparkles
} from 'lucide-react';

interface BookingConfirmationModalProps {
  booking: Booking | null;
  contractBookings: Booking[]; // dossiers de la même demande, celui-ci compris
  onSelectBooking: (booking: Booking) => void;
  onClose: () => void;
  onCopySuccess: () => void;
}

const TONES: Record<Booking['status'], string> = {
  en_attente: 'bg-amber-100 text-amber-800',
  'confirmée': 'bg-emerald-100 text-emerald-800',
  'clés_remises': 'bg-sky-100 text-sky-800',
  'terminée': 'bg-stone-100 text-stone-700',
  'annulée': 'bg-rose-100 text-rose-800',
};

export const BookingConfirmationModal: React.FC<BookingConfirmationModalProps> = ({
  booking,
  contractBookings,
  onSelectBooking,
  onClose,
  onCopySuccess
}) => {
  useBackToClose(booking !== null, onClose);
  const dialog = useDialog(booking !== null, 'Reçu de réservation', onClose);
  const qrRef = useRef<HTMLCanvasElement>(null);
  const [download, setDownload] = useState<'idle' | 'receipt' | 'contract' | 'failed'>('idle');

  // Une seule fois par demande, pas à chaque passage d'un véhicule à l'autre
  const requestId = booking?.contract?.id ?? booking?.id;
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestId]);

  if (!booking) return null;

  const state = RECEIPT_STATES[booking.status];
  const isOpen = isUpcoming(booking);

  const contract = booking.contract;
  const several = contractBookings.length > 1;

  const run = async (kind: 'receipt' | 'contract', build: () => Promise<void>) => {
    setDownload(kind);
    try {
      await build();
      setDownload('idle');
    } catch {
      setDownload('failed');
    }
  };
  const handleDownload = () =>
    run('receipt', async () => {
      const { downloadReceipt } = await import('../utils/receiptPdf');
      await downloadReceipt(booking, qrRef.current?.toDataURL('image/png'));
    });
  const handleDownloadContract = () =>
    run('contract', async () => {
      if (!contract) return;
      const { downloadContract } = await import('../utils/contractPdf');
      await downloadContract(contract, contractBookings);
    });

  const handleCopyCode = () => {
    navigator.clipboard.writeText(booking.id);
    onCopySuccess();
  };

  return (
    <div {...dialog} className="outline-none fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-xs overflow-y-auto m-overlay">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-sand-300 overflow-hidden my-6 m-panel">
        
        {/* Modal Close Button */}
        <button
          onClick={onClose}
          aria-label="Fermer"
          className="absolute top-4 right-4 z-10 m-close w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-700 flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="p-4 sm:p-8 space-y-4 sm:space-y-6 m-body m-read">
          
          {/* Header Brand & Voucher Status */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-sand-200">
            <div>
              {/* Logo clair : il lui faut son fond noir */}
              <div className="inline-block rounded-xl bg-ink-950 px-4 py-2">
                <Logo />
              </div>
              <p className="text-xs text-stone-500 mt-0.5">Reçu de réservation B & W</p>
            </div>

            <div className="text-left sm:text-right">
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${TONES[booking.status]}`}>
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

          {/* Contrat, commun à tous les véhicules de la demande */}
          {contract && (
            <div className="p-4 rounded-2xl border border-sand-300 text-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="font-bold text-petrol-950 block text-sm">Contrat avec B & W</span>
                  <span className="text-stone-600">
                    {several ? `Un seul contrat pour vos ${contractBookings.length} véhicules` : 'Accepté avec la demande'}, réf. <span className="font-mono">{contract.id}</span>
                  </span>
                </div>
                <button
                  onClick={handleDownloadContract}
                  disabled={download === 'contract'}
                  className="max-sm:w-full min-h-11 px-4 py-2.5 rounded-xl bg-petrol-900 hover:bg-petrol-800 disabled:opacity-60 text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{download === 'contract' ? 'Création du PDF…' : 'Télécharger le contrat'}</span>
                </button>
              </div>
              {several && (
                <div className="pt-3 border-t border-sand-200">
                  <span className="text-stone-600 block mb-2">Chaque véhicule a son dossier et son reçu. Vous voyez celui-ci :</span>
                  <div className="flex flex-wrap gap-2">
                    {contractBookings.map((b) => (
                      <button
                        key={b.id}
                        onClick={() => onSelectBooking(b)}
                        aria-pressed={b.id === booking.id}
                        className={`max-sm:min-h-11 px-3 py-1.5 rounded-lg font-semibold cursor-pointer transition-colors ${
                          b.id === booking.id ? 'bg-petrol-900 text-white' : 'bg-sand-100 text-stone-700 hover:bg-sand-200'
                        }`}
                      >
                        {b.car.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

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
                {booking.car.brand} • {booking.car.fuelType}{booking.car.seats !== null && ` • ${booking.car.seats} places`}
              </p>
              <div className="pt-1 flex flex-wrap gap-2 text-[11px] text-stone-700">
                <span className="bg-white px-2 py-0.5 rounded border border-sand-200">
                  {bookingDurationLabel(booking)}
                </span>
                <span className="bg-white px-2 py-0.5 rounded border border-sand-200 font-mono text-[10px] text-terracotta-800 font-bold">
                  Config GTA : Moteur Nv.{booking.car.tuning?.engineLevel || 3} • Trans. Nv.{booking.car.tuning?.transmissionLevel || 3} • Freins Nv.{booking.car.tuning?.brakesLevel || 3} • Susp. Nv.{booking.car.tuning?.suspensionLevel || 3}
                </span>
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
                <span>{formatDateTime(booking.pickupDate, booking.pickupTime)}</span>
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
                <span>{formatDateTime(booking.returnDate, booking.returnTime)}</span>
              </div>
              {booking.originalReturn && <p className="text-emerald-700 text-[11px] font-semibold">{extensionNote(booking)}</p>}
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
              <QRCodeCanvas ref={qrRef} value={`${window.location.origin}/#dossier=${booking.id}`} size={416} style={{ width: 104, height: 104 }} title={`QR code du dossier ${booking.id}`} />
            </div>
          </div>}

          {/* Documents required checklist */}
          {isOpen && <div className="bg-sand-50 p-4 rounded-2xl border border-sand-200 text-xs">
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
                <span>De quoi régler la location et la caution</span>
              </li>
            </ul>
          </div>}

          {/* Détail de la commande, comme dans le PDF */}
          <div className="p-4 bg-stone-100 rounded-2xl text-xs text-stone-600 space-y-2">
            <span className="font-bold text-petrol-950 block">Détail de la commande</span>
            {priceLines(booking).map((line) => (
              <div key={line.label} className="flex justify-between gap-4">
                <span>{line.label}</span>
                {line.amount !== null && <span className="font-semibold text-petrol-950 whitespace-nowrap">{dollars(line.amount)}</span>}
              </div>
            ))}
            {booking.discount && (
              <div className="flex justify-between gap-4">
                <span>Remise</span>
                <span className="font-semibold text-petrol-950 whitespace-nowrap">−{dollars(booking.discount)}</span>
              </div>
            )}
            <div className="pt-2 border-t border-sand-300 flex justify-between gap-4 font-bold text-petrol-950 text-sm">
              <span>{booking.status === 'annulée' ? 'Total de la commande annulée' : 'Total de la location'}</span>
              <span className="whitespace-nowrap">{dollars(amountDue(booking))}</span>
            </div>
            {settlementLines(booking).map((line) => (
              <div key={line.label} className="flex justify-between gap-4">
                <span>{line.label}</span>
                <span className="font-semibold text-petrol-950 whitespace-nowrap">{dollars(line.amount)}</span>
              </div>
            ))}
            {showNoRefund(booking) && <p className="pt-2 border-t border-sand-300">{NO_REFUND}</p>}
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
              onClick={handleDownload}
              disabled={download === 'receipt'}
              className="disabled:opacity-60 px-3.5 py-2 rounded-xl border border-sand-300 bg-white hover:bg-sand-100 text-stone-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-petrol-700" />
              <span>{download === 'receipt' ? 'Création du PDF…' : 'Télécharger le reçu'}</span>
            </button>
          </div>

          <button
            onClick={onClose}
            className="max-sm:w-full px-6 py-2.5 rounded-xl bg-petrol-900 hover:bg-petrol-800 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            Fermer
          </button>

          {download === 'failed' && (
            <p role="alert" className="w-full text-xs text-rose-700">Le PDF n’a pas pu être créé. Vérifiez votre connexion et réessayez.</p>
          )}
        </div>

      </div>
    </div>
  );
};
