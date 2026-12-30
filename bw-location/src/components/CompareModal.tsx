import { Logo } from './ui/Logo';
import React from 'react';
import { useBackToClose } from '../utils/useBackToClose';
import { useDialog } from '../utils/useDialog';
import { Car } from '../types';
import { 
  X, 
  Check, 
  Users, 
  Briefcase, 
  Gauge, 
  Zap, 
  Fuel, 
  ShieldCheck, 
  ArrowRight
} from 'lucide-react';

interface CompareModalProps {
  cars: Car[];
  onClose: () => void;
  onBookCar: (car: Car) => void;
  onRemoveFromCompare: (carId: string) => void;
}

export const CompareModal: React.FC<CompareModalProps> = ({
  cars,
  onClose,
  onBookCar,
  onRemoveFromCompare
}) => {
  useBackToClose(cars.length > 0, onClose);
  const dialog = useDialog(cars.length > 0, 'Comparateur de véhicules', onClose);

  if (cars.length === 0) return null;

  return (
    <div {...dialog} className="outline-none fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-xs overflow-y-auto m-overlay">
      <div className="relative w-full max-w-5xl bg-white rounded-3xl shadow-2xl border border-sand-300 overflow-hidden my-6 m-panel">
        
        {/* Header */}
        <div className="bg-petrol-950 text-white p-4 sm:p-6 gap-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Logo className="shrink-0 max-sm:h-10!" />
            <div>
              <h2 className="text-lg max-sm:leading-tight sm:text-2xl font-serif font-bold text-sand-50">
                Comparateur de véhicules
              </h2>
              <p className="hidden sm:block text-xs text-sand-300">
                Comparez côte à côte les caractéristiques techniques, niveaux de préparation et tarifs.
              </p>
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

        {/* Comparison Table Grid */}
        <div className="p-2 sm:p-6 max-h-[70vh] overflow-y-auto overflow-x-auto m-body">
          <table className="w-full text-xs text-left border-collapse max-sm:table-fixed max-sm:break-words sm:min-w-[600px]">
            <thead>
              <tr className="border-b border-sand-200">
                <th className="p-1.5 sm:p-3 font-semibold text-stone-500 w-[23%] sm:w-1/4">Critères</th>
                {cars.map((car) => (
                  <th key={car.id} className="p-1.5 sm:p-3 text-center sm:w-1/4 align-top">
                    <div className="relative inline-block mb-2">
                      <img
                        src={car.image}
                        alt={car.name}
                        className="w-full h-16 sm:w-32 sm:h-20 object-cover rounded-xl shadow-xs mx-auto"
                      />
                      <button
                        onClick={() => onRemoveFromCompare(car.id)}
                        className="absolute -top-1 -right-1 w-7 h-7 sm:w-5 sm:h-5 bg-stone-900 text-white rounded-full flex items-center justify-center text-[10px] hover:bg-rose-600 transition-colors cursor-pointer"
                        title="Retirer"
                      >
                        ✕
                      </button>
                    </div>
                    <div className="font-bold text-petrol-950 text-sm font-serif">{car.name}</div>
                    <div className="text-[11px] text-terracotta-600 font-semibold">{car.pricePerDay} $ / jour</div>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-sand-200 text-stone-700">
              <tr>
                <td className="p-1.5 sm:p-3 font-semibold text-stone-500">Catégorie</td>
                {cars.map(car => (
                  <td key={car.id} className="p-1.5 sm:p-3 text-center font-medium">{car.category}</td>
                ))}
              </tr>

              <tr className="bg-sand-50/50">
                <td className="p-1.5 sm:p-3 font-semibold text-stone-500">Carburant</td>
                {cars.map(car => (
                  <td key={car.id} className="p-1.5 sm:p-3 text-center">
                    <span className="font-bold text-petrol-950">{car.fuelType}</span>
                  </td>
                ))}
              </tr>

              {/* GTA Tuning Specs Row */}
              <tr className="bg-petrol-950 text-white">
                <td className="p-1.5 sm:p-3 font-bold text-terracotta-400">Tuning Moteur (EMS)</td>
                {cars.map(car => (
                  <td key={car.id} className="p-1.5 sm:p-3 text-center">
                    <span className="font-bold text-terracotta-400">
                      Niveau {car.tuning?.engineLevel || 3} / 5
                    </span>
                  </td>
                ))}
              </tr>

              <tr className="bg-petrol-900 text-white">
                <td className="p-1.5 sm:p-3 font-bold text-amber-400">Tuning Transmission</td>
                {cars.map(car => (
                  <td key={car.id} className="p-1.5 sm:p-3 text-center">
                    <span className="font-bold text-amber-400">
                      Niveau {car.tuning?.transmissionLevel || 3} / 5
                    </span>
                  </td>
                ))}
              </tr>

              <tr className="bg-petrol-950 text-white">
                <td className="p-1.5 sm:p-3 font-bold text-rose-400">Tuning Freins</td>
                {cars.map(car => (
                  <td key={car.id} className="p-1.5 sm:p-3 text-center">
                    <span className="font-bold text-rose-400">
                      Niveau {car.tuning?.brakesLevel || 3} / 5
                    </span>
                  </td>
                ))}
              </tr>

              <tr className="bg-petrol-900 text-white">
                <td className="p-1.5 sm:p-3 font-bold text-emerald-400">Tuning Suspension</td>
                {cars.map(car => (
                  <td key={car.id} className="p-1.5 sm:p-3 text-center">
                    <span className="font-bold text-emerald-400">
                      Niveau {car.tuning?.suspensionLevel || 3} / 5
                    </span>
                  </td>
                ))}
              </tr>

              <tr className="bg-sand-50/50">
                <td className="p-1.5 sm:p-3 font-semibold text-stone-500">Capacité & Coffre</td>
                {cars.map(car => (
                  <td key={car.id} className="p-1.5 sm:p-3 text-center">
                    <div>{car.seats !== null ? `${car.seats} passagers` : 'Non précisé'}</div>
                    {car.luggage !== null && <div className="text-[11px] text-stone-500">{car.luggage} grandes valises</div>}
                  </td>
                ))}
              </tr>


              <tr className="bg-sand-50/50">
                <td className="p-1.5 sm:p-3 font-semibold text-stone-500">Caution</td>
                {cars.map(car => (
                  <td key={car.id} className="p-1.5 sm:p-3 text-center font-bold text-petrol-950">{car.depositAmount} $</td>
                ))}
              </tr>

              <tr>
                <td className="p-1.5 sm:p-3 font-semibold text-stone-500">Kilométrage inclus</td>
                {cars.map(car => (
                  <td key={car.id} className="p-1.5 sm:p-3 text-center text-emerald-700 font-medium">{car.includedKm}</td>
                ))}
              </tr>

              <tr className="bg-sand-50/50">
                <td className="p-1.5 sm:p-3 font-semibold text-stone-500">Équipements phares</td>
                {cars.map(car => (
                  <td key={car.id} className="p-1.5 sm:p-3 text-left">
                    <ul className="space-y-1 text-[11px]">
                      {car.features.slice(0, 3).map((feat, i) => (
                        <li key={i} className="flex items-center gap-1 text-stone-600">
                          <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                          <span className="min-w-0 sm:truncate">{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </td>
                ))}
              </tr>

              <tr>
                <td className="p-1.5 sm:p-3 font-semibold text-stone-500">Action</td>
                {cars.map(car => (
                  <td key={car.id} className="p-1.5 sm:p-3 text-center">
                    <button
                      onClick={() => {
                        onClose();
                        onBookCar(car);
                      }}
                      className="w-full sm:w-auto min-h-11 sm:min-h-0 px-1 sm:px-4 py-2 bg-terracotta-600 hover:bg-terracotta-700 text-white rounded-xl font-semibold shadow-xs flex items-center justify-center gap-1.5 mx-auto transition-all cursor-pointer"
                    >
                      <span>Réserver</span>
                      <ArrowRight className="hidden sm:block w-3 h-3" />
                    </button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="p-4 bg-sand-50 border-t border-sand-200 text-right m-foot">
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2 rounded-xl border border-sand-300 text-stone-700 text-xs font-semibold hover:bg-sand-100 cursor-pointer"
          >
            Fermer le comparateur
          </button>
        </div>

      </div>
    </div>
  );
};
