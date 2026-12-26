import React, { useState } from 'react';
import type { Booking } from '../types';
import { firstPickup, formatWall, pickupHours } from '../utils/availability';
import { bookingDurationLabel } from '../utils/pricing';

interface MoveBookingFormProps {
  booking: Booking;
  onMove: (bookingId: string, pickupDate: string, pickupTime: string) => Promise<boolean>;
}

/** Départ prévu déjà passé : décale tout le séjour, même durée et même prix. */
export const MoveBookingForm: React.FC<MoveBookingFormProps> = ({ booking, onMove }) => {
  const [first] = useState(firstPickup);
  const [date, setDate] = useState(first.date);
  const [chosenTime, setTime] = useState(first.time);
  const [saving, setSaving] = useState(false);
  const times = pickupHours(date);
  const time = times.includes(chosenTime) ? chosenTime : times[0];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    // En cas de succès, le dossier change et ce formulaire disparaît
    if (!(await onMove(booking.id, date, time))) setSaving(false);
  };

  const field = 'h-11 sm:h-9 px-3 rounded-lg border border-amber-300 bg-white';
  return (
    <form onSubmit={submit} className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex flex-wrap items-end gap-3">
      <p className="w-full">
        <strong>Départ déjà passé.</strong> Il était prévu le {formatWall(`${booking.pickupDate}T${booking.pickupTime}`)}. Voyez la nouvelle date avec le client.
        La durée ({bookingDurationLabel(booking)}) et le prix ne changent pas.
      </p>
      <label className="space-y-1 font-semibold">
        <span className="block">Nouveau départ</span>
        <input type="date" required min={first.date} value={date} onChange={(e) => setDate(e.target.value)} className={field} />
      </label>
      <label className="space-y-1 font-semibold">
        <span className="block">Heure</span>
        <select value={time} onChange={(e) => setTime(e.target.value)} className={field}>
          {times.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </label>
      <button type="submit" disabled={saving} className="h-11 sm:h-9 px-4 rounded-lg bg-terracotta-600 hover:bg-terracotta-700 disabled:opacity-60 text-white font-semibold cursor-pointer">
        {saving ? 'Enregistrement…' : 'Décaler le départ'}
      </button>
    </form>
  );
};
