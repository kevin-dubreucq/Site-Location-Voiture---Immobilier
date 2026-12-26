import React from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { WHY_POINTS } from '../data/content';
import { SectionHeading } from './ui/SectionHeading';

const OTHERS = [
  'Prélèvement immédiat de la totalité du montant lors du clic.',
  'Empreinte de caution bloquée avant même d’avoir vu le véhicule.',
  'Délais de remboursement de 5 à 14 jours en cas d’annulation.',
  'Modèle souvent non garanti : « catégorie similaire » au lieu du modèle choisi.',
];

const BW = [
  ['Modèle exact garanti', 'le véhicule réservé est celui que vous conduisez.'],
  ['Reçu de réservation', 'véhicule bloqué et réservé à votre nom.'],
  ['Annulation flexible', 'un clic suffit jusqu’à 2 h avant le départ. Une fois les clés remises, la location n’est plus remboursable.'],
  ['Règlement sur place', 'inspectez le véhicule avant de payer.'],
];

export const WhyNoPayment: React.FC = () => {
  return (
    <section id="sans-prepaiement" className="relative py-14 sm:py-24 bg-bone text-ink-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          light
          index="03"
          eyebrow="Engagements"
          title={<>Réservez. Inspectez.<br />Payez sur place.</>}
          intro="Pas de paiement en ligne, pas de caution prélevée à l’avance : on vous remet les clés, vous vérifiez le véhicule, puis vous réglez toute la location en une fois."
        />

        {/* 4 engagements */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border-t border-ink-950/15">
          {WHY_POINTS.map((point) => (
            <div key={point.number} className="py-8 lg:pr-8 border-b border-ink-950/15 lg:border-b-0 lg:[&:not(:first-child)]:pl-8 lg:[&:not(:last-child)]:border-r">
              <div className="font-mono text-sm text-ember-600 mb-6">{point.number}</div>
              <h3 className="font-serif font-extrabold text-xl leading-tight mb-3">{point.title}</h3>
              <p className="text-sm text-ink-950/60 leading-relaxed">{point.desc}</p>
            </div>
          ))}
        </div>

        {/* Comparatif */}
        <div className="mt-16 grid grid-cols-1 md:grid-cols-2 rounded-lg overflow-hidden border border-ink-950/15">
          <div className="p-7 sm:p-9 bg-white">
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-950/45 mb-6">Loueurs classiques</div>
            <ul className="space-y-4 text-sm text-ink-950/60">
              {OTHERS.map((o) => (
                <li key={o} className="flex items-start gap-3">
                  <XCircle className="w-4 h-4 text-ink-950/30 shrink-0 mt-0.5" />
                  <span>{o}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="p-7 sm:p-9 bg-ink-950 text-white">
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ember-400 mb-6">Chez B&W</div>
            <ul className="space-y-4 text-sm text-white/65">
              {BW.map(([t, d]) => (
                <li key={t} className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-ember-500 shrink-0 mt-0.5" />
                  <span><strong className="text-white font-semibold">{t} :</strong> {d}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

      </div>
    </section>
  );
};
