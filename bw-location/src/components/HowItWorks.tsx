import React from 'react';
import { 
  Car, 
  CheckCircle2, 
  FileText, 
  Key, 
  ArrowRight,
  ShieldCheck,
  Sparkles
} from 'lucide-react';

export const HowItWorks: React.FC = () => {
  const steps = [
    {
      step: '01',
      title: 'Sélectionnez votre modèle',
      desc: 'Parcourez notre flotte de véhicules 2025/2026. Berlines raffinées, SUV premium ou 100% électriques avec kilométrage inclus.',
      icon: Car
    },
    {
      step: '02',
      title: 'Confirmez votre créneau',
      desc: 'Indiquez vos dates, votre agence de départ et vos coordonnées en quelques secondes.',
      icon: ShieldCheck
    },
    {
      step: '03',
      title: 'Recevez votre Bon avec QR Code',
      desc: 'Votre référence de dossier et votre Bon officiel sont générés instantanément. Imprimez-le ou enregistrez-le sur mobile.',
      icon: FileText
    },
    {
      step: '04',
      title: 'Inspectez & Réglez en agence',
      desc: 'Retirez vos clés en moins de 5 minutes au comptoir express. Réglez par CB, Amex, virement ou facture pro.',
      icon: Key
    }
  ];

  return (
    <section id="comment-ca-marche" className="py-20 bg-white border-b border-sand-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sand-200 text-petrol-900 text-xs font-semibold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5 text-terracotta-600" />
            Parcours Client Sans Friction
          </div>
          <h2 className="text-3xl sm:text-4xl font-serif font-bold text-petrol-950">
            Comment fonctionne la location chez B & W ?
          </h2>
          <p className="mt-4 text-stone-600 text-base sm:text-lg">
            Un processus simple et rapide pour prendre la route à Los Santos en toute sérénité.
          </p>
        </div>

        {/* Steps Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 relative">
          {steps.map((s, index) => {
            const Icon = s.icon;
            return (
              <div 
                key={s.step} 
                className="relative bg-sand-50/80 rounded-2xl p-6 border border-sand-200 flex flex-col group hover:border-terracotta-400 hover:bg-white hover:shadow-lg transition-all"
              >
                {/* Step number badge */}
                <div className="flex items-center justify-between mb-4">
                  <span className="w-10 h-10 rounded-xl bg-petrol-900 text-sand-100 flex items-center justify-center font-bold font-serif text-sm group-hover:bg-terracotta-600 transition-colors">
                    {s.step}
                  </span>
                  <div className="w-9 h-9 rounded-xl bg-white border border-sand-200 flex items-center justify-center text-stone-600 group-hover:text-terracotta-600 transition-colors">
                    <Icon className="w-4 h-4" />
                  </div>
                </div>

                <h3 className="text-base font-bold text-petrol-950 font-serif mb-2">
                  {s.title}
                </h3>
                <p className="text-xs text-stone-600 leading-relaxed">
                  {s.desc}
                </p>

                {index < 3 && (
                  <div className="hidden lg:block absolute -right-4 top-1/2 -translate-y-1/2 z-10 text-sand-400">
                    <ArrowRight className="w-6 h-6" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Bottom guarantee badge */}
        <div className="mt-14 max-w-2xl mx-auto p-4 rounded-2xl bg-petrol-900 text-sand-100 flex items-center justify-between gap-4 text-xs shadow-md">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>
              <strong>Garantie B & W :</strong> En cas d'annulation jusqu'à 2 heures avant le départ, aucune pénalité et aucune justification demandée.
            </span>
          </div>
        </div>

      </div>
    </section>
  );
};
