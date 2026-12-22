import React, { useState } from 'react';
import { Booking, ReviewInput } from '../types';
import { StarInput, StarRow } from './ui/Stars';

interface ReviewFormProps {
  booking: Booking;
  onSubmit: (review: ReviewInput) => Promise<void>;
}

/** Avis du client sur une location terminée : prestation, véhicule, commentaire libre. */
export const ReviewForm: React.FC<ReviewFormProps> = ({ booking, onSubmit }) => {
  const [serviceRating, setServiceRating] = useState(0);
  const [vehicleRating, setVehicleRating] = useState(0);
  const [comment, setComment] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (booking.review) {
    return (
      <div className="bg-white p-4 rounded-xl border border-sand-200 space-y-2 text-xs">
        <h4 className="text-sm font-bold text-petrol-950">Votre avis</h4>
        <div className="flex items-center justify-between text-stone-600">Prestation <StarRow value={booking.review.serviceRating} /></div>
        <div className="flex items-center justify-between text-stone-600">Véhicule <StarRow value={booking.review.vehicleRating} /></div>
        {booking.review.comment && <p className="text-stone-600 break-words">{booking.review.comment}</p>}
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serviceRating || !vehicleRating) {
      setError('Donnez une note à la prestation et au véhicule.');
      return;
    }
    setSending(true);
    setError(null);
    try {
      await onSubmit({ serviceRating, vehicleRating, comment: comment.trim() });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Envoi impossible.');
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white p-4 rounded-xl border border-sand-200 space-y-3">
      <h4 className="text-sm font-bold text-petrol-950">Notez votre location</h4>
      <StarInput label="La prestation B & W" name="serviceRating" value={serviceRating} onChange={(n) => { setServiceRating(n); setError(null); }} />
      <StarInput label={booking.car.name} name="vehicleRating" value={vehicleRating} onChange={(n) => { setVehicleRating(n); setError(null); }} />
      <label className="block text-xs font-semibold text-petrol-950">
        Commentaire (facultatif)
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={500}
          rows={3}
          className="mt-1 w-full px-3 py-2 rounded-lg border border-sand-300 bg-white text-xs font-normal text-stone-700 focus:outline-hidden focus:border-terracotta-600"
        />
      </label>
      {error && <p role="alert" className="text-xs text-rose-700">{error}</p>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] text-stone-500">Publié avec votre prénom et l’initiale de votre nom.</span>
        <button
          type="submit"
          disabled={sending}
          className="px-4 py-2 rounded-xl bg-terracotta-600 hover:bg-terracotta-700 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
        >
          {sending ? 'Envoi…' : 'Publier mon avis'}
        </button>
      </div>
    </form>
  );
};
