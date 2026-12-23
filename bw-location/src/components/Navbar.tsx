import React, { useEffect, useState } from 'react';
import { FileCheck, Menu, X, Lock, ArrowUpRight } from 'lucide-react';
import { Logo } from './ui/Logo';
export { Logo };

interface NavbarProps {
  onOpenManageBooking: () => void;
  onNavigateToSection: (sectionId: string) => void;
  bookingCount: number;
  isAdminLoggedIn: boolean;
  onOpenAdmin: () => void;
}

const LINKS = [
  { id: 'flotte', label: 'Catalogue' },
  { id: 'immobilier', label: 'Immobilier' },
  { id: 'collections', label: 'Collections' },
  { id: 'sans-prepaiement', label: 'Engagements' },
  { id: 'comment-ca-marche', label: 'Comment ça marche' },
  { id: 'faq', label: 'FAQ' },
  { id: 'proposer', label: 'Louer mon véhicule' },
];

export const Navbar: React.FC<NavbarProps> = ({
  onOpenManageBooking,
  onNavigateToSection,
  bookingCount,
  isAdminLoggedIn,
  onOpenAdmin,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleNavClick = (sectionId: string) => {
    onNavigateToSection(sectionId);
    setMobileMenuOpen(false);
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-colors duration-300 ${
        scrolled || mobileMenuOpen
          ? 'bg-ink-950/85 backdrop-blur-xl border-b border-white/10'
          : 'bg-ink-950 border-b border-transparent'
      }`}
    >
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between gap-6">
        <button onClick={() => handleNavClick('hero')} className="cursor-pointer text-left shrink-0" aria-label="B & W, retour en haut">
          <Logo />
        </button>

        {/* Liens bureau */}
        <div className="hidden lg:flex items-center gap-1">
          {LINKS.map((l) => (
            <button
              key={l.id}
              onClick={() => handleNavClick(l.id)}
              className={`px-3 py-2 rounded-md text-[13px] font-medium whitespace-nowrap text-white/65 hover:text-white hover:bg-white/5 transition-colors cursor-pointer ${
                ['sans-prepaiement', 'comment-ca-marche'].includes(l.id) ? 'hidden xl:block' : '' // pas la place sous 1280 px
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>

        {/* Actions */}
        <div className="hidden sm:flex items-center gap-2">
          <button
            onClick={onOpenAdmin}
            title={isAdminLoggedIn ? 'Espace admin' : 'Connexion admin'}
            aria-label={isAdminLoggedIn ? 'Espace admin' : 'Connexion admin'}
            className={`relative w-10 h-10 rounded-md border flex items-center justify-center transition-colors cursor-pointer ${
              isAdminLoggedIn
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                : 'border-white/10 text-white/55 hover:text-white hover:border-white/25'
            }`}
          >
            <Lock className="w-4 h-4" />
            {isAdminLoggedIn && <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-emerald-400" />}
          </button>

          <button
            onClick={onOpenManageBooking}
            className="relative h-10 px-4 rounded-md border border-white/10 hover:border-white/25 text-white/85 hover:text-white text-[13px] font-semibold flex items-center gap-2 transition-colors cursor-pointer"
          >
            <FileCheck className="w-4 h-4" />
            <span>Mes réservations</span>
            {bookingCount > 0 && (
              <span className="min-w-5 h-5 px-1 rounded-full bg-ember-500 text-ink-950 text-[10px] flex items-center justify-center font-bold">
                {bookingCount}
              </span>
            )}
          </button>

          <button
            onClick={() => handleNavClick('hero')}
            className="h-10 px-4 rounded-md bg-ember-500 hover:bg-ember-400 text-ink-950 text-[13px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            Réserver
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>

        {/* Mobile */}
        <div className="flex items-center gap-2 sm:hidden">
          <button
            onClick={onOpenManageBooking}
            className="relative w-11 h-11 rounded-md border border-white/10 text-white/80 flex items-center justify-center"
            aria-label="Mes réservations"
          >
            <FileCheck className="w-4 h-4" />
            {bookingCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-ember-500 text-ink-950 text-[9px] flex items-center justify-center font-bold">
                {bookingCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="w-11 h-11 rounded-md border border-white/10 text-white flex items-center justify-center cursor-pointer"
            aria-label="Menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="hidden sm:flex lg:hidden w-10 h-10 rounded-md border border-white/10 text-white items-center justify-center cursor-pointer -ml-4"
          aria-label="Menu"
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </nav>

      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-white/10 px-4 pt-2 pb-6 max-h-[calc(100dvh-72px)] overflow-y-auto overscroll-contain animate-slideUp">
          {LINKS.map((l, i) => (
            <button
              key={l.id}
              onClick={() => handleNavClick(l.id)}
              className="w-full flex items-baseline gap-4 py-3.5 border-b border-white/5 text-left"
            >
              <span className="font-mono text-[11px] text-ember-500">0{i + 1}</span>
              <span className="font-display text-2xl text-white">{l.label}</span>
            </button>
          ))}
          <div className="grid grid-cols-2 gap-2 pt-5">
            <button
              onClick={() => {
                onOpenAdmin();
                setMobileMenuOpen(false);
              }}
              className="h-11 rounded-md border border-white/15 text-white/85 text-sm font-semibold flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4" />
              {isAdminLoggedIn ? 'Espace admin' : 'Admin'}
            </button>
            <button
              onClick={() => handleNavClick('hero')}
              className="h-11 rounded-md bg-ember-500 text-ink-950 text-sm font-bold flex items-center justify-center gap-1.5"
            >
              Réserver
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
