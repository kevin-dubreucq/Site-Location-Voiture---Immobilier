import React, { useState, useEffect } from 'react';
import { Car, CarCategory, FuelType, DEFAULT_COLLECTIONS, DEFAULT_CATEGORIES } from '../types';
import { 
  X, 
  Plus, 
  Image as ImageIcon, 
  Check, 
  Sparkles, 
  Car as CarIcon, 
  Zap, 
  Fuel, 
  Gauge, 
  Users, 
  Briefcase, 
  ShieldCheck,
  Eye
} from 'lucide-react';

interface AddCarModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddCar: (newCar: Car) => void;
  onUpdateCar?: (updatedCar: Car) => void;
  carToEdit?: Car | null;
  categories?: string[];
  collections?: string[];
}

// Preset photo options to easily choose without typing a long URL
const PHOTO_PRESETS = [
  {
    label: 'Grotti Itali RSX',
    brand: 'Grotti',
    url: 'https://images.unsplash.com/photo-1583121274602-3e2820c69888?auto=format&fit=crop&w=1200&q=80',
    category: 'Sport & Supercars' as CarCategory
  },
  {
    label: 'Pegassi Toros',
    brand: 'Pegassi',
    url: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80',
    category: 'SUV & Baroudeurs' as CarCategory
  },
  {
    label: 'Pfister Comet S2',
    brand: 'Pfister',
    url: 'https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&w=1200&q=80',
    category: 'Sport & Supercars' as CarCategory
  },
  {
    label: 'Truffade Thrax',
    brand: 'Truffade',
    url: 'https://images.unsplash.com/photo-1544829099-b9a0c07fad1a?auto=format&fit=crop&w=1200&q=80',
    category: 'Sport & Supercars' as CarCategory
  },
  {
    label: 'Benefactor Krieger',
    brand: 'Benefactor',
    url: 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1200&q=80',
    category: 'Sport & Supercars' as CarCategory
  },
  {
    label: 'Übermacht Cypher',
    brand: 'Übermacht',
    url: 'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1200&q=80',
    category: 'Sport & Supercars' as CarCategory
  }
];

export const AddCarModal: React.FC<AddCarModalProps> = ({
  isOpen,
  onClose,
  onAddCar,
  onUpdateCar,
  carToEdit = null,
  categories = [...DEFAULT_CATEGORIES],
  collections = [...DEFAULT_COLLECTIONS],
}) => {
  const isEditing = Boolean(carToEdit);

  const [brand, setBrand] = useState('Grotti');
  const [model, setModel] = useState('Itali RSX V8 Bi-Turbo Hybrid');
  const [name, setName] = useState('Grotti Itali RSX');
  const [category, setCategory] = useState<CarCategory>(categories[0] || 'Sport & Supercars');
  const [collection, setCollection] = useState<string>(collections[0] || DEFAULT_COLLECTIONS[0]);
  const [customCollection, setCustomCollection] = useState<string>('');
  const [pricePerDay, setPricePerDay] = useState<number>(290);
  const [originalPrice, setOriginalPrice] = useState<number>(340);
  const [fuelType, setFuelType] = useState<FuelType>('Thermique');

  // GTA Los Santos Customs Tuning Specs (Niveaux 1 à 5)
  const [engineLevel, setEngineLevel] = useState<number>(5);
  const [transmissionLevel, setTransmissionLevel] = useState<number>(5);
  const [brakesLevel, setBrakesLevel] = useState<number>(5);
  const [suspensionLevel, setSuspensionLevel] = useState<number>(4);
  const [turbo, setTurbo] = useState<boolean>(true);

  const [seats, setSeats] = useState<number>(2);
  const [doors, setDoors] = useState<number>(2);
  const [luggage, setLuggage] = useState<number>(2);
  const [depositAmount, setDepositAmount] = useState<number>(2000);
  const [includedKm, setIncludedKm] = useState('Kilométrage illimité');
  const [tag, setTag] = useState('Supercar GTA 5');
  const [highlightText, setHighlightText] = useState('Le monstre de course de Grotti pour régner sur les avenues de Los Santos.');
  const [image, setImage] = useState(PHOTO_PRESETS[0].url);
  const [featuresInput, setFeaturesInput] = useState('Full Tuning EMS Niveau 5, Aileron aéro-actif, Freins céramique, Intérieur carbone, Turbo Los Santos Customs');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isOpen) return;
    if (carToEdit) {
      setBrand(carToEdit.brand);
      setModel(carToEdit.model);
      setName(carToEdit.name);
      setCategory(carToEdit.category);
      const col = carToEdit.collection || collections[0] || DEFAULT_COLLECTIONS[0];
      if (collections.includes(col)) {
        setCollection(col);
        setCustomCollection('');
      } else {
        setCollection('__custom__');
        setCustomCollection(col);
      }
      setPricePerDay(carToEdit.pricePerDay);
      setOriginalPrice(carToEdit.originalPrice || 0);
      setFuelType(carToEdit.fuelType);
      setEngineLevel(carToEdit.tuning?.engineLevel ?? 3);
      setTransmissionLevel(carToEdit.tuning?.transmissionLevel ?? 3);
      setBrakesLevel(carToEdit.tuning?.brakesLevel ?? 3);
      setSuspensionLevel(carToEdit.tuning?.suspensionLevel ?? 3);
      setTurbo(Boolean(carToEdit.tuning?.turbo));
      setSeats(carToEdit.seats);
      setDoors(carToEdit.doors);
      setLuggage(carToEdit.luggage);
      setDepositAmount(carToEdit.depositAmount);
      setIncludedKm(carToEdit.includedKm);
      setTag(carToEdit.tag || '');
      setHighlightText(carToEdit.highlightText);
      setImage(carToEdit.image);
      setFeaturesInput(carToEdit.features.join(', '));
      setErrors({});
    } else {
      setBrand('Grotti');
      setModel('Itali RSX V8 Bi-Turbo Hybrid');
      setName('Grotti Itali RSX');
      setCategory(categories[0] || 'Sport & Supercars');
      setCollection(collections[0] || DEFAULT_COLLECTIONS[0]);
      setCustomCollection('');
      setPricePerDay(290);
      setOriginalPrice(340);
      setFuelType('Thermique');
      setEngineLevel(5);
      setTransmissionLevel(5);
      setBrakesLevel(5);
      setSuspensionLevel(4);
      setTurbo(true);
      setSeats(2);
      setDoors(2);
      setLuggage(2);
      setDepositAmount(2000);
      setIncludedKm('Kilométrage illimité');
      setTag('Supercar GTA 5');
      setHighlightText('Le monstre de course de Grotti pour régner sur les avenues de Los Santos.');
      setImage(PHOTO_PRESETS[0].url);
      setFeaturesInput('Full Tuning EMS Niveau 5, Aileron aéro-actif, Freins céramique, Intérieur carbone, Turbo Los Santos Customs');
      setErrors({});
    }
  }, [isOpen, carToEdit]);

  if (!isOpen) return null;

  const validate = () => {
    const err: Record<string, string> = {};
    if (!name.trim()) err.name = 'Le nom du véhicule est requis';
    if (!brand.trim()) err.brand = 'La marque est requise';
    if (!model.trim()) err.model = 'Le modèle est requis';
    if (pricePerDay <= 0) err.price = 'Le prix doit être supérieur à 0';
    if (!image.trim()) err.image = 'Une URL d’image est requise';
    setErrors(err);
    return Object.keys(err).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const featureList = featuresInput
      .split(',')
      .map(f => f.trim())
      .filter(f => f.length > 0);

    const carData: Car = {
      id: carToEdit ? carToEdit.id : `car-${Date.now()}`,
      name,
      brand,
      model,
      category,
      collection: collection === '__custom__' ? (customCollection.trim() || collections[0] || DEFAULT_COLLECTIONS[0]) : collection,
      pricePerDay: Number(pricePerDay),
      originalPrice: originalPrice && Number(originalPrice) > 0 ? Number(originalPrice) : undefined,
      tuning: {
        engineLevel: Number(engineLevel),
        transmissionLevel: Number(transmissionLevel),
        brakesLevel: Number(brakesLevel),
        suspensionLevel: Number(suspensionLevel),
        turbo
      },
      seats: Number(seats),
      doors: Number(doors),
      luggage: Number(luggage),
      fuelType,
      image,
      gallery: carToEdit?.gallery && carToEdit.gallery.length > 0 ? [image, ...carToEdit.gallery.slice(1)] : [image],
      features: featureList.length > 0 ? featureList : ['Climatisation automatique', 'GPS tactile', 'Assistance 24/7'],
      rating: carToEdit ? carToEdit.rating : 4.95,
      reviewsCount: carToEdit ? carToEdit.reviewsCount : 1,
      tag: tag.trim() || undefined,
      depositAmount: Number(depositAmount),
      includedKm,
      available: carToEdit ? carToEdit.available : true,
      highlightText
    };

    if (isEditing && onUpdateCar) {
      onUpdateCar(carData);
    } else {
      onAddCar(carData);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-sand-300 overflow-hidden my-6">
        
        {/* Header */}
        <div className="bg-petrol-950 text-white p-5 sm:p-6 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-terracotta-500 text-white">
                ESPACE GESTION
              </span>
              <span className="text-sand-400 text-xs">• {isEditing ? 'Modification complète' : 'Formulaire d\'ajout'}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-sand-50">
              {isEditing ? `Modifier : ${carToEdit?.name}` : 'Ajouter un nouveau véhicule à la flotte'}
            </h2>
            <p className="text-sand-300 text-xs mt-0.5">
              {isEditing
                ? 'Modifiez librement toutes les informations, la catégorie, la collection, les tarifs et le tuning.'
                : 'Le véhicule sera immédiatement visible et réservable sur le site B & W.'}
            </p>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Container */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 max-h-[75vh] overflow-y-auto space-y-6">
          
          {/* Main Info */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-petrol-950 font-serif mb-3 flex items-center gap-2">
              <CarIcon className="w-4 h-4 text-terracotta-600" />
              <span>Informations Générales</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-stone-700 block mb-1">Marque GTA 5 *</label>
                <select
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border text-xs sm:text-sm bg-sand-50/50 font-semibold cursor-pointer ${errors.brand ? 'border-rose-500' : 'border-sand-300'}`}
                  required
                >
                  <optgroup label="⭐ Supercars & Luxe GTA">
                    <option value="Grotti">Grotti (Ferrari)</option>
                    <option value="Pegassi">Pegassi (Lamborghini / Pagani)</option>
                    <option value="Pfister">Pfister (Porsche)</option>
                    <option value="Truffade">Truffade (Bugatti)</option>
                    <option value="Progen">Progen (McLaren)</option>
                    <option value="Overflod">Overflod (Koenigsegg)</option>
                    <option value="Dewbauchee">Dewbauchee (Aston Martin)</option>
                    <option value="Lampadati">Lampadati (Maserati / De Tomaso)</option>
                    <option value="Coil">Coil (Tesla / Rimac 100% Élec)</option>
                    <option value="Ocelot">Ocelot (Jaguar / Lotus)</option>
                  </optgroup>
                  <optgroup label="🇩🇪 Allemandes & Exécutives">
                    <option value="Benefactor">Benefactor (Mercedes / AMG / Maybach)</option>
                    <option value="Übermacht">Übermacht (BMW / Alpina)</option>
                    <option value="Obey">Obey (Audi / Audi Sport)</option>
                    <option value="Enus">Enus (Bentley / Rolls-Royce)</option>
                    <option value="Vulcar">Vulcar (Volvo)</option>
                  </optgroup>
                  <optgroup label="🇺🇸 Muscle & Américaines">
                    <option value="Bravado">Bravado (Dodge / SRT Hellcat)</option>
                    <option value="Vapid">Vapid (Ford / Shelby)</option>
                    <option value="Declasse">Declasse (Chevrolet)</option>
                    <option value="Albany">Albany (Cadillac)</option>
                    <option value="Invetero">Invetero (Corvette)</option>
                    <option value="Imponte">Imponte (Pontiac)</option>
                  </optgroup>
                  <optgroup label="🇯🇵 Japonaises & JDM Tuners">
                    <option value="Annis">Annis (Nissan / Nismo)</option>
                    <option value="Karin">Karin (Toyota / Subaru)</option>
                    <option value="Dinka">Dinka (Honda / Acura)</option>
                  </optgroup>
                  <optgroup label="🏜️ Tout-Terrain & Utilitaires">
                    <option value="Gallivanter">Gallivanter (Land Rover / Range)</option>
                    <option value="Canis">Canis (Jeep)</option>
                    <option value="Mammoth">Mammoth (Hummer)</option>
                    <option value="Weeny">Weeny (Mini Cooper)</option>
                    <option value="Bollokan">Bollokan (Hyundai)</option>
                    <option value="BF">BF (Buggy Tout-Terrain)</option>
                  </optgroup>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-stone-700 block mb-1">Nom commercial affiché *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Audi RS6 Avant"
                  className={`w-full p-2.5 rounded-xl border text-xs sm:text-sm bg-sand-50/50 ${errors.name ? 'border-rose-500' : 'border-sand-300'}`}
                  required
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-stone-700 block mb-1">Modèle complet & finition *</label>
                <input
                  type="text"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="Ex: RS6 Avant Performance 630 ch"
                  className={`w-full p-2.5 rounded-xl border text-xs sm:text-sm bg-sand-50/50 ${errors.model ? 'border-rose-500' : 'border-sand-300'}`}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-3">
              <div>
                <label className="text-[11px] font-semibold text-stone-700 block mb-1">Catégorie *</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as CarCategory)}
                  className="w-full p-2.5 rounded-xl border border-sand-300 text-xs sm:text-sm bg-sand-50/50 cursor-pointer"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                  {!categories.includes(category) && category && (
                    <option value={category}>{category}</option>
                  )}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-stone-700 block mb-1">Collection *</label>
                <select
                  value={collection}
                  onChange={(e) => setCollection(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-sand-300 text-xs sm:text-sm bg-sand-50/50 font-semibold text-petrol-950 cursor-pointer"
                >
                  {collections.map((col) => (
                    <option key={col} value={col}>{col}</option>
                  ))}
                  <option value="__custom__">+ Créer une nouvelle collection...</option>
                </select>
                {collection === '__custom__' && (
                  <input
                    type="text"
                    value={customCollection}
                    onChange={(e) => setCustomCollection(e.target.value)}
                    placeholder="Nom de la collection..."
                    className="w-full mt-2 p-2 rounded-xl border border-terracotta-400 text-xs bg-white focus:outline-hidden"
                    required
                  />
                )}
              </div>

              <div>
                <label className="text-[11px] font-semibold text-stone-700 block mb-1">Badge d'accroche (Tag)</label>
                <input
                  type="text"
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                  placeholder="Ex: Nouveau 2026, Coup de cœur"
                  className="w-full p-2.5 rounded-xl border border-sand-300 text-xs sm:text-sm bg-sand-50/50"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-stone-700 block mb-1">Slogan court</label>
                <input
                  type="text"
                  value={highlightText}
                  onChange={(e) => setHighlightText(e.target.value)}
                  placeholder="Ex: Performance pure et luxe scandinave"
                  className="w-full p-2.5 rounded-xl border border-sand-300 text-xs sm:text-sm bg-sand-50/50"
                />
              </div>
            </div>
          </div>

          {/* Tarification & Caution */}
          <div className="border-t border-sand-200 pt-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-petrol-950 font-serif mb-3 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Tarification & Conditions en Agence</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-stone-700 block mb-1">Prix par jour (€) *</label>
                <input
                  type="number"
                  min="20"
                  max="2000"
                  value={pricePerDay}
                  onChange={(e) => setPricePerDay(Number(e.target.value))}
                  className="w-full p-2.5 rounded-xl border border-sand-300 text-xs sm:text-sm bg-sand-50/50 font-bold text-petrol-950"
                  required
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-stone-700 block mb-1">Prix barré / d'origine (€)</label>
                <input
                  type="number"
                  min="0"
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(Number(e.target.value))}
                  placeholder="Ex: 260"
                  className="w-full p-2.5 rounded-xl border border-sand-300 text-xs sm:text-sm bg-sand-50/50"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-stone-700 block mb-1">Caution en agence (€)</label>
                <input
                  type="number"
                  min="200"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(Number(e.target.value))}
                  className="w-full p-2.5 rounded-xl border border-sand-300 text-xs sm:text-sm bg-sand-50/50"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-stone-700 block mb-1">Kilométrage inclus</label>
                <input
                  type="text"
                  value={includedKm}
                  onChange={(e) => setIncludedKm(e.target.value)}
                  placeholder="Ex: 350 km / jour ou Illimité"
                  className="w-full p-2.5 rounded-xl border border-sand-300 text-xs sm:text-sm bg-sand-50/50"
                />
              </div>
            </div>
          </div>

          {/* Performance Tuning GTA Los Santos Customs (1 à 5) */}
          <div className="border-t border-sand-200 pt-4 bg-petrol-950 -mx-5 sm:-mx-6 px-5 sm:px-6 py-4 text-white">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-terracotta-500 animate-pulse"></span>
                <h3 className="text-xs font-bold uppercase tracking-wider text-sand-100 font-serif">
                  Configurations GTA / Tuning Los Santos Customs (Niveaux 1 à 5)
                </h3>
              </div>
              <label className="flex items-center gap-2 text-xs text-sand-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={turbo}
                  onChange={(e) => setTurbo(e.target.checked)}
                  className="w-4 h-4 rounded text-terracotta-600 focus:ring-terracotta-500 border-petrol-700 bg-petrol-800"
                />
                <span className="font-semibold text-terracotta-400">Turbo Équipé</span>
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              {/* Niveau Moteur */}
              <div className="bg-petrol-900/90 p-3 rounded-xl border border-petrol-800 space-y-1.5">
                <label className="text-[11px] font-semibold text-sand-300 block">
                  Niveau Moteur (EMS)
                </label>
                <select
                  value={engineLevel}
                  onChange={(e) => setEngineLevel(Number(e.target.value))}
                  className="w-full p-2 rounded-lg bg-petrol-950 border border-petrol-700 text-sand-100 font-bold font-mono focus:outline-hidden"
                >
                  <option value={1}>Niveau 1 (Origine)</option>
                  <option value={2}>Niveau 2 (Stage 1)</option>
                  <option value={3}>Niveau 3 (Stage 2)</option>
                  <option value={4}>Niveau 4 (Stage 3)</option>
                  <option value={5}>Niveau 5 (Full Compétition)</option>
                </select>
                <div className="flex gap-1 pt-1">
                  {[1, 2, 3, 4, 5].map((lvl) => (
                    <div
                      key={lvl}
                      className={`h-1.5 flex-1 rounded-xs ${lvl <= engineLevel ? 'bg-terracotta-500' : 'bg-petrol-800'}`}
                    />
                  ))}
                </div>
              </div>

              {/* Niveau Transmission */}
              <div className="bg-petrol-900/90 p-3 rounded-xl border border-petrol-800 space-y-1.5">
                <label className="text-[11px] font-semibold text-sand-300 block">
                  Niveau Transmission
                </label>
                <select
                  value={transmissionLevel}
                  onChange={(e) => setTransmissionLevel(Number(e.target.value))}
                  className="w-full p-2 rounded-lg bg-petrol-950 border border-petrol-700 text-sand-100 font-bold font-mono focus:outline-hidden"
                >
                  <option value={1}>Niveau 1 (Origine)</option>
                  <option value={2}>Niveau 2 (Rue)</option>
                  <option value={3}>Niveau 3 (Sport)</option>
                  <option value={4}>Niveau 4 (Course)</option>
                  <option value={5}>Niveau 5 (Super Drag)</option>
                </select>
                <div className="flex gap-1 pt-1">
                  {[1, 2, 3, 4, 5].map((lvl) => (
                    <div
                      key={lvl}
                      className={`h-1.5 flex-1 rounded-xs ${lvl <= transmissionLevel ? 'bg-amber-400' : 'bg-petrol-800'}`}
                    />
                  ))}
                </div>
              </div>

              {/* Niveau Freins */}
              <div className="bg-petrol-900/90 p-3 rounded-xl border border-petrol-800 space-y-1.5">
                <label className="text-[11px] font-semibold text-sand-300 block">
                  Niveau Freins
                </label>
                <select
                  value={brakesLevel}
                  onChange={(e) => setBrakesLevel(Number(e.target.value))}
                  className="w-full p-2 rounded-lg bg-petrol-950 border border-petrol-700 text-sand-100 font-bold font-mono focus:outline-hidden"
                >
                  <option value={1}>Niveau 1 (Origine)</option>
                  <option value={2}>Niveau 2 (Rue)</option>
                  <option value={3}>Niveau 3 (Sport)</option>
                  <option value={4}>Niveau 4 (Course)</option>
                  <option value={5}>Niveau 5 (Céramique Pro)</option>
                </select>
                <div className="flex gap-1 pt-1">
                  {[1, 2, 3, 4, 5].map((lvl) => (
                    <div
                      key={lvl}
                      className={`h-1.5 flex-1 rounded-xs ${lvl <= brakesLevel ? 'bg-rose-500' : 'bg-petrol-800'}`}
                    />
                  ))}
                </div>
              </div>

              {/* Niveau Suspension */}
              <div className="bg-petrol-900/90 p-3 rounded-xl border border-petrol-800 space-y-1.5">
                <label className="text-[11px] font-semibold text-sand-300 block">
                  Niveau Suspension
                </label>
                <select
                  value={suspensionLevel}
                  onChange={(e) => setSuspensionLevel(Number(e.target.value))}
                  className="w-full p-2 rounded-lg bg-petrol-950 border border-petrol-700 text-sand-100 font-bold font-mono focus:outline-hidden"
                >
                  <option value={1}>Niveau 1 (Origine)</option>
                  <option value={2}>Niveau 2 (Abaissée)</option>
                  <option value={3}>Niveau 3 (Street)</option>
                  <option value={4}>Niveau 4 (Sportive)</option>
                  <option value={5}>Niveau 5 (Compétition / Slammed)</option>
                </select>
                <div className="flex gap-1 pt-1">
                  {[1, 2, 3, 4, 5].map((lvl) => (
                    <div
                      key={lvl}
                      className={`h-1.5 flex-1 rounded-xs ${lvl <= suspensionLevel ? 'bg-emerald-400' : 'bg-petrol-800'}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Spécifications & Capacités */}
          <div className="border-t border-sand-200 pt-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-petrol-950 font-serif mb-3 flex items-center gap-2">
              <Gauge className="w-4 h-4 text-stone-600" />
              <span>Spécifications & Capacités</span>
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-stone-700 block mb-1">Carburant</label>
                <select
                  value={fuelType}
                  onChange={(e) => setFuelType(e.target.value as FuelType)}
                  className="w-full p-2.5 rounded-xl border border-sand-300 text-xs sm:text-sm bg-sand-50/50"
                >
                  <option value="Thermique">⛽ Thermique</option>
                  <option value="Électrique">⚡ Électrique</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-stone-700 block mb-1">Places (2 à 9)</label>
                <input
                  type="number"
                  min="2"
                  max="9"
                  value={seats}
                  onChange={(e) => setSeats(Number(e.target.value))}
                  className="w-full p-2.5 rounded-xl border border-sand-300 text-xs sm:text-sm bg-sand-50/50"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-stone-700 block mb-1">Portes (2 à 5)</label>
                <input
                  type="number"
                  min="2"
                  max="5"
                  value={doors}
                  onChange={(e) => setDoors(Number(e.target.value))}
                  className="w-full p-2.5 rounded-xl border border-sand-300 text-xs sm:text-sm bg-sand-50/50"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-stone-700 block mb-1">Grandes valises</label>
                <input
                  type="number"
                  min="1"
                  max="8"
                  value={luggage}
                  onChange={(e) => setLuggage(Number(e.target.value))}
                  className="w-full p-2.5 rounded-xl border border-sand-300 text-xs sm:text-sm bg-sand-50/50"
                />
              </div>
            </div>
          </div>

          {/* Photo & Presets */}
          <div className="border-t border-sand-200 pt-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-petrol-950 font-serif mb-2 flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-terracotta-600" />
              <span>Visuel du Véhicule</span>
            </h3>

            {/* Presets Quick Selector */}
            <label className="text-[11px] text-stone-500 block mb-2">
              Sélectionnez une photo de prestige en 1 clic ou saisissez une URL personnalisée :
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-3">
              {PHOTO_PRESETS.map((p, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setImage(p.url);
                    if (p.category) setCategory(p.category);
                    if (p.brand) setBrand(p.brand);
                    setName(p.label);
                    setModel(`${p.label} Performance Sport`);
                  }}
                  className={`relative rounded-xl overflow-hidden border-2 transition-all p-0.5 text-left cursor-pointer group ${
                    image === p.url ? 'border-terracotta-600 scale-102 ring-2 ring-terracotta-300' : 'border-sand-300 hover:border-sand-400 opacity-80 hover:opacity-100'
                  }`}
                >
                  <img src={p.url} alt={p.label} className="w-full h-14 object-cover rounded-lg" />
                  <span className="block text-[9px] font-bold text-petrol-950 truncate px-1 pt-0.5">
                    {p.label}
                  </span>
                </button>
              ))}
            </div>

            <div className="relative">
              <input
                type="url"
                value={image}
                onChange={(e) => setImage(e.target.value)}
                placeholder="https://images.unsplash.com/..."
                className={`w-full p-2.5 rounded-xl border text-xs sm:text-sm bg-sand-50/50 ${errors.image ? 'border-rose-500' : 'border-sand-300'}`}
                required
              />
            </div>
          </div>

          {/* Équipements */}
          <div className="border-t border-sand-200 pt-4">
            <label className="text-[11px] font-semibold text-stone-700 block mb-1">
              Équipements de série (séparés par des virgules) :
            </label>
            <textarea
              rows={2}
              value={featuresInput}
              onChange={(e) => setFeaturesInput(e.target.value)}
              placeholder="Toit panoramique, Affichage tête haute, Sièges massants..."
              className="w-full p-2.5 rounded-xl border border-sand-300 text-xs sm:text-sm bg-sand-50/50"
            />
          </div>

          {/* Actions */}
          <div className="border-t border-sand-200 pt-4 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-sand-300 text-stone-700 hover:bg-sand-100 text-xs font-semibold cursor-pointer"
            >
              Annuler
            </button>

            <button
              type="submit"
              className="px-6 py-2.5 bg-gradient-to-r from-terracotta-600 to-terracotta-500 hover:from-terracotta-500 hover:to-terracotta-400 text-white rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-md flex items-center gap-2 cursor-pointer"
            >
              {isEditing ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{isEditing ? 'Enregistrer les modifications' : 'Ajouter ce véhicule à la flotte'}</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
