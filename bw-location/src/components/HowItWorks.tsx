import React from 'react';
import { Car, CalendarCheck, QrCode, KeyRound, ShieldCheck } from 'lucide-react';
import { SectionHeading } from './ui/SectionHeading';

const STEPS = [
  {
    title: 'Choisissez le modèle',
    desc: 'Parcourez la flotte, comparez la préparation moteur, freins, transmission et suspension.',
    icon: Car,
  },
  {
    title: 'Fixez le créneau',
    desc: 'Dates et coordonnées du conducteur : la demande part en quelques secondes. On vous appelle pour fixer le lieu de retrait.',
    icon: CalendarCheck,
  },
  {
    title: 'Recevez votre reçu',
    desc: 'Référence de dossier et reçu en PDF avec QR code, à garder sur votre téléphone.',
    icon: QrCode,
  },
  {
    title: 'Clés en main',
    desc: 'Inspection du véhicule avec notre équipe, règlement sur place, et c’est parti.',
    icon: KeyRound,
  },
];

export const HowItWorks: React.FC = () => {
  return (
    <section id="comment-ca-marche" className="relative py-14 sm:py-24 bg-ink-950 text-bone border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          index="04"
          eyebrow="Comment ça marche"
          title={<>Quatre étapes,<br /><span className="text-outline">zéro paperasse</span></>}
        />

        <ol className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-px bg-white/10 rounded-lg overflow-hidden border border-white/10">
          {STEPS.map((s, i) => {
            const Icon = s.icon;
            return (
              <li key={s.title} className="relative bg-ink-950 p-7 group hover:bg-ink-900 transition-colors">
                <div className="flex items-center justify-between mb-12">
                  <span className="font-display text-5xl text-white/10 group-hover:text-ember-500 transition-colors">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <Icon className="w-5 h-5 text-ember-500" />
                </div>
                <h3 className="font-serif font-bold text-lg text-white mb-2">{s.title}</h3>
                <p className="text-sm text-white/55 leading-relaxed">{s.desc}</p>
              </li>
            );
          })}
        </ol>

        <div className="mt-6 flex items-start sm:items-center gap-3 text-sm text-white/60">
          <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>
            <strong className="text-white">Garantie B&W :</strong> annulation jusqu’à 2 heures avant le départ, sans pénalité ni justificatif. Une fois les clés remises, la location n’est plus remboursable, même en cas de retour anticipé.
          </span>
        </div>
      </div>
    </section>
  );
};
