import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, RefreshCw, ShieldOff, Trash2, UserCog, X } from 'lucide-react';
import { AdminTwoFactor } from './AdminTwoFactor';
import { ErrorText, Field, INPUT, messageOf, PRIMARY, SECONDARY } from './ui/AdminForm';
import { Logo } from './ui/Logo';
import { useBackToClose } from '../utils/useBackToClose';
import { generatePassword } from '../utils/password';
import * as api from '../api';

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/** Identifiants du compte qui vient d'être créé : le mot de passe n'est plus jamais affiché ensuite. */
const CreatedAccount: React.FC<{ email: string; password: string; onDone: () => void }> = ({ email, password, onDone }) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`Identifiant : ${email}\nMot de passe : ${password}`);
      setCopied(true);
    } catch {
      setCopied(false); // presse-papiers refusé : le texte reste sélectionnable
    }
  };
  return (
    <div role="status" className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 space-y-3">
      <p className="text-sm font-semibold text-emerald-900">Compte créé. Copiez le mot de passe : il ne sera plus affiché.</p>
      <dl className="text-sm text-stone-800 space-y-1">
        <div><dt className="inline font-semibold">Identifiant : </dt><dd className="inline break-all select-all">{email}</dd></div>
        <div><dt className="inline font-semibold">Mot de passe : </dt><dd className="inline break-all select-all">{password}</dd></div>
      </dl>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={copy} className={SECONDARY}>
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          {copied ? 'Copié' : 'Copier'}
        </button>
        <button type="button" onClick={onDone} className={SECONDARY}>C’est noté</button>
      </div>
    </div>
  );
};

const CreateForm: React.FC<{ onCreated: (data: api.AdminAccounts, email: string, password: string) => void }> = ({ onCreated }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState(generatePassword);
  const [currentPassword, setCurrentPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const login = email.trim().toLowerCase();
      onCreated(await api.adminCreateAccount({ email: login, password, currentPassword }), login, password);
    } catch (err) {
      setError(messageOf(err));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <h3 className="text-base font-bold text-petrol-950">Ajouter un compte</h3>
      <Field label="Identifiant du nouveau compte">
        <input value={email} onChange={(e) => setEmail(e.target.value)} className={INPUT} autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={120} required />
      </Field>
      <Field label="Mot de passe du nouveau compte">
        <span className="flex gap-2">
          <input value={password} onChange={(e) => setPassword(e.target.value)} className={INPUT} autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={200} required />
          <button type="button" onClick={() => setPassword(generatePassword())} aria-label="Générer un autre mot de passe" title="Générer un autre mot de passe" className="w-11 h-11 shrink-0 rounded-lg border border-sand-300 text-stone-700 hover:bg-sand-50 inline-flex items-center justify-center cursor-pointer">
            <RefreshCw className="w-4 h-4" />
          </button>
        </span>
      </Field>
      <Field label="Votre mot de passe actuel, pour confirmer">
        <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className={INPUT} autoComplete="current-password" required />
      </Field>
      <ErrorText>{error}</ErrorText>
      <button type="submit" disabled={busy} className={PRIMARY}>{busy ? 'Création…' : 'Créer le compte'}</button>
    </form>
  );
};

const PasswordForm: React.FC = () => {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setDone(false);
    try {
      await api.adminChangePassword(current, next);
      setCurrent('');
      setNext('');
      setDone(true);
    } catch (err) {
      setError(messageOf(err));
    }
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <h3 className="text-base font-bold text-petrol-950">Changer mon mot de passe</h3>
      <Field label="Mot de passe actuel">
        <input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} className={INPUT} autoComplete="current-password" required />
      </Field>
      <Field label="Nouveau mot de passe (12 caractères minimum)">
        <input type="password" value={next} onChange={(e) => setNext(e.target.value)} className={INPUT} autoComplete="new-password" minLength={12} maxLength={200} required />
      </Field>
      <ErrorText>{error}</ErrorText>
      {done && <p role="status" className="text-sm text-emerald-800">Mot de passe changé. Vos autres appareils sont déconnectés.</p>}
      <button type="submit" disabled={busy} className={PRIMARY}>{busy ? 'Enregistrement…' : 'Changer le mot de passe'}</button>
    </form>
  );
};

const AccountRow: React.FC<{ account: api.AdminAccount; onChanged: (data: api.AdminAccounts) => void }> = ({ account, onChanged }) => {
  const [confirming, setConfirming] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remove = async () => {
    setBusy(true);
    setError(null);
    try {
      onChanged(await api.adminDeleteAccount(account.id));
    } catch (err) {
      setError(messageOf(err));
      setBusy(false);
    }
  };

  const closeReset = () => {
    setResetting(false);
    setPassword('');
    setError(null);
  };
  const resetTwoFactor = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      onChanged(await api.adminResetTwoFactor(account.id, password));
      closeReset();
    } catch (err) {
      setError(messageOf(err));
    }
    setBusy(false);
  };

  return (
    <li className="py-3 space-y-2">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-stone-800 break-all">{account.email}</p>
          <p className="text-xs text-stone-600">
            {account.owner ? 'Compte principal. ' : ''}
            {account.lastLoginAt ? `Dernière connexion : ${formatDate(account.lastLoginAt)}` : 'Pas encore de connexion enregistrée'}
          </p>
          <p className="text-xs text-stone-600">Double authentification : {account.twoFactor ? 'activée' : 'non activée'}</p>
        </div>
        {!account.owner && !confirming && !resetting && (
          <div className="flex shrink-0">
            {account.twoFactor && (
              <button type="button" onClick={() => setResetting(true)} aria-label={`Retirer la double authentification de ${account.email}`} title="Téléphone perdu : retirer la double authentification" className="w-11 h-11 rounded-lg text-stone-700 hover:bg-sand-50 inline-flex items-center justify-center cursor-pointer">
                <ShieldOff className="w-4 h-4" />
              </button>
            )}
            <button type="button" onClick={() => setConfirming(true)} aria-label={`Supprimer le compte ${account.email}`} className="w-11 h-11 shrink-0 rounded-lg text-rose-700 hover:bg-rose-50 inline-flex items-center justify-center cursor-pointer">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
      {resetting && (
        <form onSubmit={resetTwoFactor} className="space-y-3">
          <p className="text-sm text-stone-700">
            Téléphone perdu ? Ce compte sera déconnecté et pourra se reconnecter avec son mot de passe seul.
          </p>
          <Field label="Votre mot de passe actuel, pour confirmer">
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className={INPUT} autoComplete="current-password" required />
          </Field>
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={busy} className={PRIMARY}>{busy ? 'Vérification…' : 'Retirer la double authentification'}</button>
            <button type="button" disabled={busy} onClick={closeReset} className={SECONDARY}>Annuler</button>
          </div>
        </form>
      )}
      {confirming && (
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-stone-700">Supprimer ce compte ? Il sera déconnecté tout de suite.</span>
          <button type="button" disabled={busy} onClick={remove} className="h-11 px-4 rounded-lg bg-rose-700 hover:bg-rose-800 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer">
            {busy ? 'Suppression…' : 'Supprimer'}
          </button>
          <button type="button" disabled={busy} onClick={() => setConfirming(false)} className={SECONDARY}>Annuler</button>
        </div>
      )}
      <ErrorText>{error}</ErrorText>
    </li>
  );
};

const AccountsModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  useBackToClose(true, onClose);
  const [data, setData] = useState<api.AdminAccounts | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ email: string; password: string } | null>(null);

  useEffect(() => {
    api.adminAccounts().then(setData).catch((e) => setError(messageOf(e)));
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] bg-black/60 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="accounts-title">
      <div className="bg-white text-stone-700 rounded-2xl w-full max-w-lg max-h-full overflow-y-auto p-5 sm:p-6 space-y-6">
        <div className="max-sm:sticky max-sm:-top-5 max-sm:z-10 -mx-5 -mt-5 sm:-mx-6 sm:-mt-6 px-5 sm:px-6 py-3 bg-ink-950 flex items-center justify-between gap-3">
          <Logo className="h-10! shrink-0" />
          <h2 id="accounts-title" className="flex-1 min-w-0 text-base font-bold font-serif text-white">Comptes admin</h2>
          <button type="button" onClick={onClose} aria-label="Fermer" className="w-11 h-11 -mr-2 shrink-0 inline-flex items-center justify-center rounded-lg text-white hover:bg-white/10 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <ErrorText>{error}</ErrorText>
        {!data && !error && <p className="text-sm">Chargement…</p>}
        {data && (
          <>
            <p className="text-sm">Vous êtes connecté avec <strong className="break-all">{data.email}</strong>.</p>
            {data.owner && (
              <>
                <ul className="divide-y divide-sand-200 border-y border-sand-200">
                  {data.accounts.map((a) => <AccountRow key={a.id} account={a} onChanged={setData} />)}
                </ul>
                {created ? (
                  <CreatedAccount {...created} onDone={() => setCreated(null)} />
                ) : (
                  <CreateForm
                    onCreated={(next, email, password) => {
                      setData(next);
                      setCreated({ email, password });
                    }}
                  />
                )}
                <hr className="border-sand-200" />
              </>
            )}
            <AdminTwoFactor
              status={data.twoFactor}
              onChange={(twoFactor) =>
                setData((d) => d && { ...d, twoFactor, accounts: d.accounts.map((a) => (a.email === d.email ? { ...a, twoFactor: twoFactor.enabled } : a)) })
              }
            />
            <hr className="border-sand-200" />
            <PasswordForm />
          </>
        )}
      </div>
    </div>
  );
};

/** Bouton « Comptes » de l'en-tête admin et sa fenêtre. */
export const AdminAccounts: React.FC = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Comptes admin"
        className="max-sm:h-11 px-3.5 py-2 rounded-xl border border-petrol-700 hover:border-sand-300 text-sand-300 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
      >
        <UserCog className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Comptes</span>
      </button>
      {open && createPortal(<AccountsModal onClose={() => setOpen(false)} />, document.body)}
    </>
  );
};
