import React from 'react';
import { 
  Car, 
  ShieldCheck, 
  Phone, 
  Mail, 
  MapPin, 
  CreditCard, 
  Banknote, 
  FileCheck,
  CheckCircle2
} from 'lucide-react';

interface FooterProps {
  onNavigateToSection: (sectionId: string) => void;
  onOpenManageBooking: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigateToSection, onOpenManageBooking }) => {
  return (
    <footer className="bg-petrol-950 text-sand-200 pt-16 pb-12 border-t border-petrol-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Top 4 Trust Badges */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pb-12 mb-12 border-b border-petrol-800/80 text-xs text-sand-300">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-petrol-900 border border-petrol-800 flex items-center justify-center text-terracotta-400 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <strong className="text-white block font-medium">Préparation Customs</strong>
              <span className="text-[11px] text-sand-400">Réglages Niveaux 1 à 5</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-petrol-900 border border-petrol-800 flex items-center justify-center text-terracotta-400 shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <strong className="text-white block font-medium">Annulation 100% libre</strong>
              <span className="text-[11px] text-sand-400">Sans frais jusqu'à 2h avant</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-petrol-900 border border-petrol-800 flex items-center justify-center text-terracotta-400 shrink-0">
              <Car className="w-5 h-5" />
            </div>
            <div>
              <strong className="text-white block font-medium">Flotte 2025/2026</strong>
              <span className="text-[11px] text-sand-400">Véhicules neufs & entretenus</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-petrol-900 border border-petrol-800 flex items-center justify-center text-terracotta-400 shrink-0">
              <Phone className="w-5 h-5" />
            </div>
            <div>
              <strong className="text-white block font-medium">Assistance 24/7</strong>
              <span className="text-[11px] text-sand-400">Dépannage & conciergerie</span>
            </div>
          </div>
        </div>

        {/* Main Footer Content */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 mb-12">
          
          {/* Brand Info */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-petrol-900 border border-petrol-800 flex items-center justify-center text-white">
                <Car className="w-5 h-5 text-terracotta-400" />
              </div>
              <div>
                <span className="font-serif font-bold text-xl text-sand-50 tracking-tight">B & W</span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-terracotta-500/20 text-terracotta-400 ml-1.5 uppercase">
                  Los Santos
                </span>
              </div>
            </div>

            <p className="text-xs text-sand-300 leading-relaxed max-w-sm">
              La plateforme de location de véhicules haut de gamme et préparés Los Santos Customs à San Andreas. Réservez votre modèle en toute transparence et récupérez vos clés dans l'une de nos 6 agences.
            </p>

            <div className="pt-2 text-xs text-sand-400 space-y-1">
              <div>Siège social : Legion Square, Pillbox Hill, Los Santos</div>
              <div>Agrément loueur professionnel n° LS-9428-BW</div>
            </div>
          </div>

          {/* Quick Links */}
          <div className="text-xs space-y-2.5">
            <h4 className="font-bold text-sand-100 uppercase tracking-wider text-[11px] font-serif mb-3">
              Navigation
            </h4>
            <div>
              <button 
                onClick={() => onNavigateToSection('flotte')} 
                className="hover:text-terracotta-400 transition-colors cursor-pointer"
              >
                Notre Flotte
              </button>
            </div>
            <div>
              <button 
                onClick={() => onNavigateToSection('sans-prepaiement')} 
                className="hover:text-terracotta-400 transition-colors cursor-pointer"
              >
                Nos Engagements
              </button>
            </div>
            <div>
              <button 
                onClick={() => onNavigateToSection('comment-ca-marche')} 
                className="hover:text-terracotta-400 transition-colors cursor-pointer"
              >
                Comment ça marche
              </button>
            </div>
            <div>
              <button 
                onClick={() => onNavigateToSection('agences')} 
                className="hover:text-terracotta-400 transition-colors cursor-pointer"
              >
                Agences Aéroports & Gares
              </button>
            </div>
            <div>
              <button 
                onClick={() => onNavigateToSection('faq')} 
                className="hover:text-terracotta-400 transition-colors cursor-pointer"
              >
                Foire Aux Questions
              </button>
            </div>
          </div>

          {/* Customer Area */}
          <div className="text-xs space-y-2.5">
            <h4 className="font-bold text-sand-100 uppercase tracking-wider text-[11px] font-serif mb-3">
              Espace Client
            </h4>
            <div>
              <button 
                onClick={onOpenManageBooking} 
                className="hover:text-terracotta-400 transition-colors flex items-center gap-1.5 cursor-pointer text-terracotta-400 font-semibold"
              >
                <FileCheck className="w-3.5 h-3.5" />
                <span>Gérer ma réservation</span>
              </button>
            </div>
            <div>
              <span className="text-sand-400 hover:text-white cursor-pointer">
                Imprimer mon bon de retrait
              </span>
            </div>
            <div>
              <span className="text-sand-400 hover:text-white cursor-pointer">
                Comptes Entreprises & Flottes
              </span>
            </div>
            <div>
              <span className="text-sand-400 hover:text-white cursor-pointer">
                Service Conciergerie VIP
              </span>
            </div>
          </div>

          {/* Payment counter methods & Contact */}
          <div className="text-xs space-y-3">
            <h4 className="font-bold text-sand-100 uppercase tracking-wider text-[11px] font-serif mb-3">
              Règlement en Agence
            </h4>
            <p className="text-[11px] text-sand-400">
              Règlement sécurisé le jour de la prise des clés :
            </p>
            <div className="space-y-1.5 text-[11px] text-sand-300">
              <div className="flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-terracotta-400" />
                <span>Visa, Mastercard, American Express</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Banknote className="w-3.5 h-3.5 text-emerald-400" />
                <span>Virement instantané SEPA</span>
              </div>
              <div className="flex items-center gap-1.5">
                <FileCheck className="w-3.5 h-3.5 text-sky-400" />
                <span>Facturation mensuelle Entreprise</span>
              </div>
            </div>
          </div>

        </div>

        {/* Bottom Copyright & Legal */}
        <div className="pt-8 border-t border-petrol-800 text-xs text-sand-400 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            © 2026 B & W. Tous droits réservés.
          </div>
          <div className="flex items-center gap-4 text-[11px]">
            <a href="#hero" className="hover:text-sand-200">Conditions Générales de Réservation</a>
            <span>•</span>
            <a href="#hero" className="hover:text-sand-200">Protection des Données (RGPD)</a>
            <span>•</span>
            <a href="#hero" className="hover:text-sand-200">Mentions Légales</a>
          </div>
        </div>

      </div>
    </footer>
  );
};
