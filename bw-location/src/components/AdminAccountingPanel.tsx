import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Accounting, AccountingWeek, Booking, BOOKING_STATUS_LABELS } from '../types';
import * as api from '../api';

interface AdminAccountingPanelProps {
  bookings: Booking[]; // recharge les comptes à chaque changement de dossier
  onOpenBooking: (booking: Booking) => void;
  onError?: (e: unknown) => void;
}

const euros = (n: number) => `${n.toLocaleString('fr-FR')} €`;
const parseDay = (day: string) => new Date(`${day}T00:00:00Z`);
const addDays = (day: string, n: number) => {
  const d = parseDay(day);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const formatDay = (day: string, options: Intl.DateTimeFormatOptions) =>
  parseDay(day).toLocaleDateString('fr-FR', { timeZone: 'UTC', ...options });
const weekLabel = (start: string) =>
  `Du ${formatDay(start, { day: 'numeric', month: 'long' })} au ${formatDay(addDays(start, 6), { day: 'numeric', month: 'long', year: 'numeric' })}`;

const emptyWeek = (start: string): AccountingWeek => ({
  start, total: 0, collected: 0, upcoming: 0, taxes: 0, owner: 0, bw: 0, payments: [],
});

/** Chiffre d'affaires par semaine : une location longue est payée chaque semaine. */
export const AdminAccountingPanel: React.FC<AdminAccountingPanelProps> = ({ bookings, onOpenBooking, onError }) => {
  const [data, setData] = useState<Accounting | null>(null);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    api
      .adminAccounting()
      .then((d) => {
        if (!current) return;
        setData(d);
        setFailed(false);
      })
      .catch((e) => {
        if (!current) return;
        setFailed(true);
        onError?.(e);
      });
    return () => {
      current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookings]);

  if (failed || !data) {
    return <p className="text-sm text-stone-500">{failed ? 'Impossible de charger la comptabilité.' : 'Chargement de la comptabilité…'}</p>;
  }

  const start = selected ?? data.currentWeek;
  const week = data.weeks.find((w) => w.start === start) ?? emptyWeek(start);
  const navButton = 'w-11 h-11 shrink-0 rounded-xl border border-sand-300 bg-white hover:bg-sand-50 text-stone-700 flex items-center justify-center cursor-pointer';
  const cards = [
    { label: 'CA de la semaine', value: week.total, note: `${week.payments.length} paiement${week.payments.length > 1 ? 's' : ''}` },
    { label: 'Déjà encaissé', value: week.collected, note: 'Clés remises et échéance passée' },
    { label: 'À encaisser', value: week.upcoming, note: 'Échéance à venir ou clés non remises' },
    {
      label: 'Part B & W',
      value: week.bw,
      note: week.owner + week.taxes > 0
        ? `Hors ${euros(week.owner)} aux propriétaires et ${euros(week.taxes)} de taxes`
        : 'Aucun véhicule de particulier',
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <button type="button" aria-label="Semaine précédente" className={navButton} onClick={() => setSelected(addDays(start, -7))}>
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="text-center min-w-0">
          <h2 className="text-base sm:text-lg font-bold font-serif text-petrol-950">{weekLabel(start)}</h2>
          {start === data.currentWeek ? (
            <span className="text-xs text-stone-500">Semaine en cours</span>
          ) : (
            <button type="button" className="text-xs font-semibold text-terracotta-700 underline cursor-pointer" onClick={() => setSelected(null)}>
              Revenir à cette semaine
            </button>
          )}
        </div>
        <button type="button" aria-label="Semaine suivante" className={navButton} onClick={() => setSelected(addDays(start, 7))}>
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {cards.map((c) => (
          <div key={c.label} className="bg-white p-4 sm:p-5 rounded-2xl border border-sand-200 min-w-0">
            <div className="text-xs font-semibold text-stone-500">{c.label}</div>
            <div className="mt-1 text-xl sm:text-3xl font-bold font-serif text-petrol-950 break-words">{euros(c.value)}</div>
            <div className="mt-1 text-[11px] text-stone-500">{c.note}</div>
          </div>
        ))}
      </div>

      <section className="bg-white rounded-2xl border border-sand-200 overflow-hidden">
        <h3 className="px-4 sm:px-5 py-3 text-sm font-bold text-petrol-950 border-b border-sand-200">Paiements de la semaine</h3>
        {week.payments.length === 0 ? (
          <p className="p-6 text-center text-sm text-stone-600">Aucun paiement prévu cette semaine.</p>
        ) : (
          <ul className="divide-y divide-sand-200">
            {week.payments.map((p) => {
              const booking = bookings.find((b) => b.id === p.bookingId);
              return (
                <li key={`${p.bookingId}-${p.number}`}>
                  <button
                    type="button"
                    disabled={!booking}
                    onClick={() => booking && onOpenBooking(booking)}
                    className="w-full px-4 sm:px-5 py-3 flex items-center justify-between gap-3 text-left hover:bg-sand-50 cursor-pointer"
                  >
                    <span className="min-w-0 text-xs text-stone-600 space-y-0.5">
                      <span className="block text-sm font-bold text-petrol-950 break-words">{p.client} · {p.carName}</span>
                      <span className="block">
                        {formatDay(p.dueDate, { weekday: 'long', day: 'numeric', month: 'long' })}
                        {p.count > 1 && ` · semaine ${p.number} sur ${p.count}`}
                      </span>
                      <span className="block text-stone-500">
                        {p.bookingId} · {p.status === 'annulée' ? 'Annulée en cours de location' : BOOKING_STATUS_LABELS[p.status]}
                        {p.external && ` · Particulier : ${euros(p.bw)} pour B & W`}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block text-sm font-bold text-petrol-950">{euros(p.amount)}</span>
                      <span className={`text-[11px] font-semibold ${p.collected ? 'text-emerald-700' : 'text-amber-700'}`}>
                        {p.collected ? 'Encaissé' : 'À encaisser'}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {data.weeks.length > 0 && (
        <section className="bg-white rounded-2xl border border-sand-200 overflow-hidden">
          <h3 className="px-4 sm:px-5 py-3 text-sm font-bold text-petrol-950 border-b border-sand-200">Toutes les semaines</h3>
          <ul className="divide-y divide-sand-200 max-h-96 overflow-y-auto">
            {[...data.weeks].reverse().map((w) => (
              <li key={w.start}>
                <button
                  type="button"
                  aria-current={w.start === start}
                  onClick={() => setSelected(w.start)}
                  className={`w-full px-4 sm:px-5 py-3 flex items-center justify-between gap-3 text-left text-xs sm:text-sm hover:bg-sand-50 cursor-pointer ${w.start === start ? 'bg-sand-100' : ''}`}
                >
                  <span className="text-stone-700">
                    {weekLabel(w.start)}
                    {w.start === data.currentWeek && <strong className="text-petrol-950"> · en cours</strong>}
                  </span>
                  <strong className="shrink-0 text-petrol-950">{euros(w.total)}</strong>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-xs text-stone-500">
        Le premier paiement tombe le jour du départ, les suivants tous les 7 jours. Si la location est annulée ou rendue plus tôt,
        les paiements à venir disparaissent et ceux déjà encaissés restent. La caution n’est pas comptée.
      </p>
    </div>
  );
};
