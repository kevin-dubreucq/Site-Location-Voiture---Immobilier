import React, { useState } from 'react';
import { Check, Copy, ShieldCheck, Smartphone } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { ErrorText, Field, INPUT, messageOf, PRIMARY, SECONDARY } from './ui/AdminForm';
import * as api from '../api';

type Step = 'idle' | 'password' | 'scan' | 'disable' | 'renew';

const CopyButton: React.FC<{ text: string; label: string }> = ({ text, label }) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false); // presse-papiers refusé : le texte reste sélectionnable
    }
  };
  return (
    <button type="button" onClick={copy} className={SECONDARY}>
      {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
      {copied ? 'Copié' : label}
    </button>
  );
};

/** Codes de secours : affichés une seule fois, juste après leur création. */
const RecoveryCodes: React.FC<{ codes: string[]; onDone: () => void }> = ({ codes, onDone }) => (
  <div role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-3">
    <p className="text-sm font-semibold text-stone-800">Gardez ces codes de secours : ils ne seront plus affichés.</p>
    <p className="text-sm text-stone-700">
      Si vous perdez votre téléphone, un de ces codes remplace celui de l’application. Chaque code sert une seule fois.
      Ne les gardez pas seulement sur ce téléphone.
    </p>
    <ul className="grid grid-cols-2 gap-x-4 gap-y-1 font-mono text-sm text-stone-800 select-all">
      {codes.map((c) => <li key={c}>{c}</li>)}
    </ul>
    <div className="flex flex-wrap gap-3">
      <CopyButton text={codes.join('\n')} label="Copier les codes" />
      <button type="button" onClick={onDone} className={PRIMARY}>J’ai gardé mes codes</button>
    </div>
  </div>
);

/** Double authentification du compte connecté, dans la fenêtre « Comptes admin ». */
export const AdminTwoFactor: React.FC<{ status: api.TwoFactorStatus; onChange: (status: api.TwoFactorStatus) => void }> = ({ status, onChange }) => {
  const [step, setStep] = useState<Step>('idle');
  const [setup, setSetup] = useState<{ secret: string; uri: string } | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const goTo = (next: Step) => {
    setStep(next);
    setPassword('');
    setCode('');
    setError(null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (step === 'password') {
        setSetup(await api.adminTwoFactorSetup(password));
        goTo('scan');
      } else if (step === 'disable') {
        onChange((await api.adminTwoFactorDisable(password, code)).twoFactor);
        goTo('idle');
      } else {
        const result = step === 'scan' ? await api.adminTwoFactorEnable(code) : await api.adminRenewRecoveryCodes(password, code);
        setCodes(result.codes);
        setSetup(null);
        onChange(result.twoFactor);
        goTo('idle');
      }
    } catch (err) {
      setError(messageOf(err));
    }
    setBusy(false);
  };

  const passwordField = (
    <Field label="Votre mot de passe actuel">
      <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className={INPUT} autoComplete="current-password" required />
    </Field>
  );
  const actions = (label: string) => (
    <>
      <ErrorText>{error}</ErrorText>
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy} className={PRIMARY}>{busy ? 'Vérification…' : label}</button>
        <button type="button" disabled={busy} onClick={() => goTo('idle')} className={SECONDARY}>Annuler</button>
      </div>
    </>
  );

  return (
    <section className="space-y-4">
      <h3 className="text-base font-bold text-petrol-950">Double authentification</h3>

      {codes ? (
        <RecoveryCodes codes={codes} onDone={() => setCodes(null)} />
      ) : step === 'idle' ? (
        status.enabled ? (
          <>
            <p className="text-sm flex items-start gap-2">
              <ShieldCheck className="w-5 h-5 shrink-0 text-emerald-700" />
              <span>
                Activée. Codes de secours restants : <strong>{status.recoveryLeft}</strong>.
                {status.recoveryLeft <= 3 && ' Pensez à en créer de nouveaux.'}
              </span>
            </p>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={() => goTo('renew')} className={SECONDARY}>Nouveaux codes de secours</button>
              <button type="button" onClick={() => goTo('disable')} className={SECONDARY}>Désactiver</button>
            </div>
          </>
        ) : (
          <>
            <p className="text-sm">
              À chaque connexion, le site demandera aussi un code à 6 chiffres affiché par une application de votre téléphone,
              comme Google Authenticator. Votre mot de passe seul ne suffira plus.
            </p>
            <button type="button" onClick={() => goTo('password')} className={PRIMARY}>Activer</button>
          </>
        )
      ) : (
        <form onSubmit={submit} className="space-y-4">
          {step === 'password' && (
            <>
              {passwordField}
              {actions('Continuer')}
            </>
          )}
          {step === 'scan' && setup && (
            <>
              <p className="text-sm">
                <strong>1.</strong> Dans votre application, ajoutez un compte et scannez ce QR code.
              </p>
              <QRCodeSVG value={setup.uri} size={184} marginSize={2} title="QR code à scanner avec l’application" className="mx-auto" />
              <div className="space-y-2">
                <p className="text-sm">Vous êtes sur ce téléphone ? Ouvrez l’application directement, ou copiez la clé dedans :</p>
                <p className="font-mono text-sm text-stone-800 break-all select-all">{setup.secret.match(/.{1,4}/g)?.join(' ')}</p>
                <div className="flex flex-wrap gap-3">
                  <a href={setup.uri} className={SECONDARY}><Smartphone className="w-4 h-4" />Ouvrir l’application</a>
                  <CopyButton text={setup.secret} label="Copier la clé" />
                </div>
              </div>
              <p className="text-sm"><strong>2.</strong> Entrez le code affiché par l’application.</p>
              <Field label="Code à 6 chiffres">
                <input value={code} onChange={(e) => setCode(e.target.value)} className={INPUT} inputMode="numeric" autoComplete="one-time-code" maxLength={7} required />
              </Field>
              {actions('Activer')}
            </>
          )}
          {(step === 'disable' || step === 'renew') && (
            <>
              <p className="text-sm">
                {step === 'disable'
                  ? 'Votre mot de passe suffira de nouveau pour vous connecter.'
                  : 'Les anciens codes de secours ne marcheront plus.'}
              </p>
              {passwordField}
              <Field label="Code de l’application, ou code de secours">
                <input value={code} onChange={(e) => setCode(e.target.value)} className={INPUT} autoComplete="one-time-code" autoCapitalize="characters" spellCheck={false} maxLength={20} required />
              </Field>
              {actions(step === 'disable' ? 'Désactiver' : 'Créer de nouveaux codes')}
            </>
          )}
        </form>
      )}
    </section>
  );
};
