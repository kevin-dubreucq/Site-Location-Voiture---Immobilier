import { PrivacyNotice } from './ui/PrivacyNotice';
import { Logo } from './ui/Logo';
import React, { useEffect, useRef, useState } from 'react';
import { useBackToClose } from '../utils/useBackToClose';
import { useDialog } from '../utils/useDialog';
import { 
  Car, 
  BookingOptions, 
  BookingRequest,
  DriverInfo 
} from '../types';
import type { ClientSession } from '../api';
import { DiscordAccount } from './DiscordAccount';
import { LOCATION_TBD_ID } from '../data/agencies';
import { ACCEPT_DISCLOSURE, ACCEPT_LIABILITY, CONTRACT_NOTICE, CURRENT_ARTICLES } from '../data/contract';
import { DEPOSIT_AMOUNT } from '../data/deposit';
import { RATE_LABELS, type BusyPeriod, type RateType } from '../types';
import { HOURS, daysUntilFree, findConflict, firstPickup, formatWall, pickupHours, shiftDate } from '../utils/availability';
import { BookingVehicles } from './BookingVehicles';
import { AvailabilityCalendar } from './AvailabilityCalendar';
import { RENTAL_OPTIONS, computeOptionsPrice, optionPrice } from '../data/rentalOptions';
import { durationLabel, periodLabel, rentalPrice, unitPrice } from '../utils/pricing';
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
  cars: Car[]; // véhicules choisis à l'ouverture, vide si la fenêtre est fermée
  fleet: Car[];
  busyByCar: Record<string, BusyPeriod[]>;
  discord: ClientSession | null;
  onDiscordLogin: (carIds: string[]) => void;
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

const TermsCheckbox: React.FC<{ checked: boolean; onChange: (checked: boolean) => void; children: React.ReactNode }> = ({ checked, onChange, children }) => (
  <label className="flex items-start gap-3 text-xs text-stone-700 cursor-pointer select-none">
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="w-4 h-4 mt-0.5 shrink-0 rounded text-terracotta-600 focus:ring-terracotta-500 border-sand-300"
    />
    <span>{children}</span>
  </label>
);

// Le wrapper évite d'appeler des hooks après un `return null` (règle des hooks React) :
// le formulaire est remonté à neuf à chaque ouverture sur un autre véhicule.
export const BookingModal: React.FC<BookingModalProps> = ({ cars, ...rest }) =>
  cars.length > 0 ? <BookingModalContent key={cars[0].id} cars={cars} {...rest} /> : null;

const BookingModalContent: React.FC<BookingModalProps> = ({
  cars: initialCars,
  fleet,
  busyByCar,
  discord,
  onDiscordLogin,
  initialParams,
  onClose,
  onConfirmBooking
}) => {

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Tous les véhicules partagent les dates, les options et le conducteur
  const [cars, setCars] = useState(initialCars);
  const several = cars.length > 1;
  const busy = cars.flatMap((car) => busyByCar[car.id] ?? []);

  const toIso = (dt: Date) => {
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const addDays = (dateStr: string, n: number) => {
    const parts = dateStr.split('-').map(Number);
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    dt.setDate(dt.getDate() + n);
    return toIso(dt);
  };

  // Dates
  const first = firstPickup();
  const defaultPickup = initialParams && initialParams.pickupDate > first.date ? initialParams.pickupDate : first.date;
  const defaultReturn =
    initialParams?.returnDate && initialParams.returnDate > defaultPickup ? initialParams.returnDate : addDays(defaultPickup, 1);

  // Le lieu de retrait est fixé au téléphone (champ technique conservé pour l'API)
  const pickupAgency = LOCATION_TBD_ID;
  const returnAgency = LOCATION_TBD_ID;

  // Façon de choisir la durée : une date de retour, ou un nombre de semaines ou de mois. Le prix ne dépend que de la durée.
  const [rateType, setRateType] = useState<RateType>('jour');
  const [periodCount, setPeriodCount] = useState(1);
  const [pickupDate, setPickupDate] = useState(defaultPickup);
  const [chosenPickupTime, setPickupTime] = useState(initialParams?.pickupTime || first.time);
  // Une heure déjà passée laisse la place à la première encore possible
  const pickupTimes = pickupHours(pickupDate);
  const pickupTime = pickupTimes.includes(chosenPickupTime) ? chosenPickupTime : pickupTimes[0];
  const [dayReturnDate, setDayReturnDate] = useState(defaultReturn);
  const [dayReturnTime, setDayReturnTime] = useState(initialParams?.returnTime || '18:00');

  // Semaine / mois : la restitution découle du nombre de périodes, à la même heure que la prise en charge
  const returnDate = rateType === 'jour' ? dayReturnDate : addDays(pickupDate, periodCount * RATE_LABELS[rateType].days);
  const returnTime = rateType === 'jour' ? dayReturnTime : pickupTime;

  const handlePickupDateChange = (val: string) => {
    if (!val) return;
    setPickupDate(val);
    if (dayReturnDate <= val) setDayReturnDate(addDays(val, 1));
  };

  // Dates déjà prises : on propose la même durée, aux mêmes heures, au premier jour libre
  const wanted = { from: `${pickupDate}T${pickupTime}`, to: `${returnDate}T${returnTime}` };
  const conflict = findConflict(busy, wanted);
  const conflictCar = cars.find((car) => findConflict(busyByCar[car.id] ?? [], wanted));
  const freeShift = conflict ? daysUntilFree(busy, wanted) : null;
  const moveTrip = (days: number) => {
    setPickupDate(shiftDate(pickupDate, days));
    setDayReturnDate(shiftDate(dayReturnDate, days));
  };

  const handleRateTypeChange = (t: RateType) => {
    setRateType(t);
    setPeriodCount(1);
  };

  // Options
  const [options, setOptions] = useState<BookingOptions>({});

  // Driver details
  const [driver, setDriver] = useState<DriverInfo>({
    civility: 'M.',
    firstName: '',
    lastName: '',
    email: '', // le client est connu par son compte Discord
    phone: '',
    licenseNumber: '',
    flightOrTrainNumber: '',
    specialRequests: ''
  });

  const [agreed, setAgreed] = useState({ terms: false, liability: false, disclosure: false });
  const allAgreed = agreed.terms && agreed.liability && agreed.disclosure;
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Durée en jours, comme le serveur (Z : le changement d’heure n’ajoute pas de jour)
  const calculateDays = () => {
    const start = new Date(`${pickupDate}T${pickupTime}Z`);
    const end = new Date(`${returnDate}T${returnTime}Z`);
    const diffMs = end.getTime() - start.getTime();
    if (diffMs <= 0) return 1;
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    return Math.max(1, diffDays);
  };

  const days = calculateDays();

  // Price calculation
  const rentals = cars.map((car) => ({ car, ...rentalPrice(car, days) }));
  const baseCarPrice = rentals.reduce((sum, r) => sum + r.price, 0);
  const duration = several ? periodLabel('jour', days) : durationLabel(days, rentals[0].billed);
  const saved = cars.reduce((sum, car) => sum + car.pricePerDay * days, 0) - baseCarPrice;
  const optionsPrice = computeOptionsPrice(options, days) * cars.length;
  const deposits = cars.reduce((sum, car) => sum + (car.depositAmount || DEPOSIT_AMOUNT), 0);

  const totalEstimatedPrice = baseCarPrice + optionsPrice;

  // Validation
  const validateDriver = () => {
    const newErrors: Record<string, string> = {};
    if (!driver.firstName.trim()) newErrors.firstName = 'Le prénom est requis';
    if (!driver.lastName.trim()) newErrors.lastName = 'Le nom est requis';
    if (!driver.phone.trim() || driver.phone.length < 8) newErrors.phone = 'Numéro de téléphone requis';
    if (!driver.licenseNumber.trim()) newErrors.licenseNumber = 'Numéro de permis requis';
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

  // Chaque étape s'ouvre en haut ; sur une erreur, on montre le premier champ à corriger
  const bodyRef = useRef<HTMLDivElement>(null);
  const shownStep = useRef(step);
  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
    if (shownStep.current !== step) bodyRef.current?.focus({ preventScroll: true });
    shownStep.current = step;
  }, [step]);
  useEffect(() => {
    if (Object.keys(errors).length === 0) return;
    const field = bodyRef.current?.querySelector<HTMLElement>('.border-rose-500');
    field?.scrollIntoView({ block: 'center' });
    field?.focus({ preventScroll: true });
  }, [errors]);
  const dialog = useDialog(true, `Réservation : ${several ? `${cars.length} véhicules` : cars[0].name}`, onClose);
  useBackToClose(true, () => (step > 1 ? setStep((step - 1) as typeof step) : onClose()));

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleConfirm = async () => {
    if (!allAgreed || isSubmitting) return;

    setIsSubmitting(true);
    setSubmitError(null);
    try {
      // Les références, la durée, les prix et le statut sont calculés par le serveur
      await onConfirmBooking({
        carIds: cars.map((car) => car.id),
        pickupAgency,
        returnAgency,
        pickupDate,
        pickupTime,
        returnDate,
        returnTime,
        options,
        driver,
        acceptLiability: agreed.liability,
        acceptDisclosure: agreed.disclosure,
      });
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : 'La réservation a échoué.');
      setIsSubmitting(false);
    }
  };


  return (
    <div {...dialog} className="outline-none fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-xs overflow-y-auto m-overlay">
      <div className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-sand-300 overflow-hidden my-6 m-panel">
        
        {/* Header */}
        <div className="bg-petrol-950 text-white p-4 sm:p-6 relative">
          <button
            onClick={onClose}
            aria-label="Fermer"
            className="absolute top-3 right-3 sm:top-5 sm:right-5 m-close w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3 mb-2">
            <Logo className="h-10!" />
            <span className="text-sand-400 text-xs">Étape {step} sur 4</span>
          </div>

          <h2 className="pr-12 sm:pr-0 text-xl sm:text-2xl font-serif font-bold text-sand-50">
            Réservation : {several ? `${cars.length} véhicules` : cars[0].name}
          </h2>
          <p className="hidden sm:block text-sand-300 text-xs mt-0.5">
            {several ? cars.map((car) => car.name).join(', ') : 'Bloquez votre tarif et votre véhicule en toute sérénité.'}
          </p>

          {/* Stepper Progress Bar */}
          <div className="grid grid-cols-4 gap-2 mt-3 sm:mt-4 pt-3 border-t border-petrol-800 text-[11px] font-medium text-sand-300">
            <div className={`flex items-center gap-1.5 ${step >= 1 ? 'text-terracotta-400 font-bold' : 'opacity-40'}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step >= 1 ? 'bg-terracotta-500 text-white' : 'bg-petrol-800 text-sand-400'}`}>1</span>
              <span className={step === 1 ? '' : 'hidden sm:inline'}>Trajet</span>
            </div>
            <div className={`flex items-center gap-1.5 ${step >= 2 ? 'text-terracotta-400 font-bold' : 'opacity-40'}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step >= 2 ? 'bg-terracotta-500 text-white' : 'bg-petrol-800 text-sand-400'}`}>2</span>
              <span className={step === 2 ? '' : 'hidden sm:inline'}>Options</span>
            </div>
            <div className={`flex items-center gap-1.5 ${step >= 3 ? 'text-terracotta-400 font-bold' : 'opacity-40'}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step >= 3 ? 'bg-terracotta-500 text-white' : 'bg-petrol-800 text-sand-400'}`}>3</span>
              <span className={step === 3 ? '' : 'hidden sm:inline'}>Conducteur</span>
            </div>
            <div className={`flex items-center gap-1.5 ${step >= 4 ? 'text-terracotta-400 font-bold' : 'opacity-40'}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step >= 4 ? 'bg-terracotta-500 text-white' : 'bg-petrol-800 text-sand-400'}`}>4</span>
              <span className={step === 4 ? '' : 'hidden sm:inline'}>Validation</span>
            </div>
          </div>
        </div>

        {/* Body content based on step */}
        <div ref={bodyRef} tabIndex={-1} role="group" aria-label={`Étape ${step} sur 4`} className="outline-none p-4 sm:p-7 max-h-[62vh] overflow-y-auto m-body m-read">
          
          <div className="mb-5">
            <DiscordAccount session={discord} invite="Pour réserver, connectez-vous avec votre compte Discord." onLogin={() => onDiscordLogin(cars.map((car) => car.id))} />
          </div>

          {/* STEP 1: Trajet & Durée */}
          {step === 1 && (
            <div className="space-y-5">
              <BookingVehicles selected={cars} fleet={fleet} busyByCar={busyByCar} wanted={wanted} days={days} onChange={setCars} />

              <div className="flex items-start gap-2.5 p-3.5 rounded-xl border border-sand-300 bg-sand-50 text-xs text-stone-700">
                <MapPin className="w-4 h-4 text-terracotta-600 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-petrol-950">Lieu de retrait :</strong> à définir lors de l’appel avec notre équipe, une fois votre demande envoyée.
                </span>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-stone-700">Formule de location</span>
                <div className="grid grid-cols-3 gap-2">
                  {(Object.keys(RATE_LABELS) as RateType[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => handleRateTypeChange(t)}
                      className={`p-2.5 rounded-xl border text-xs text-left transition-colors ${
                        rateType === t
                          ? 'border-terracotta-500 bg-terracotta-50 text-petrol-950 font-bold'
                          : 'border-sand-300 bg-white text-stone-600 hover:border-terracotta-300'
                      }`}
                    >
                      <span className="block">{t === 'semaine' ? 'À la semaine' : `Au ${RATE_LABELS[t].unit}`}</span>
                      <span className="block text-[11px] font-semibold text-terracotta-700">
                        {cars.reduce((sum, car) => sum + unitPrice(car, t), 0)} $ / {RATE_LABELS[t].unit}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-stone-700 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-terracotta-600" />
                    Date et heure de prise en charge
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="date"
                      value={pickupDate}
                      min={first.date}
                      onChange={(e) => handlePickupDateChange(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-sand-300 text-xs sm:text-sm bg-white"
                    />
                    <select
                      value={pickupTime}
                      onChange={(e) => setPickupTime(e.target.value)}
                      className="p-2.5 rounded-xl border border-sand-300 text-xs sm:text-sm bg-white"
                    >
                      {pickupTimes.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                </div>

                {rateType === 'jour' ? (
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-stone-700 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-stone-400" />
                      Date et heure de restitution
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="date"
                        value={dayReturnDate}
                        min={addDays(pickupDate, 1)}
                        onChange={(e) => e.target.value && setDayReturnDate(e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-sand-300 text-xs sm:text-sm bg-white"
                      />
                      <select
                        value={dayReturnTime}
                        onChange={(e) => setDayReturnTime(e.target.value)}
                        className="p-2.5 rounded-xl border border-sand-300 text-xs sm:text-sm bg-white"
                      >
                        {HOURS.map((t) => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-stone-700 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-stone-400" />
                      Durée ({RATE_LABELS[rateType].units})
                    </label>
                    <select
                      value={periodCount}
                      onChange={(e) => setPeriodCount(Number(e.target.value))}
                      className="w-full p-2.5 rounded-xl border border-sand-300 text-xs sm:text-sm bg-white"
                    >
                      {Array.from({ length: rateType === 'semaine' ? 8 : 12 }, (_, i) => i + 1).map((n) => (
                        <option key={n} value={n}>{periodLabel(rateType, n)}</option>
                      ))}
                    </select>
                    <p className="text-[11px] text-stone-500">
                      Restitution le {returnDate.split('-').reverse().join('/')} à {returnTime}
                    </p>
                  </div>
                )}
              </div>

              {conflict && (
                <div role="alert" className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-2.5">
                  <p>
                    <strong>{several && conflictCar ? `${conflictCar.name} : pas disponible` : 'Pas disponible'}</strong> du {formatWall(conflict.from)} au {formatWall(conflict.to)}.
                  </p>
                  {freeShift !== null && (
                    <button
                      type="button"
                      onClick={() => moveTrip(freeShift)}
                      className="max-sm:min-h-11 px-3.5 py-2 rounded-xl bg-petrol-900 hover:bg-petrol-800 text-white font-semibold cursor-pointer"
                    >
                      Prendre le prochain créneau libre : départ le {formatWall(`${shiftDate(pickupDate, freeShift)}T${pickupTime}`)}
                    </button>
                  )}
                </div>
              )}

              <AvailabilityCalendar
                busy={busy}
                today={first.date}
                pickupDate={pickupDate}
                returnDate={returnDate}
                onPickDay={(date) => moveTrip((Date.parse(date) - Date.parse(pickupDate)) / 86400000)}
              />

              <div className="p-3.5 rounded-xl bg-petrol-900/5 border border-petrol-900/10 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs">
                <span className="font-medium text-petrol-950">Durée : <strong className="text-terracotta-600">{duration}</strong></span>
                <span className="font-semibold text-petrol-950">{several ? `Sous-total des ${cars.length} véhicules` : 'Sous-total véhicule'} : {baseCarPrice} $</span>
              </div>
              {saved > 0 && (
                <p className="text-xs text-stone-600">
                  Tarif {rentals.some((r) => r.billed.mois > 0) ? 'mois' : 'semaine'} appliqué automatiquement : {saved} $ de moins qu’au tarif jour.
                </p>
              )}
            </div>
          )}

          {/* STEP 2: Options & Sérénité */}
          {step === 2 && (
            <div className="space-y-4">
              <p className="text-xs text-stone-600 mb-2">
                Options facultatives, réglées avec la location lors de la remise des clés.
                {several && <strong className="text-petrol-950"> Elles s’appliquent à chacun des {cars.length} véhicules.</strong>}
              </p>

              {RENTAL_OPTIONS.map((o) => (
                <label
                  key={o.key}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-start justify-between gap-3 ${
                    options[o.key] ? 'border-terracotta-500 bg-terracotta-50/50' : 'border-sand-200 bg-white hover:border-sand-300'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={Boolean(options[o.key])}
                      onChange={(e) => setOptions({ ...options, [o.key]: e.target.checked })}
                      className="w-4 h-4 mt-1 rounded text-terracotta-600 focus:ring-terracotta-500"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs sm:text-sm text-petrol-950">{o.label}</span>
                        {o.badge && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">{o.badge}</span>
                        )}
                      </div>
                      <p className="text-xs text-stone-500 mt-0.5">{o.description}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs font-bold text-petrol-950">
                      {o.per === 'jour' ? `+${o.price} $ / jour` : `${o.price} $ forfait`}
                    </span>
                    {several ? (
                      <span className="block text-[10px] text-stone-500">({optionPrice(o, days) * cars.length} $ en tout)</span>
                    ) : o.per === 'jour' && (
                      <span className="block text-[10px] text-stone-400">({optionPrice(o, days)} $ pour {days} j)</span>
                    )}
                  </div>
                </label>
              ))}
            </div>
          )}

          {/* STEP 3: Conducteur Principal */}
          {step === 3 && (
            <div className="space-y-4">
              <p className="text-xs text-stone-600 mb-2">
                Ces informations sont nécessaires pour éditer votre reçu et votre contrat et bloquer le véhicule à votre nom.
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
                  <label className="text-[11px] font-semibold text-stone-700 block mb-1">Nom *</label>
                  <input
                    type="text"
                    value={driver.lastName}
                    onChange={(e) => setDriver({ ...driver, lastName: e.target.value })}
                    placeholder="Ex: Clinton"
                    className={`w-full p-2.5 rounded-xl border text-xs sm:text-sm ${errors.lastName ? 'border-rose-500' : 'border-sand-300'}`}
                  />
                  {errors.lastName && <span className="text-[10px] text-rose-500">{errors.lastName}</span>}
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-stone-700 block mb-1">Prénom *</label>
                  <input
                    type="text"
                    value={driver.firstName}
                    onChange={(e) => setDriver({ ...driver, firstName: e.target.value })}
                    placeholder="Ex: Franklin"
                    className={`w-full p-2.5 rounded-xl border text-xs sm:text-sm ${errors.firstName ? 'border-rose-500' : 'border-sand-300'}`}
                  />
                  {errors.firstName && <span className="text-[10px] text-rose-500">{errors.firstName}</span>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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

              <PrivacyNotice purpose="traiter votre demande et tenir la comptabilité du jeu" keptAfter="la fin de la réservation" />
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
                    Votre demande est prête à partir
                  </strong>
                  <span>
                    Nous gardons vos dates 3 jours et nous vous appelons pour confirmer.
                  </span>
                </div>
              </div>

              {/* Order breakdown */}
              <div className="bg-sand-50 p-4 rounded-2xl border border-sand-200 text-xs space-y-2">
                {rentals.map(({ car, billed, price }) => (
                  <div key={car.id} className="flex justify-between gap-4 text-stone-600">
                    <span>Véhicule : {car.name} ({durationLabel(days, billed)})</span>
                    <span className="font-semibold text-petrol-950 whitespace-nowrap">{price} $</span>
                  </div>
                ))}

                {RENTAL_OPTIONS.filter((o) => options[o.key]).map((o) => (
                  <div key={o.key} className="flex justify-between text-stone-600">
                    <span>{o.label}{several && ` (${cars.length} véhicules)`}</span>
                    <span className="font-semibold text-petrol-950">+{optionPrice(o, days) * cars.length} $</span>
                  </div>
                ))}

                <div className="pt-2 border-t border-sand-300 flex justify-between text-sm font-bold text-petrol-950">
                  <span>Total estimé à régler sur place :</span>
                  <span className="text-base text-terracotta-600">{totalEstimatedPrice} $</span>
                </div>
                <div className="flex justify-between gap-4 text-stone-700">
                  <span>À prévoir en plus, {several ? `cautions demandées à la remise des clés (${cars.length} véhicules)` : 'caution demandée à la remise des clés'} :</span>
                  <span className="font-semibold text-petrol-950 whitespace-nowrap">{deposits} $</span>
                </div>
              </div>

              {/* Contrat, à lire avant de l'accepter */}
              <details className="rounded-2xl border border-sand-300 text-xs text-stone-700">
                <summary className="p-4 min-h-11 font-semibold text-petrol-950 cursor-pointer">Lire le contrat avec B & W</summary>
                <div className="px-4 pb-4 space-y-3">
                  {CURRENT_ARTICLES.map((article) => (
                    <div key={article.title}>
                      <h4 className="font-bold text-petrol-950">{article.title}</h4>
                      <p className="mt-0.5 leading-relaxed">{article.text}</p>
                    </div>
                  ))}
                  <p className="text-stone-500">{CONTRACT_NOTICE}</p>
                </div>
              </details>

              <div className="space-y-3">
                <TermsCheckbox checked={agreed.terms} onChange={(terms) => setAgreed({ ...agreed, terms })}>
                  Je confirme l'exactitude de mes coordonnées et j'accepte les{' '}
                  <a href="/#conditions" target="_blank" rel="noreferrer" className="font-semibold text-terracotta-700 underline">conditions de réservation</a>
                  {' '}(nouvel onglet). Je note que ma demande est gratuite et que je peux l'annuler sans aucun frais jusqu'à 2 heures avant le départ. Je paie toute la location en une fois à la remise des clés ; <strong className="text-petrol-950">ensuite, elle ne peut plus être annulée ni remboursée, même si je rends le véhicule plus tôt.</strong>
                </TermsCheckbox>
                <TermsCheckbox checked={agreed.liability} onChange={(liability) => setAgreed({ ...agreed, liability })}>
                  {ACCEPT_LIABILITY}
                </TermsCheckbox>
                <TermsCheckbox checked={agreed.disclosure} onChange={(disclosure) => setAgreed({ ...agreed, disclosure })}>
                  {ACCEPT_DISCLOSURE}
                </TermsCheckbox>
              </div>
            </div>
          )}

        </div>

        {submitError && (
          <div className="mx-4 sm:mx-6 mb-3 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">
            {submitError}
          </div>
        )}

        {/* Modal Stepper Navigation Controls */}
        <div className="p-4 sm:p-6 bg-sand-50 border-t border-sand-200 flex items-center justify-between gap-2 m-foot">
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
              disabled={!discord?.user || (step === 1 && Boolean(conflict))}
              className="px-6 py-2.5 rounded-xl bg-petrol-900 hover:bg-petrol-800 disabled:bg-stone-300 disabled:cursor-not-allowed text-white text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
            >
              <span>Continuer</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              onClick={handleConfirm}
              disabled={!discord?.user || !allAgreed || isSubmitting}
              className={`px-6 py-3 rounded-xl font-semibold text-xs sm:text-sm flex items-center gap-2 transition-all shadow-md cursor-pointer ${
                allAgreed
                  ? 'bg-gradient-to-r from-terracotta-600 to-terracotta-500 hover:from-terracotta-500 hover:to-terracotta-400 text-white'
                  : 'bg-stone-300 text-stone-500 cursor-not-allowed'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{isSubmitting ? 'Envoi en cours…' : 'Envoyer ma demande'}</span>
            </button>
          )}
        </div>

      </div>
    </div>
  );
};
