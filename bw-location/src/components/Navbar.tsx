import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Car, 
  FileCheck, 
  Phone, 
  Menu, 
  X, 
  MapPin, 
  HelpCircle, 
  Sparkles,
  Search,
  Lock,
  UserCheck
} from 'lucide-react';

interface NavbarProps {
  onOpenManageBooking: () => void;
  onNavigateToSection: (sectionId: string) => void;
  bookingCount: number;
  isAdminLoggedIn: boolean;
  onOpenAdmin: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ 
  onOpenManageBooking, 
  onNavigateToSection,
  bookingCount,
  isAdminLoggedIn,
  onOpenAdmin
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (sectionId: string) => {
    onNavigateToSection(sectionId);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full shadow-xs">
      {/* Top Banner: Service Assurance & Admin Quick Pill */}
      <div className="bg-petrol-950 text-sand-100 text-xs sm:text-sm py-2 px-4 border-b border-petrol-800/80">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2 truncate">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-terracotta-500/20 text-terracotta-400 border border-terracotta-500/30">
              <Sparkles className="w-3 h-3 text-terracotta-400" />
              LOS SANTOS
            </span>
            <span className="hidden sm:inline font-medium text-sand-200">
              Flotte préparée & disponible immédiatement dans nos 6 agences de San Andreas.
            </span>
            <span className="sm:hidden font-medium text-sand-200 truncate">
              Flotte préparée • 6 agences San Andreas
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs font-medium text-sand-300">
            <a 
              href="tel:0800942026" 
              className="hidden md:flex items-center gap-1.5 hover:text-terracotta-400 transition-colors"
            >
              <Phone className="w-3.5 h-3.5 text-terracotta-400" />
              <span>Conseiller dédié :</span>
              <span className="font-semibold text-sand-100">0800 94 20 26</span>
            </a>

            {/* Admin trigger button in topbar */}
            <button
              onClick={onOpenAdmin}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                isAdminLoggedIn
                  ? 'bg-emerald-600/90 text-white hover:bg-emerald-500 shadow-xs'
                  : 'bg-petrol-800 hover:bg-petrol-700 text-sand-200 border border-petrol-700'
              }`}
            >
              <Lock className="w-3 h-3 text-terracotta-400" />
              <span>{isAdminLoggedIn ? 'Espace Admin Flotte' : 'Connexion Admin'}</span>
              {isAdminLoggedIn && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse"></span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <nav className="bg-sand-50/95 backdrop-blur-md border-b border-sand-200 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          {/* Brand Logo */}
          <button 
            onClick={() => handleNavClick('hero')} 
            className="flex items-center gap-3 group text-left cursor-pointer"
          >
            <div className="w-11 h-11 rounded-xl bg-petrol-900 border border-petrol-800 flex items-center justify-center text-white shadow-md group-hover:bg-petrol-800 transition-colors relative overflow-hidden">
              <div className="absolute -right-2 -bottom-2 w-7 h-7 bg-terracotta-500/30 rounded-full blur-xs"></div>
              <Car className="w-6 h-6 text-terracotta-400 group-hover:scale-105 transition-transform" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold tracking-tight text-xl text-petrol-950 font-serif">
                  B & W
                </span>
                <span className="text-[10px] uppercase tracking-widest font-semibold px-1.5 py-0.5 rounded bg-terracotta-100 text-terracotta-700">
                  Los Santos
                </span>
              </div>
              <p className="text-[11px] text-stone-500 font-medium tracking-wide">
                Location de véhicules d'exception
              </p>
            </div>
          </button>

          {/* Desktop Navigation Links */}
          <div className="hidden lg:flex items-center gap-7">
            <button
              onClick={() => handleNavClick('collections')}
              className="text-sm font-medium text-stone-700 hover:text-terracotta-600 transition-colors cursor-pointer"
            >
              Collections
            </button>
            <button
              onClick={() => handleNavClick('flotte')}
              className="text-sm font-medium text-stone-700 hover:text-terracotta-600 transition-colors cursor-pointer"
            >
              Notre Flotte
            </button>
            <button
              onClick={() => handleNavClick('sans-prepaiement')}
              className="text-sm font-medium text-stone-700 hover:text-terracotta-600 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Nos Engagements
            </button>
            <button
              onClick={() => handleNavClick('comment-ca-marche')}
              className="text-sm font-medium text-stone-700 hover:text-terracotta-600 transition-colors cursor-pointer"
            >
              Comment ça marche
            </button>
            <button
              onClick={() => handleNavClick('agences')}
              className="text-sm font-medium text-stone-700 hover:text-terracotta-600 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <MapPin className="w-4 h-4 text-stone-400" />
              Nos Agences
            </button>
            <button
              onClick={() => handleNavClick('faq')}
              className="text-sm font-medium text-stone-700 hover:text-terracotta-600 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <HelpCircle className="w-4 h-4 text-stone-400" />
              FAQ
            </button>
          </div>

          {/* Action Buttons */}
          <div className="hidden sm:flex items-center gap-2.5">
            <button
              onClick={onOpenManageBooking}
              className="relative px-3.5 py-2 rounded-lg border border-sand-300 bg-white hover:bg-sand-100 text-stone-700 text-xs font-semibold flex items-center gap-2 shadow-2xs hover:border-sand-400 transition-all cursor-pointer"
            >
              <FileCheck className="w-4 h-4 text-terracotta-600" />
              <span>Gérer ma réservation</span>
              {bookingCount > 0 && (
                <span className="w-5 h-5 rounded-full bg-terracotta-600 text-white text-[10px] flex items-center justify-center font-bold">
                  {bookingCount}
                </span>
              )}
            </button>

            <button
              onClick={() => handleNavClick('flotte')}
              className="px-4 py-2.5 rounded-lg bg-terracotta-600 hover:bg-terracotta-700 text-white text-xs font-semibold shadow-sm hover:shadow transition-all flex items-center gap-2 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Réserver</span>
            </button>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex items-center gap-2 lg:hidden">
            <button
              onClick={onOpenAdmin}
              className="p-2 rounded-lg border border-sand-300 bg-white text-stone-700 hover:bg-sand-100"
              title="Accès Admin"
            >
              <Lock className="w-4 h-4 text-terracotta-600" />
            </button>

            <button
              onClick={onOpenManageBooking}
              className="p-2 rounded-lg border border-sand-300 bg-white text-stone-700 hover:bg-sand-100 relative"
              title="Gérer ma réservation"
            >
              <FileCheck className="w-4 h-4 text-terracotta-600" />
              {bookingCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-terracotta-600 text-white text-[9px] flex items-center justify-center font-bold">
                  {bookingCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg border border-sand-300 bg-white text-stone-700 hover:bg-sand-100 cursor-pointer"
              aria-label="Menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-sand-200 bg-sand-50 px-4 pt-3 pb-6 space-y-3 shadow-lg">
            <button
              onClick={() => handleNavClick('collections')}
              className="w-full text-left py-2.5 px-3 rounded-md text-sm font-medium text-stone-800 hover:bg-sand-100"
            >
              ✨ Collections
            </button>
            <button
              onClick={() => handleNavClick('flotte')}
              className="w-full text-left py-2.5 px-3 rounded-md text-sm font-medium text-stone-800 hover:bg-sand-100"
            >
              🚗 Notre Flotte & Tarifs
            </button>
            <button
              onClick={() => handleNavClick('sans-prepaiement')}
              className="w-full text-left py-2.5 px-3 rounded-md text-sm font-medium text-stone-800 hover:bg-sand-100 flex items-center gap-2"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Nos Engagements
            </button>
            <button
              onClick={() => handleNavClick('comment-ca-marche')}
              className="w-full text-left py-2.5 px-3 rounded-md text-sm font-medium text-stone-800 hover:bg-sand-100"
            >
              📋 Comment ça marche
            </button>
            <button
              onClick={() => handleNavClick('agences')}
              className="w-full text-left py-2.5 px-3 rounded-md text-sm font-medium text-stone-800 hover:bg-sand-100 flex items-center gap-2"
            >
              <MapPin className="w-4 h-4 text-stone-500" />
              Nos Agences
            </button>
            <button
              onClick={() => handleNavClick('faq')}
              className="w-full text-left py-2.5 px-3 rounded-md text-sm font-medium text-stone-800 hover:bg-sand-100 flex items-center gap-2"
            >
              <HelpCircle className="w-4 h-4 text-stone-500" />
              FAQ
            </button>

            <div className="pt-2 border-t border-sand-200 flex flex-col gap-2">
              <button
                onClick={() => {
                  onOpenAdmin();
                  setMobileMenuOpen(false);
                }}
                className="w-full py-2.5 px-3 rounded-lg border border-sand-300 bg-white text-stone-800 text-sm font-semibold flex items-center justify-center gap-2"
              >
                <Lock className="w-4 h-4 text-terracotta-600" />
                <span>{isAdminLoggedIn ? 'Tableau de bord Admin' : 'Connexion Admin'}</span>
              </button>

              <button
                onClick={() => {
                  onOpenManageBooking();
                  setMobileMenuOpen(false);
                }}
                className="w-full py-2.5 px-3 rounded-lg border border-sand-300 bg-white text-stone-800 text-sm font-semibold flex items-center justify-center gap-2"
              >
                <FileCheck className="w-4 h-4 text-terracotta-600" />
                Gérer ma réservation
              </button>
              
              <button
                onClick={() => handleNavClick('flotte')}
                className="w-full py-2.5 px-3 rounded-lg bg-terracotta-600 text-white text-sm font-semibold shadow-sm flex items-center justify-center gap-2"
              >
                <Search className="w-4 h-4" />
                Trouver un véhicule
              </button>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
};
