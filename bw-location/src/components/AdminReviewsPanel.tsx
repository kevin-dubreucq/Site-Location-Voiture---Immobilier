import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Trash2 } from 'lucide-react';
import { AdminReview, PublicReviews } from '../types';
import * as api from '../api';
import { StarRow } from './ui/Stars';

interface AdminReviewsPanelProps {
  onChanged?: (data: PublicReviews) => void;
  onError?: (e: unknown) => void;
}

/** Modération : masquer (réversible) ou supprimer un avis. */
export const AdminReviewsPanel: React.FC<AdminReviewsPanelProps> = ({ onChanged, onError }) => {
  const [reviews, setReviews] = useState<AdminReview[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    api.adminListReviews().then(setReviews).catch((e) => {
      setFailed(true);
      onError?.(e);
    });
    // Chargement à l'ouverture de l'onglet uniquement
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const run = async (call: () => ReturnType<typeof api.adminDeleteReview>) => {
    try {
      const res = await call();
      setReviews(res.adminReviews);
      onChanged?.(res);
    } catch (e) {
      onError?.(e);
    }
  };

  const handleDelete = (r: AdminReview) => {
    if (window.confirm(`Supprimer définitivement l’avis de ${r.author} ? Le client pourra en laisser un nouveau.`)) {
      run(() => api.adminDeleteReview(r.id));
    }
  };

  if (!reviews) {
    return <p className="text-sm text-stone-500">{failed ? 'Impossible de charger les avis.' : 'Chargement des avis…'}</p>;
  }
  if (reviews.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-sand-200 p-8 text-center text-sm text-stone-600">
        Aucun avis pour l’instant. Un client peut noter sa location dès que son dossier passe en « Restituée ».
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {reviews.map((r) => (
        <li key={r.id} className={`bg-white rounded-2xl border border-sand-200 p-5 flex flex-col sm:flex-row sm:items-start gap-4 ${r.hidden ? 'opacity-60' : ''}`}>
          <div className="flex-1 min-w-0 text-xs text-stone-600 space-y-1.5">
            <div className="text-sm font-bold text-petrol-950">
              {r.author} · {r.carName}
              {r.hidden && <span className="ml-2 px-2 py-0.5 rounded-full bg-stone-200 text-stone-700 text-[10px]">Masqué</span>}
            </div>
            <div className="text-stone-500">{r.bookingId} · {new Date(r.createdAt).toLocaleDateString('fr-FR')}</div>
            <div className="flex flex-wrap gap-x-5 gap-y-1">
              <span className="flex items-center gap-2">Prestation <StarRow value={r.serviceRating} /></span>
              <span className="flex items-center gap-2">Véhicule <StarRow value={r.vehicleRating} /></span>
            </div>
            {r.comment && <p className="text-stone-700 break-words">{r.comment}</p>}
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              onClick={() => run(() => api.adminSetReviewHidden(r.id, !r.hidden))}
              className="max-sm:min-h-11 max-sm:flex-1 max-sm:justify-center px-3 py-2 rounded-xl border border-sand-300 text-stone-700 hover:bg-sand-50 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              {r.hidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              {r.hidden ? 'Afficher' : 'Masquer'}
            </button>
            <button
              onClick={() => handleDelete(r)}
              className="max-sm:min-h-11 max-sm:flex-1 max-sm:justify-center px-3 py-2 rounded-xl border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Supprimer
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
};
