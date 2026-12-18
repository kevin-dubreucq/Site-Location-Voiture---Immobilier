import React, { useState } from 'react';
import { 
  Car, 
  BookingOptions, 
  BookingRequest,
  DriverInfo 
} from '../types';
import { AGENCIES } from '../data/agencies';
import { 
  X, 
  ShieldCheck, 
  Calendar, 
  MapPin, 
  Clock, 
  User, 
  Mail, 
  Phone, 
  CreditCard, 
  CheckCircle2, 
  ArrowRight, 
  ArrowLeft,
  Sparkles,
  Info,
  Car as CarIcon,
  Plus
} from 'lucide-react';

interface BookingModalProps {
  car: Car | null;
  initialParams?: {
    pickupAgency: string;
    returnAgency: string;
    pickupDate: string;
    pickupTime: string;
    returnDate: string;
    returnTime: string;
  };
  onClose: () => void;
  onConfirmBooking: (request: BookingRequest) => Promise<void>;
}

// Le wrapper évite d'appeler des hooks après un `return null` (règle des hooks React) :
// le formulaire est remonté à neuf pour chaque véhicule.
export const BookingModal: React.FC<BookingModalProps> = ({ car, ...rest }) =>
  car ? <BookingModalContent key={car.id} car={car} {...rest} /> : null;

const BookingModalContent: React.FC<Omit<BookingModalProps, 'car'> & { car: Car }> = ({
  car,
  initialParams,
  onClose,
  onConfirmBooking
}) => {

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Helper pour calculer la date de départ la veille de la date de retour
  const getEve = (dateStr: string) => {
    const parts = dateStr.split('-').map(Number);
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    dt.setDate(dt.getDate() - 1);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const getDayAfter = (dateStr: string) => {
    const parts = dateStr.split('-').map(Number);
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    dt.setDate(dt.getDate() + 1);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  // Dates & Agences
  const today = new Date();
  const defaultReturn = initialParams?.returnDate || new Date(today.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const defaultPickup = initialParams?.pickupDate || getEve(defaultReturn);

  const [pickupAgency, setPickupAgency] = useState(initialParams?.pickupAgency || 'lsia-airport');
  const [returnAgency, setReturnAgency] = useState(initialParams?.returnAgency || 'lsia-airport');
  const [pickupDate, setPickupDate] = useState(defaultPickup);
  const [pickupTime, setPickupTime] = useState(initialParams?.pickupTime || '10:00');
  const [returnDate, setReturnDate] = useState(defaultReturn);
  const [returnTime, setReturnTime] = useState(initialParams?.returnTime || '18:00');

  const handleReturnDateChange = (val: string) => {
    setReturnDate(val);
    setPickupDate(getEve(val));
  };

  const handlePickupDateChange = (val: string) => {
    setPickupDate(val);
    setReturnDate(getDayAfter(val));
  };

  // Options
  const [options, setOptions] = useState<BookingOptions>({
    extraDriver: false,
    childSeat: false,
    gpsPro: true,
    zeroDeductible: false,
    snowChains: false,
    expressCheckin: true
  });

  // Driver details
  const [driver, setDriver] = useState<DriverInfo>({
    civility: 'M.',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    birthDate: '1992-05-15',
    licenseNumber: '',
    licenseYear: '2014',
    flightOrTrainNumber: '',
    specialRequests: ''
  });

  const [paymentAtCounter, setPaymentAtCounter] = useState<'cash_los_santos' | 'maze_bank' | 'facture_entreprise'>('cash_los_santos');
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Calculate rental duration in days
  const calculateDays = () => {
    const start = new Date(`${pickupDate}T${pickupTime}`);
    const end = new Date(`${returnDate}T${returnTime}`);
    const diffMs = end.getTime() - start.getTime();
    if (diffMs <= 0) return 1;
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    return Math.max(1, diffDays);
  };

  const days = calculateDays();

  // Price calculation
  const baseCarPrice = car.pricePerDay * days;
  const extraDriverPrice = options.extraDriver ? 9 * days : 0;
  const childSeatPrice = options.childSeat ? 7 * days : 0;
  const zeroDeductiblePrice = options.zeroDeductible ? 16 * days : 0;
  const snowChainsPrice = options.snowChains ? 12 : 0;

  const totalEstimatedPrice = baseCarPrice + extraDriverPrice + childSeatPrice + zeroDeductiblePrice + snowChainsPrice;

  // Validation
  const validateDriver = () => {
    const newErrors: Record<string, string> = {};
    if (!driver.firstName.trim()) newErrors.firstName = 'Le prénom est requis';
    if (!driver.lastName.trim()) newErrors.lastName = 'Le nom est requis';
    if (!driver.email.trim() || !driver.email.includes('@')) newErrors.email = 'Un email valide est requis pour recevoir le bon';
    if (!driver.phone.trim() || driver.phone.length < 8) newErrors.phone = 'Numéro de téléphone requis';
    if (!driver.licenseNumber.trim()) newErrors.licenseNumber = 'Numéro de permis requis pour l’assurance';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (step === 1) {
      setStep(2);
    } else if (step === 2) {
      setStep(3);
    } else if (step === 3) {
      if (validateDriver()) {
        setStep(4);
      }
    }
  };

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleConfirm = async () => {
    if (!agreedTerms) {
      alert('Veuillez accepter les conditions de réservation.');
      return;
    }
    if (isSubmitting) return;

    setIsSubmitting(true);
    setSubmitError(null);
    try {
      // L'ID, la durée, le prix et le statut sont calculés par le serveur
      await onConfirmBooking({
        carId: car.id,
        pickupAgency,
        returnAgency,
        pickupDate,
        pickupTime,
        returnDate,
        returnTime,
        options,
        driver,
        paymentMethodAtCounter: paymentAtCounter,
      });
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : 'La réservation a échoué.');
      setIsSubmitting(false);
    }
  };

  const pickupAgencyObj = AGENCIES.find(a => a.id === pickupAgency);
  const returnAgencyObj = AGENCIES.find(a => a.id === returnAgency);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-sand-300 overflow-hidden my-6">
        
        {/* Header */}
        <div className="bg-petrol-950 text-white p-5 sm:p-6 relative">
          <button
            onClick={onClose}
            className="absolute top-5 right-5 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-terracotta-500 text-white">
              B & W • LOS SANTOS
            </span>
            <span className="text-sand-400 text-xs">• Étape {step} sur 4</span>
          </div>

          <h2 className="text-xl sm:text-2xl font-serif font-bold text-sand-50">
            Réservation : {car.name}
          </h2>
          <p className="text-sand-300 text-xs mt-0.5">
            Bloquez votre tarif et votre véhicule en toute sérénité.
          </p>

          {/* Stepper Progress Bar */}
          <div className="grid grid-cols-4 gap-2 mt-4 pt-3 border-t border-petrol-800 text-[11px] font-medium text-sand-300">
            <div className={`flex items-center gap-1.5 ${step >= 1 ? 'text-terracotta-400 font-bold' : 'opacity-40'}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step >= 1 ? 'bg-terracotta-500 text-white' : 'bg-petrol-800 text-sand-400'}`}>1</span>
              <span className="hidden sm:inline">Trajet</span>
            </div>
            <div className={`flex items-center gap-1.5 ${step >= 2 ? 'text-terracotta-400 font-bold' : 'opacity-40'}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step >= 2 ? 'bg-terracotta-500 text-white' : 'bg-petrol-800 text-sand-400'}`}>2</span>
              <span className="hidden sm:inline">Options</span>
            </div>
            <div className={`flex items-center gap-1.5 ${step >= 3 ? 'text-terracotta-400 font-bold' : 'opacity-40'}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step >= 3 ? 'bg-terracotta-500 text-white' : 'bg-petrol-800 text-sand-400'}`}>3</span>
              <span className="hidden sm:inline">Conducteur</span>
            </div>
            <div className={`flex items-center gap-1.5 ${step >= 4 ? 'text-terracotta-400 font-bold' : 'opacity-40'}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step >= 4 ? 'bg-terracotta-500 text-white' : 'bg-petrol-800 text-sand-400'}`}>4</span>
              <span className="hidden sm:inline">Validation</span>
            </div>
          </div>
        </div>

        {/* Body content based on step */}
        <div className="p-5 sm:p-7 max-h-[62vh] overflow-y-auto">
          
          {/* STEP 1: Trajet & Durée */}
          {step === 1 && (
            <div className="space-y-5">
              <div className="flex items-center gap-4 bg-sand-100/70 p-3.5 rounded-2xl border border-sand-200">
                <img src={car.image} alt={car.name} className="w-20 h-14 object-cover rounded-xl" />
                <div className="text-xs">
                  <span className="font-bold text-petrol-950 text-sm">{car.name}</span>
  <div className="text-stone-500">{car.fuelType} • {car.seats} places</div>
                  <div className="text-[10px] text-terracotta-800 font-mono font-bold mt-0.5">
                    Config GTA : Moteur Nv.{car.tuning?.engineLevel || 3} • Trans. Nv.{car.tuning?.transmissionLevel || 3} • Freins Nv.{car.tuning?.brakesLevel || 3} • Susp. Nv.{car.tuning?.suspensionLevel || 3}
                  </div>
                  <div className="text-terracotta-700 font-semibold">{car.pricePerDay} € / jour</div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-stone-700 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-terracotta-600" />
                    Agence de départ
                  </label>
                  <select
                    value={pickupAgency}
                    onChange={(e) => setPickupAgency(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-sand-300 text-xs sm:text-sm bg-white"
                  >
                    {AGENCIES.map(a => (
                      <option key={a.id} value={a.id}>{a.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-stone-700 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-stone-400" />
                    Agence de retour
                  </label>
                  <select
                    value={returnAgency}
                    onChange={(e) => setReturnAgency(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-sand-300 text-xs sm:text-sm bg-white"
                  >
                    {AGENCIES.map(a => (
                      <option key={a.id} value={a.id}>{a.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-stone-700 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-terracotta-600" />
                    Date et heure de prise en charge (veille du retour)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="date"
                      value={pickupDate}
                      min={new Date().toISOString().split('T')[0]}
                      onChange={(e) => handlePickupDateChange(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-sand-300 text-xs sm:text-sm bg-white"
                    />
                    <select
                      value={pickupTime}
                      onChange={(e) => setPickupTime(e.target.value)}
                      className="p-2.5 rounded-xl border border-sand-300 text-xs sm:text-sm bg-white"
                    >
                      <option value="08:00">08:00</option>
                      <option value="10:00">10:00</option>
                      <option value="12:00">12:00</option>
                      <option value="14:00">14:00</option>
                      <option value="16:00">16:00</option>
                      <option value="18:00">18:00</option>
                      <option value="20:00">20:00</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-stone-700 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-stone-400" />
                    Date et heure de restitution
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="date"
                      value={returnDate}
                      
                      onChange={(e) => handleReturnDateChange(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-sand-300 text-xs sm:text-sm bg-white"
                    />
                    <select
                      value={returnTime}
                      onChange={(e) => setReturnTime(e.target.value)}
                      className="p-2.5 rounded-xl border border-sand-300 text-xs sm:text-sm bg-white"
                    >
                      <option value="10:00">10:00</option>
                      <option value="12:00">12:00</option>
                      <option value="14:00">14:00</option>
                      <option value="16:00">16:00</option>
                      <option value="18:00">18:00</option>
                      <option value="20:00">20:00</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-petrol-900/5 border border-petrol-900/10 flex items-center justify-between text-xs">
                <span className="font-medium text-petrol-950">Durée calculée : <strong className="text-terracotta-600">{days} jour{days > 1 ? 's' : ''}</strong></span>
                <span className="font-semibold text-petrol-950">Sous-total véhicule : {baseCarPrice} €</span>
              </div>
            </div>
          )}

          {/* STEP 2: Options & Sérénité */}
          {step === 2 && (
            <div className="space-y-4">
              <p className="text-xs text-stone-600 mb-2">
                Personnalisez vos équipements. Ces options seront payables directement en agence lors de votre départ.
              </p>

              {/* Zero Deductible Pack */}
              <label className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-start justify-between gap-3 ${
                options.zeroDeductible ? 'border-terracotta-500 bg-terracotta-50/50' : 'border-sand-200 bg-white hover:border-sand-300'
              }`}>
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={options.zeroDeductible}
                    onChange={(e) => setOptions({ ...options, zeroDeductible: e.target.checked })}
                    className="w-4 h-4 mt-1 rounded text-terracotta-600 focus:ring-terracotta-500"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs sm:text-sm text-petrol-950">Pack Sérénité 0 € Franchise</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">Recommandé</span>
                    </div>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Supprime intégralement la responsabilité financière en cas de rayure, bris de glace ou dommage carrosserie. Caution réduite.
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-xs font-bold text-petrol-950">+16 € / jour</span>
                  <span className="block text-[10px] text-stone-400">({16 * days} € pour {days} j)</span>
                </div>
              </label>

              {/* Extra Driver */}
              <label className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-start justify-between gap-3 ${
                options.extraDriver ? 'border-terracotta-500 bg-terracotta-50/50' : 'border-sand-200 bg-white hover:border-sand-300'
              }`}>
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={options.extraDriver}
                    onChange={(e) => setOptions({ ...options, extraDriver: e.target.checked })}
                    className="w-4 h-4 mt-1 rounded text-terracotta-600 focus:ring-terracotta-500"
                  />
                  <div>
                    <span className="font-bold text-xs sm:text-sm text-petrol-950">Conducteur Additionnel</span>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Permet à un second conducteur de prendre le volant sous les mêmes garanties d'assurance.
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-xs font-bold text-petrol-950">+9 € / jour</span>
                  <span className="block text-[10px] text-stone-400">({9 * days} € pour {days} j)</span>
                </div>
              </label>

              {/* Child Seat */}
              <label className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-start justify-between gap-3 ${
                options.childSeat ? 'border-terracotta-500 bg-terracotta-50/50' : 'border-sand-200 bg-white hover:border-sand-300'
              }`}>
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={options.childSeat}
                    onChange={(e) => setOptions({ ...options, childSeat: e.target.checked })}
                    className="w-4 h-4 mt-1 rounded text-terracotta-600 focus:ring-terracotta-500"
                  />
                  <div>
                    <span className="font-bold text-xs sm:text-sm text-petrol-950">Siège Bébé / Enfant ISOFIX</span>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Siège certifié conforme et nettoyé avant chaque utilisation.
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-xs font-bold text-petrol-950">+7 € / jour</span>
                  <span className="block text-[10px] text-stone-400">({7 * days} € pour {days} j)</span>
                </div>
              </label>

              {/* Snow Chains */}
              <label className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-start justify-between gap-3 ${
                options.snowChains ? 'border-terracotta-500 bg-terracotta-50/50' : 'border-sand-200 bg-white hover:border-sand-300'
              }`}>
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={options.snowChains}
                    onChange={(e) => setOptions({ ...options, snowChains: e.target.checked })}
                    className="w-4 h-4 mt-1 rounded text-terracotta-600 focus:ring-terracotta-500"
                  />
                  <div>
                    <span className="font-bold text-xs sm:text-sm text-petrol-950">Chaussettes & Chaînes Neige</span>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Conforme à la Loi Montagne pour les trajets en stations et zones hivernales.
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-xs font-bold text-petrol-950">12 € forfait</span>
                </div>
              </label>

              {/* Inclusions gratuites */}
              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between">
                <span>GPS Haute Définition + Coupe-file Express</span>
                <span className="font-bold uppercase tracking-wider text-[10px] bg-emerald-200 px-2 py-0.5 rounded">Inclus 0 €</span>
              </div>
            </div>
          )}

          {/* STEP 3: Conducteur Principal */}
          {step === 3 && (
            <div className="space-y-4">
              <p className="text-xs text-stone-600 mb-2">
                Ces informations sont nécessaires pour éditer votre Bon de réservation officiel et bloquer le véhicule à votre nom.
              </p>

              <div className="flex items-center gap-4">
                <label className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                  <input
                    type="radio"
                    name="civility"
                    value="M."
                    checked={driver.civility === 'M.'}
                    onChange={() => setDriver({ ...driver, civility: 'M.' })}
                    className="text-terracotta-600 focus:ring-terracotta-500"
                  />
                  <span>Monsieur</span>
                </label>
                <label className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                  <input
                    type="radio"
                    name="civility"
                    value="Mme"
                    checked={driver.civility === 'Mme'}
                    onChange={() => setDriver({ ...driver, civility: 'Mme' })}
                    className="text-terracotta-600 focus:ring-terracotta-500"
                  />
                  <span>Madame</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-stone-700 block mb-1">Prénom de votre personnage RP *</label>
                  <input
                    type="text"
                    value={driver.firstName}
                    onChange={(e) => setDriver({ ...driver, firstName: e.target.value })}
                    placeholder="Ex: Franklin"
                    className={`w-full p-2.5 rounded-xl border text-xs sm:text-sm ${errors.firstName ? 'border-rose-500' : 'border-sand-300'}`}
                  />
                  {errors.firstName && <span className="text-[10px] text-rose-500">{errors.firstName}</span>}
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-stone-700 block mb-1">Nom de famille RP *</label>
                  <input
                    type="text"
                    value={driver.lastName}
                    onChange={(e) => setDriver({ ...driver, lastName: e.target.value })}
                    placeholder="Ex: Clinton"
                    className={`w-full p-2.5 rounded-xl border text-xs sm:text-sm ${errors.lastName ? 'border-rose-500' : 'border-sand-300'}`}
                  />
                  {errors.lastName && <span className="text-[10px] text-rose-500">{errors.lastName}</span>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-stone-700 block mb-1">Email ou Tag Discord *</label>
                  <input
                    type="text"
                    value={driver.email}
                    onChange={(e) => setDriver({ ...driver, email: e.target.value })}
                    placeholder="Ex: pseudo_discord ou email"
                    className={`w-full p-2.5 rounded-xl border text-xs sm:text-sm ${errors.email ? 'border-rose-500' : 'border-sand-300'}`}
                  />
                  {errors.email && <span className="text-[10px] text-rose-500">{errors.email}</span>}
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-stone-700 block mb-1">Numéro de Téléphone / Radio en jeu *</label>
                  <input
                    type="text"
                    value={driver.phone}
                    onChange={(e) => setDriver({ ...driver, phone: e.target.value })}
                    placeholder="Ex: 555-0149 (ou fréquence radio)"
                    className={`w-full p-2.5 rounded-xl border text-xs sm:text-sm ${errors.phone ? 'border-rose-500' : 'border-sand-300'}`}
                  />
                  {errors.phone && <span className="text-[10px] text-rose-500">{errors.phone}</span>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-stone-700 block mb-1">Numéro de Permis ou ID Citoyen *</label>
                  <input
                    type="text"
                    value={driver.licenseNumber}
                    onChange={(e) => setDriver({ ...driver, licenseNumber: e.target.value })}
                    placeholder="Ex: LS-94281 ou ID 458"
                    className={`w-full p-2.5 rounded-xl border text-xs sm:text-sm ${errors.licenseNumber ? 'border-rose-500' : 'border-sand-300'}`}
                  />
                  {errors.licenseNumber && <span className="text-[10px] text-rose-500">{errors.licenseNumber}</span>}
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-stone-700 block mb-1">Vol / Train / Point de RDV spécifique</label>
                  <input
                    type="text"
                    value={driver.flightOrTrainNumber}
                    onChange={(e) => setDriver({ ...driver, flightOrTrainNumber: e.target.value })}
                    placeholder="Ex: Vol LSIA ou Hall Diamond Casino"
                    className="w-full p-2.5 rounded-xl border border-sand-300 text-xs sm:text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-stone-700 block mb-1">
                  Message ou demande spéciale pour le concessionnaire / garagiste :
                </label>
                <textarea
                  rows={2}
                  value={driver.specialRequests || ''}
                  onChange={(e) => setDriver({ ...driver, specialRequests: e.target.value })}
                  placeholder="Ex: Laisser le véhicule au parking ouest, me joindre par radio quand les clés sont prêtes..."
                  className="w-full p-2.5 rounded-xl border border-sand-300 text-xs sm:text-sm bg-sand-50/50"
                />
              </div>
            </div>
          )}

          {/* STEP 4: Validation & Récapitulatif Final */}
          {step === 4 && (
            <div className="space-y-5">
              {/* Green Confirmation Pill */}
              <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="text-xs text-emerald-950">
                  <strong className="text-sm block font-bold text-emerald-900">
                    Réservation prête à être confirmée
                  </strong>
                  <span>
                    Votre véhicule B & W sera immédiatement bloqué pour votre créneau à Los Santos.
                  </span>
                </div>
              </div>

              {/* Order breakdown */}
              <div className="bg-sand-50 p-4 rounded-2xl border border-sand-200 text-xs space-y-2">
                <div className="flex justify-between text-stone-600">
                  <span>Véhicule : {car.name} ({days} jour{days > 1 ? 's' : ''})</span>
                  <span className="font-semibold text-petrol-950">{baseCarPrice} €</span>
                </div>

                {options.zeroDeductible && (
                  <div className="flex justify-between text-stone-600">
                    <span>Pack Sérénité 0€ Franchise</span>
                    <span className="font-semibold text-petrol-950">+{zeroDeductiblePrice} €</span>
                  </div>
                )}
                {options.extraDriver && (
                  <div className="flex justify-between text-stone-600">
                    <span>Conducteur additionnel</span>
                    <span className="font-semibold text-petrol-950">+{extraDriverPrice} €</span>
                  </div>
                )}
                {options.childSeat && (
                  <div className="flex justify-between text-stone-600">
                    <span>Siège enfant ISOFIX</span>
                    <span className="font-semibold text-petrol-950">+{childSeatPrice} €</span>
                  </div>
                )}
                {options.snowChains && (
                  <div className="flex justify-between text-stone-600">
                    <span>Chaînes à neige</span>
                    <span className="font-semibold text-petrol-950">+{snowChainsPrice} €</span>
                  </div>
                )}

                <div className="pt-2 border-t border-sand-300 flex justify-between text-sm font-bold text-petrol-950">
                  <span>Total estimé à régler au comptoir :</span>
                  <span className="text-base text-terracotta-600">{totalEstimatedPrice} €</span>
                </div>
              </div>

              {/* Counter payment method preference */}
              <div>
                <label className="text-xs font-bold text-petrol-950 block mb-2 font-serif">
                  Mode de règlement prévu au garage à la remise des clés :
                </label>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setPaymentAtCounter('cash_los_santos')}
                    className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
                      paymentAtCounter === 'cash_los_santos' 
                        ? 'border-terracotta-500 bg-terracotta-50 text-terracotta-900 font-bold' 
                        : 'border-sand-300 bg-white text-stone-700'
                    }`}
                  >
                    💵 Espèces / Cash In-Game
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentAtCounter('maze_bank')}
                    className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
                      paymentAtCounter === 'maze_bank' 
                        ? 'border-terracotta-500 bg-terracotta-50 text-terracotta-900 font-bold' 
                        : 'border-sand-300 bg-white text-stone-700'
                    }`}
                  >
                    🏦 Compte Maze Bank
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentAtCounter('facture_entreprise')}
                    className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
                      paymentAtCounter === 'facture_entreprise' 
                        ? 'border-terracotta-500 bg-terracotta-50 text-terracotta-900 font-bold' 
                        : 'border-sand-300 bg-white text-stone-700'
                    }`}
                  >
                    📑 Facture Entreprise / Faction
                  </button>
                </div>
              </div>

              {/* Checkbox Terms */}
              <label className="flex items-start gap-3 text-xs text-stone-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={agreedTerms}
                  onChange={(e) => setAgreedTerms(e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded text-terracotta-600 focus:ring-terracotta-500 border-sand-300"
                />
                <span>
                  Je confirme l'exactitude de mes coordonnées et j'accepte les conditions générales d'utilisation. Je note que ma réservation est bloquée gratuitement et que je peux l'annuler sans aucun frais jusqu'à 2 heures avant le départ.
                </span>
              </label>
            </div>
          )}

        </div>

        {submitError && (
          <div className="mx-4 sm:mx-6 mb-3 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">
            {submitError}
          </div>
        )}

        {/* Modal Stepper Navigation Controls */}
        <div className="p-4 sm:p-6 bg-sand-50 border-t border-sand-200 flex items-center justify-between">
          {step > 1 ? (
            <button
              onClick={() => setStep((step - 1) as any)}
              className="px-4 py-2.5 rounded-xl border border-sand-300 text-stone-700 hover:bg-sand-100 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Précédent</span>
            </button>
          ) : (
            <button
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-sand-300 text-stone-700 hover:bg-sand-100 text-xs font-semibold cursor-pointer"
            >
              Annuler
            </button>
          )}

          {step < 4 ? (
            <button
              onClick={handleNext}
              className="px-6 py-2.5 rounded-xl bg-petrol-900 hover:bg-petrol-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
            >
              <span>Continuer</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              onClick={handleConfirm}
              disabled={!agreedTerms || isSubmitting}
              className={`px-6 py-3 rounded-xl font-semibold text-xs sm:text-sm flex items-center gap-2 transition-all shadow-md cursor-pointer ${
                agreedTerms
                  ? 'bg-gradient-to-r from-terracotta-600 to-terracotta-500 hover:from-terracotta-500 hover:to-terracotta-400 text-white'
                  : 'bg-stone-300 text-stone-500 cursor-not-allowed'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{isSubmitting ? 'Envoi en cours…' : 'Confirmer ma réservation'}</span>
            </button>
          )}
        </div>

      </div>
    </div>
  );
};
