import React, { useState } from 'react';
import { useBackToClose } from '../utils/useBackToClose';
import { useDialog } from '../utils/useDialog';
import { Car, Review } from '../types';
import { StarRow } from './ui/Stars';
import { GtaTuningBadge } from './GtaTuningBadge';
import { Logo } from './ui/Logo';
import { 
  X, 
  Users, 
  Briefcase, 
  Gauge, 
  Zap, 
  Fuel, 
  Check, 
  ShieldCheck, 
  Star, 
  Sparkles,
  Calendar,
  MapPin,
  ArrowRight,
  Info
} from 'lucide-react';

interface VehicleDetailModalProps {
  car: Car | null;
  reviews: Review[];
  onClose: () => void;
  onBook: (car: Car) => void;
}

// Wrapper : aucun hook n'est appelé après un `return null`, et la galerie repart à zéro par véhicule.
export const VehicleDetailModal: React.FC<VehicleDetailModalProps> = ({ car, ...rest }) =>
  car ? <VehicleDetailModalContent key={car.id} car={car} {...rest} /> : null;

const VehicleDetailModalContent: React.FC<Omit<VehicleDetailModalProps, 'car'> & { car: Car }> = ({
  car,
  reviews,
  onClose,
  onBook
}) => {

  useBackToClose(true, onClose);
  const dialog = useDialog(true, `Fiche du véhicule ${car.name}`, onClose);
  const [activeImage, setActiveImage] = useState(car.image);

  return (
    <div {...dialog} className="outline-none fixed inset-0 z-50 flex items-center justify-center px-4 py-6 sm:py-10 bg-black/70 backdrop-blur-xs animate-fadeIn m-overlay">
      <div className="relative w-full max-w-2xl max-h-full flex flex-col bg-white rounded-2xl shadow-2xl border border-sand-300 overflow-hidden m-panel">
        
        {/* Barre d'en-tête */}
        <div className="shrink-0 flex items-center justify-between gap-4 px-5 py-3 bg-ink-950 border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <Logo className="shrink-0" />
            <span className="text-sm font-semibold text-white truncate">Fiche du véhicule</span>
          </div>
          <button
            onClick={onClose}
            className="shrink-0 m-close w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Zone défilante : photo et détails */}
        <div className="flex-1 min-h-0 overflow-y-auto m-body m-read">
        {/* Modal Header Media Section */}
        <div className="relative aspect-[16/10] bg-stone-900">
          <img
            src={activeImage}
            alt={car.name}
            className="w-full h-full object-cover transition-all duration-300"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-petrol-950/90 via-transparent to-black/30"></div>

          {/* Overlay details */}
          <div className="absolute bottom-4 left-5 right-5 text-white flex items-end justify-between gap-3 sm:gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-terracotta-500 text-white">
                  {car.category}
                </span>
                <span className="flex items-center gap-1 text-xs text-amber-300 font-medium">
                  <Star className="w-3.5 h-3.5 fill-amber-300" />
                  {car.reviewsCount > 0 ? `${car.rating.toLocaleString('fr-FR')} (${car.reviewsCount} avis)` : 'Pas encore noté'}
                </span>
              </div>
              <h2 className="text-xl sm:text-3xl font-serif font-bold text-white">
                {car.name}
              </h2>
              <p className="text-sand-300 text-xs sm:text-sm mt-0.5">
                {car.brand} • {car.model}
              </p>
            </div>

            <div className="bg-white/10 backdrop-blur-md border border-white/20 p-2 sm:p-3 rounded-xl text-right shrink-0">
              <div className="text-xl sm:text-2xl font-bold font-serif text-white">
                {car.pricePerDay} $
                <span className="text-xs font-normal text-sand-300 font-sans ml-1">/ jour</span>
              </div>
              <span className="text-[11px] font-semibold text-terracotta-300 block">
                Tarif garanti B & W
              </span>
            </div>
          </div>

          {/* Gallery Thumbnails if available */}
          {car.gallery && car.gallery.length > 1 && (
            <div className="absolute top-4 left-6 flex items-center gap-2 z-10">
              {car.gallery.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveImage(img)}
                  className={`w-12 h-12 rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                    activeImage === img ? 'border-terracotta-500 scale-105' : 'border-white/50 opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt={`vue ${idx}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 space-y-5">
          
          {/* Key Specs Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-sand-100/60 p-4 rounded-2xl border border-sand-200">
            {car.seats !== null && (
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white border border-sand-300 flex items-center justify-center text-stone-700">
                  <Users className="w-4 h-4 text-terracotta-600" />
                </div>
                <div>
                  <span className="text-[11px] text-stone-500 block">Capacité</span>
                  <span className="text-xs sm:text-sm font-bold text-petrol-950">{car.seats} passagers</span>
                </div>
              </div>
            )}

            {car.luggage !== null && (
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white border border-sand-300 flex items-center justify-center text-stone-700">
                  <Briefcase className="w-4 h-4 text-terracotta-600" />
                </div>
                <div>
                  <span className="text-[11px] text-stone-500 block">Bagages</span>
                  <span className="text-xs sm:text-sm font-bold text-petrol-950">{car.luggage} grandes valises</span>
                </div>
              </div>
            )}

            {car.doors !== null && (
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white border border-sand-300 flex items-center justify-center text-stone-700">
                  <ShieldCheck className="w-4 h-4 text-terracotta-600" />
                </div>
                <div>
                  <span className="text-[11px] text-stone-500 block">Portes</span>
                  <span className="text-xs sm:text-sm font-bold text-petrol-950">{car.doors} portes</span>
                </div>
              </div>
            )}

            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-white border border-sand-300 flex items-center justify-center text-stone-700">
                {car.fuelType === 'Électrique' ? (
                  <Zap className="w-4 h-4 text-amber-500" />
                ) : (
                  <Fuel className="w-4 h-4 text-emerald-600" />
                )}
              </div>
              <div>
                <span className="text-[11px] text-stone-500 block">Carburant</span>
                <span className="text-xs sm:text-sm font-bold text-petrol-950">{car.fuelType}</span>
              </div>
            </div>
          </div>

          {/* Performance Tuning GTA */}
          <GtaTuningBadge
            tuning={car.tuning || {
              engineLevel: 3,
              transmissionLevel: 3,
              brakesLevel: 3,
              suspensionLevel: 3,
              turbo: true
            }}
          />

          {/* Description highlight */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-petrol-950 mb-2 font-serif">
              Présentation du véhicule
            </h3>
            <p className="text-stone-600 text-sm leading-relaxed">
              {car.highlightText} {car.external
                ? 'Ce véhicule appartient à un particulier. B & W l’a validé et gère toute la location, de la réservation au retour des clés.'
                : <>Ce véhicule fait partie de notre flotte 2025/2026 garantie. Soigneusement entretenu et nettoyé en profondeur avant chaque prise en charge, il est livré avec le plein d'énergie (carburant ou 100% de batterie).</>}
            </p>
          </div>

          {/* Equipment List */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-petrol-950 mb-3 font-serif">
              Équipements & Options incluses
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {car.features.map((feature, idx) => (
                <div key={idx} className="flex items-center gap-2 text-xs text-stone-700 bg-sand-50 p-2.5 rounded-lg border border-sand-200">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{feature}</span>
                </div>
              ))}
              <div className="flex items-center gap-2 text-xs text-stone-700 bg-sand-50 p-2.5 rounded-lg border border-sand-200">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{car.includedKm}</span>
              </div>
            </div>
          </div>

          {/* Avis des clients qui ont loué ce véhicule */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-petrol-950 mb-3 font-serif">
              Avis clients{car.reviewsCount > 0 && ` (${car.reviewsCount})`}
            </h3>
            {reviews.length === 0 ? (
              <p className="text-xs text-stone-500">
                Aucun avis pour ce véhicule. Les clients peuvent le noter une fois leur location terminée.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {reviews.map((r) => (
                  <li key={r.id} className="bg-sand-50 p-3 rounded-lg border border-sand-200">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs font-semibold text-petrol-950 truncate">{r.author}</span>
                      <span className="text-[11px] text-stone-500 shrink-0">
                        {new Date(r.createdAt).toLocaleDateString('fr-FR')}
                      </span>
                    </div>
                    <StarRow value={r.vehicleRating} className="mt-1" />
                    {r.comment && <p className="text-xs text-stone-600 leading-relaxed mt-1.5 break-words">{r.comment}</p>}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Booking Guarantee Notice */}
          <div className="bg-gradient-to-r from-petrol-900 to-petrol-950 text-sand-100 p-4 rounded-2xl flex items-start gap-3 border border-petrol-800">
            <ShieldCheck className="w-5 h-5 text-terracotta-400 shrink-0 mt-0.5" />
            <div className="text-xs">
              <strong className="text-white block mb-0.5 text-sm">
                Garantie de réservation B & W
              </strong>
              <span>
                Une fois votre demande validée par notre équipe, ce véhicule vous est garanti, avec un reçu de réservation. 
                Le lieu de retrait est fixé par téléphone ; toute la location se règle en une fois à la remise des clés. Caution : {car.depositAmount} $.
              </span>
            </div>
          </div>

        </div>

        </div>

        {/* Modal Footer */}
        <div className="shrink-0 p-4 sm:p-6 bg-sand-50 border-t border-sand-200 flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-4 m-foot">
          <div className="text-xs text-stone-500 text-center sm:text-left">
            <span className="font-semibold text-petrol-950 block">Annulation sans frais jusqu'à 2h avant</span>
            <span className="block">Location non remboursable une fois les clés remises</span>
            <span className="hidden sm:inline">Présentation d'un permis de conduire valide requis lors du retrait</span>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-sand-300 text-stone-700 hover:bg-sand-100 text-xs font-semibold cursor-pointer hidden sm:block sm:w-auto"
            >
              Fermer
            </button>

            <button
              onClick={() => {
                onClose();
                onBook(car);
              }}
              className="px-6 py-2.5 rounded-xl bg-terracotta-600 hover:bg-terracotta-700 text-white text-xs font-semibold shadow-md flex items-center justify-center gap-2 cursor-pointer w-full sm:w-auto"
            >
              <span>Réserver ce modèle</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
