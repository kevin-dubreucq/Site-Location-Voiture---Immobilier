import { Logo } from './ui/Logo';
import { useBackToClose } from '../utils/useBackToClose';
import { useDialog } from '../utils/useDialog';
import React, { useState, useEffect } from 'react';
import { 
  X, 
  Lock, 
  Mail, 
  KeyRound, 
  Eye, 
  EyeOff, 
  ShieldCheck, 
  ArrowRight,
  AlertCircle
} from 'lucide-react';

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (rememberMe: boolean) => void;
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess
}) => {
  useBackToClose(isOpen, onClose);
  const dialog = useDialog(isOpen, 'Connexion admin', onClose);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [needsCode, setNeedsCode] = useState(false); // mot de passe accepté, code de l'application attendu
  const [useRecovery, setUseRecovery] = useState(false);
  const [code, setCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setEmail('');
      setPassword('');
      setShowPassword(false);
      setNeedsCode(false);
      setUseRecovery(false);
      setCode('');
      setError(null);
      setIsSubmitting(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password, rememberMe, ...(needsCode && { code }) }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Identifiant ou mot de passe incorrect.');
        setIsSubmitting(false);
        return;
      }
      setIsSubmitting(false);
      if (data.twoFactorRequired) {
        setNeedsCode(true);
        return;
      }
      onLoginSuccess(rememberMe);
    } catch {
      setError('Impossible de contacter le serveur d’authentification.');
      setIsSubmitting(false);
    }
  };

  return (
    <div {...dialog} className="outline-none fixed inset-0 z-50 flex items-center justify-center p-4 max-sm:items-start bg-black/80 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-sand-300 overflow-hidden my-6">
        
        {/* Header */}
        <div className="bg-petrol-950 text-white p-6 relative">
          <button
            onClick={onClose}
            aria-label="Fermer"
            className="absolute top-5 right-5 m-close w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <Logo className="mb-4" />

          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-petrol-800 text-terracotta-400 text-[10px] font-bold uppercase tracking-wider mb-2">
            <Lock className="w-3 h-3" />
            Accès sécurisé
          </div>

          <h2 className="text-xl sm:text-2xl font-serif font-bold text-sand-50">
            Authentification Admin
          </h2>
          <p className="text-sand-300 text-xs mt-1">
            Identifiez-vous pour accéder à la gestion de la flotte, des catégories, collections et réservations.
          </p>
        </div>

        {/* Form Body */}
        <div className="p-6 space-y-4">
          
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {needsCode ? (
              <div className="space-y-3">
                <label className="block">
                  <span className="text-sm font-semibold text-stone-700 block mb-1">
                    {useRecovery ? 'Code de secours' : 'Code à 6 chiffres de votre application'}
                  </span>
                  <input
                    key={useRecovery ? 'secours' : 'application'}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    inputMode={useRecovery ? 'text' : 'numeric'}
                    autoComplete="one-time-code"
                    autoCapitalize="characters"
                    spellCheck={false}
                    maxLength={useRecovery ? 20 : 7}
                    autoFocus
                    className="w-full h-12 px-3 rounded-xl border border-sand-300 text-lg text-center tracking-widest font-mono text-stone-800 bg-sand-50/50 focus:outline-hidden focus:border-terracotta-500"
                    required
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setUseRecovery(!useRecovery);
                    setCode('');
                    setError(null);
                  }}
                  className="min-h-11 text-sm text-stone-700 underline underline-offset-2 cursor-pointer"
                >
                  {useRecovery ? 'Utiliser le code de l’application' : 'Téléphone perdu ? Utiliser un code de secours'}
                </button>
              </div>
            ) : (
            <>
            <div>
              <label className="text-xs font-semibold text-stone-700 block mb-1">
                Identifiant ou Email administrateur
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Entrez votre identifiant"
                  autoComplete="username"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-sand-300 text-xs sm:text-sm bg-sand-50/50 focus:outline-hidden focus:border-terracotta-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-stone-700 block mb-1">
                Mot de passe
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Entrez votre mot de passe"
                  autoComplete="current-password"
                  className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-sand-300 text-xs sm:text-sm bg-sand-50/50 focus:outline-hidden focus:border-terracotta-500"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  className="absolute right-3 max-sm:right-0 max-sm:p-3.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 text-stone-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="accent-terracotta-600 w-3.5 h-3.5 rounded cursor-pointer"
                />
                <span>Rester connecté</span>
              </label>

              <span className="text-[11px] text-stone-400 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                Cookie HttpOnly sécurisé
              </span>
            </div>
            </>
            )}

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 bg-gradient-to-r from-petrol-900 to-petrol-950 hover:from-petrol-800 hover:to-petrol-900 disabled:opacity-60 text-white rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{isSubmitting ? 'Vérification...' : needsCode ? 'Valider le code' : 'Se connecter au mode Admin'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>

        </div>

      </div>
    </div>
  );
};
