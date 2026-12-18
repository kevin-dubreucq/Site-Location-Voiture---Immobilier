import React from 'react';
import { 
  ShieldCheck, 
  CreditCard, 
  RotateCcw, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  FileCheck2, 
  Banknote,
  HelpCircle
} from 'lucide-react';
import { WHY_POINTS } from '../data/content';

export const WhyNoPayment: React.FC = () => {
  return (
    <section id="sans-prepaiement" className="py-20 bg-sand-100/70 border-b border-sand-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-terracotta-100 text-terracotta-700 text-xs font-semibold uppercase tracking-wider mb-3">
            <ShieldCheck className="w-4 h-4 text-terracotta-600" />
            Transparence & Sérénité
          </div>
          <h2 className="text-3xl sm:text-4xl font-serif font-bold text-petrol-950">
            Pourquoi choisir B & W pour vos trajets ?
          </h2>
          <p className="mt-4 text-stone-600 text-base sm:text-lg">
            Une flotte d’exception préparée sur mesure, des tarifs transparents et un retrait express dans tout San Andreas.
          </p>
        </div>

        {/* 4 Pillars Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
          {WHY_POINTS.map((point) => (
            <div 
              key={point.number} 
              className="bg-white rounded-2xl p-6 border border-sand-200 shadow-xs hover:shadow-md transition-shadow relative overflow-hidden group"
            >
              <div className="text-4xl font-serif font-bold text-terracotta-500/25 group-hover:text-terracotta-500/40 transition-colors mb-3">
                {point.number}
              </div>
              <h3 className="text-lg font-bold text-petrol-950 mb-2 font-serif">
                {point.title}
              </h3>
              <p className="text-stone-600 text-sm leading-relaxed">
                {point.desc}
              </p>
            </div>
          ))}
        </div>

        {/* Comparison Table / Two-column comparison */}
        <div className="max-w-4xl mx-auto bg-white rounded-2xl border border-sand-200 shadow-sm overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-2">
            
            {/* Traditional car rentals */}
            <div className="p-6 sm:p-8 bg-stone-50 border-b md:border-b-0 md:border-r border-sand-200">
              <div className="flex items-center gap-2 mb-4">
                <span className="w-7 h-7 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center font-bold text-xs">
                  ✕
                </span>
                <h4 className="font-bold text-stone-700 text-base">Loueurs traditionnels</h4>
              </div>
              <ul className="space-y-3.5 text-xs sm:text-sm text-stone-600">
                <li className="flex items-start gap-2.5">
                  <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <span>Prélèvement immédiat de la totalité du montant lors du clic.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <span>Empreinte de caution bloquée avant même d’avoir vu le véhicule.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <span>Délais de remboursement bancaire de 5 à 14 jours ouvrés en cas d’annulation.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <span>Modèle souvent non garanti : « catégorie similaire » au lieu du modèle choisi.</span>
                </li>
              </ul>
            </div>

            {/* B & W Experience */}
            <div className="p-6 sm:p-8 bg-gradient-to-br from-petrol-900 to-petrol-950 text-white relative">
              <div className="flex items-center gap-2 mb-4">
                <span className="w-7 h-7 rounded-full bg-terracotta-500 text-white flex items-center justify-center font-bold text-xs">
                  ✓
                </span>
                <h4 className="font-bold text-white text-base font-serif">L'expérience B & W</h4>
              </div>
              <ul className="space-y-3.5 text-xs sm:text-sm text-sand-200">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span><strong className="text-white">Modèle exact garanti :</strong> le véhicule réservé est celui que vous conduisez.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span><strong className="text-white">Bon de retrait officiel :</strong> véhicule physiquement bloqué et réservé à votre nom.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span><strong className="text-white">Annulation flexible :</strong> 1 clic suffit jusqu'à 2h avant le départ.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span><strong className="text-white">Règlement au comptoir :</strong> inspectez le véhicule avant de finaliser en agence.</span>
                </li>
              </ul>
            </div>

          </div>

          <div className="bg-sand-50 p-4 border-t border-sand-200 text-center text-xs text-stone-600 flex flex-wrap items-center justify-center gap-4">
            <span className="font-semibold text-petrol-900">Moyens de règlement acceptés en agence le jour du départ :</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-sand-300 text-stone-700">
              <Banknote className="w-3.5 h-3.5 text-emerald-600" />
              Espèces (Cash Los Santos)
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-sand-300 text-stone-700">
              <CreditCard className="w-3.5 h-3.5 text-terracotta-600" />
              Virement Maze Bank
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-sand-300 text-stone-700">
              <FileCheck2 className="w-3.5 h-3.5 text-petrol-700" />
              Facturation Faction / Entreprise
            </span>
          </div>
        </div>

      </div>
    </section>
  );
};
