import React, { useState } from 'react';
import { CalendarPlus } from 'lucide-react';
import type { Booking } from '../types';
import { formatWall, parisNow, shiftDate } from '../utils/availability';

interface ExtendBookingFormProps {
  booking: Booking;
  onExtend: (bookingId: string, returnDate: string, returnTime: string) => Promise<boolean>;
}

/** Change la date de retour d'un dossier, sans supplément. */
export const ExtendBookingForm: React.FC<ExtendBookingFormProps> = ({ booking, onExtend }) => {
  const original = booking.originalReturn ?? `${booking.returnDate}T${booking.returnTime}`;
  const today = parisNow().slice(0, 10);
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(shiftDate(booking.returnDate > today ? booking.returnDate : today, 1));
  const [time, setTime] = useState(booking.returnTime);
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    // En cas de succès, le dossier change et ce formulaire repart de zéro (voir `key`)
    if (!(await onExtend(booking.id, date, time))) setSaving(false);
  };

  const field = 'h-11 sm:h-9 px-3 rounded-lg border border-sand-300 bg-white';
  return (
    <div className="p-4 rounded-2xl bg-white border border-sand-200 text-xs text-stone-600 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p>
          Retour prévu le <strong className="text-petrol-950">{formatWall(`${booking.returnDate}T${booking.returnTime}`)}</strong>
          {booking.originalReturn && <> (prolongé, au départ : {formatWall(booking.originalReturn)})</>}
        </p>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="min-h-11 sm:min-h-9 px-3 rounded-lg border border-sand-300 font-semibold text-petrol-950 flex items-center gap-2 hover:bg-sand-100 cursor-pointer"
        >
          <CalendarPlus className="w-4 h-4" /> Prolonger
        </button>
      </div>
      {open && (
        <form onSubmit={submit} className="flex flex-wrap items-end gap-3 font-semibold text-stone-700">
          <label className="space-y-1">
            <span className="block">Nouveau retour</span>
            <input type="date" required min={original.slice(0, 10)} value={date} onChange={(e) => setDate(e.target.value)} className={field} />
          </label>
          <label className="space-y-1">
            <span className="block">Heure</span>
            <input type="time" required value={time} onChange={(e) => setTime(e.target.value)} className={field} />
          </label>
          <button type="submit" disabled={saving} className="h-11 sm:h-9 px-4 rounded-lg bg-terracotta-600 hover:bg-terracotta-700 disabled:opacity-60 text-white cursor-pointer">
            {saving ? 'Enregistrement…' : 'Enregistrer'}
          </button>
          <p className="w-full font-normal text-stone-500">Le prix ne change pas. Le client voit la nouvelle date dans « Mes réservations ».</p>
        </form>
      )}
    </div>
  );
};
