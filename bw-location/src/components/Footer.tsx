import React from 'react';
import { ArrowRight, FileCheck, Phone } from 'lucide-react';
import { CONTACTS, CONTACT_NOTE } from '../data/contacts';
import { Logo } from './Navbar';

interface FooterProps {
  onNavigateToSection: (sectionId: string) => void;
  onOpenManageBooking: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigateToSection, onOpenManageBooking }) => {
  const link = 'text-white/55 hover:text-white transition-colors cursor-pointer text-left';

  return (
    <footer className="relative bg-ink-950 text-bone overflow-hidden">
      {/* Appel à l'action final */}
      <div className="border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <h2 className="font-display text-5xl sm:text-7xl text-white">
            Le moteur
            <br />
            <span className="text-outline">tourne déjà.</span>
          </h2>
          <button
            onClick={() => onNavigateToSection('hero')}
            className="h-14 px-8 rounded-md bg-ember-500 hover:bg-ember-400 text-ink-950 font-bold flex items-center gap-2 transition-colors cursor-pointer self-start lg:self-auto"
          >
            Réserver maintenant
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10">
        <div className="grid grid-cols-2 lg:grid-cols-12 gap-10 mb-14 text-[13px]">
          <div className="col-span-2 lg:col-span-5 space-y-5">
            <Logo variant="full" />
            <p className="text-white/50 leading-relaxed max-w-sm">
              Location de véhicules à San Andreas. Réservez le modèle exact, récupérez vos clés sur place.
            </p>
            <div className="text-[12px] text-white/35 space-y-1">
              <div>Siège : Legion Square, Pillbox Hill, Los Santos</div>
              <div>Agrément loueur n° LS-9428-BW</div>
            </div>
          </div>

          <div className="lg:col-span-2 sm:space-y-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35 mb-4">Navigation</div>
            {[
              ['flotte', 'Catalogue'],
              ['immobilier', 'Immobilier'],
              ['collections', 'Collections'],
              ['sans-prepaiement', 'Engagements'],
              ['comment-ca-marche', 'Comment ça marche'],
              ['faq', 'FAQ'],
              ['proposer', 'Louer mon véhicule'],
            ].map(([id, label]) => (
              <div key={id}>
                <button onClick={() => onNavigateToSection(id)} className={`${link} max-sm:min-h-10`}>{label}</button>
              </div>
            ))}
          </div>

          <div className="lg:col-span-2 sm:space-y-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35 mb-4">Espace client</div>
            <button onClick={onOpenManageBooking} className="max-sm:min-h-10 flex items-center gap-1.5 text-ember-400 hover:text-ember-300 font-semibold cursor-pointer">
              <FileCheck className="w-3.5 h-3.5" />
              Mes réservations
            </button>
            <div className="text-white/35">Comptes entreprises & factions</div>
          </div>

          <div className="col-span-2 lg:col-span-3 space-y-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35 mb-4">Contact</div>
            {CONTACTS.map((c) => (
              <a key={c.phone} href={`tel:${c.phone.replace(/[^0-9]/g, '')}`} className="max-sm:py-1.5 flex items-start gap-2 text-white/55 hover:text-white">
                <Phone className="w-3.5 h-3.5 text-ember-500 mt-0.5" />
                <span>
                  <span className="font-mono text-white/80">{c.phone}</span> · {c.name}
                  <span className="block text-[12px] text-white/35">{c.role}</span>
                </span>
              </a>
            ))}
            <p className="text-[12px] text-white/40 leading-relaxed pt-1">{CONTACT_NOTE}</p>
          </div>
        </div>

        <div className="pt-8 border-t border-white/10 text-[12px] text-white/35 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>© 2026 B&W · Los Santos. Site de jeu de rôle.</div>
          <div className="flex max-sm:flex-wrap max-sm:justify-center items-center gap-x-5 max-sm:*:py-2.5">
            <button onClick={() => onNavigateToSection('conditions')} className="hover:text-white/70 cursor-pointer">Conditions de réservation</button>
            <button onClick={() => onNavigateToSection('confidentialite')} className="hover:text-white/70 cursor-pointer">Données personnelles</button>
            <button onClick={() => onNavigateToSection('mentions-legales')} className="hover:text-white/70 cursor-pointer">Mentions légales</button>
            <button onClick={() => onNavigateToSection('cookies')} className="hover:text-white/70 cursor-pointer">Politique de cookies</button>
          </div>
        </div>
      </div>

      {/* Grand monogramme en filigrane */}
      <div aria-hidden="true" className="pointer-events-none select-none font-display text-[22vw] leading-[0.75] text-white/[0.025] text-center -mb-[3vw]">
        B&W
      </div>
    </footer>
  );
};
