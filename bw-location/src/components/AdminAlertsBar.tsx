import React, { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import * as api from '../api';

/** État des alertes Discord et bouton d'essai. */
export const AdminAlertsBar: React.FC<{ onError?: (e: unknown) => void }> = ({ onError }) => {
  const [status, setStatus] = useState<api.AlertStatus | null>(null);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    api.adminAlertStatus().then(setStatus).catch((e) => onError?.(e));
    // Chargement à l'ouverture de l'onglet uniquement
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const test = async () => {
    setTesting(true);
    try {
      setStatus(await api.adminTestAlert());
    } catch (e) {
      onError?.(e);
    } finally {
      setTesting(false);
    }
  };

  if (!status) return null;
  return (
    <div className="bg-white px-4 py-3 rounded-2xl border border-sand-200 flex flex-wrap items-center gap-3 text-xs text-stone-600 shadow-2xs">
      <Bell className="w-4 h-4 text-terracotta-600 shrink-0" />
      <span className="flex-1 min-w-48">
        <strong className="text-petrol-950">Alertes Discord : </strong>
        {status.lastError ? (
          <span className="text-rose-700">en erreur, {status.lastError}.</span>
        ) : !status.enabled ? (
          'pas encore branchées (voir DEPLOIEMENT.md).'
        ) : status.lastSuccessAt ? (
          `branchées, dernier envoi le ${new Date(status.lastSuccessAt).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}.`
        ) : (
          'branchées, aucun envoi depuis le dernier démarrage du site.'
        )}
      </span>
      {status.enabled && (
        <button
          onClick={test}
          disabled={testing}
          className="max-sm:min-h-11 px-3 py-1.5 rounded-lg border border-sand-300 font-semibold hover:bg-sand-100 disabled:opacity-50 cursor-pointer"
        >
          {testing ? 'Envoi…' : 'Envoyer un test'}
        </button>
      )}
    </div>
  );
};
