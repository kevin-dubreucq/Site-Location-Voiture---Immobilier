import React, { useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Ban, ChevronLeft, ChevronRight, Phone, Trash2 } from 'lucide-react';
import * as api from '../api';
import { BOOKING_STATUS_LABELS } from '../types';
import type { Booking, Car, VehicleBlock } from '../types';
import { daysFrom, formatWall, lateLabel, parisNow, shiftDate } from '../utils/availability';

interface AdminPlanningPanelProps {
  cars: Car[];
  bookings: Booking[];
  onOpenBooking: (booking: Booking) => void;
  onError?: (e: unknown) => void;
}

interface Bar {
  id: string;
  carId: string;
  carName: string;
  from: string;
  to: string;
  label: string;
  title: string;
  color: string;
  booking?: Booking;
}

const DAYS_SHOWN = 14;
const LANE_HEIGHT = 30;

const STATUS_COLORS: Record<Booking['status'], string> = {
  en_attente: 'bg-amber-200 text-amber-950 border-amber-400',
  confirmée: 'bg-sky-200 text-sky-950 border-sky-400',
  clés_remises: 'bg-emerald-200 text-emerald-950 border-emerald-400',
  terminée: 'bg-stone-200 text-stone-700 border-stone-300',
  annulée: '',
};
const LATE_COLOR = 'bg-rose-200 text-rose-950 border-rose-400';
const BLOCK_COLOR = 'bg-stone-700 text-white border-stone-800';
const LEGEND = [
  ['En attente', STATUS_COLORS.en_attente],
  ['Confirmée', STATUS_COLORS.confirmée],
  ['Clés remises', STATUS_COLORS.clés_remises],
  ['En retard', LATE_COLOR],
  ['Terminée', STATUS_COLORS.terminée],
  ['Bloqué', BLOCK_COLOR],
];

const clientOf = (b: Booking) => `${b.driver.firstName} ${b.driver.lastName}`;
const pickupOf = (b: Booking) => `${b.pickupDate}T${b.pickupTime}`;
const returnOf = (b: Booking) => `${b.returnDate}T${b.returnTime}`;
const frenchDay = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('fr-FR', { ...options, timeZone: 'UTC' });

/** Range les barres sur plusieurs lignes quand elles se chevauchent. */
function toLanes(bars: Bar[]): Bar[][] {
  const lanes: Bar[][] = [];
  for (const bar of [...bars].sort((a, b) => a.from.localeCompare(b.from))) {
    const lane = lanes.find((l) => l[l.length - 1].to <= bar.from);
    if (lane) lane.push(bar);
    else lanes.push([bar]);
  }
  return lanes;
}

const DayList: React.FC<{
  title: string;
  icon: React.ReactNode;
  empty: string;
  items: { booking: Booking; time: string; note: string; late?: boolean }[];
  onOpen: (booking: Booking) => void;
}> = ({ title, icon, empty, items, onOpen }) => (
  <section className="bg-white p-4 rounded-2xl border border-sand-200 shadow-2xs">
    <h3 className="flex items-center gap-2 text-sm font-bold text-petrol-950 mb-2">
      {icon}
      {title} ({items.length})
    </h3>
    {items.length === 0 ? (
      <p className="text-xs text-stone-500">{empty}</p>
    ) : (
      <ul className="divide-y divide-sand-100">
        {items.map(({ booking, time, note, late }) => (
          <li key={booking.id}>
            <button
              onClick={() => onOpen(booking)}
              className="w-full min-h-11 py-2 flex items-start gap-3 text-left text-xs text-stone-600 hover:bg-sand-50 rounded-lg cursor-pointer"
            >
              <strong className={`w-12 shrink-0 text-sm ${late ? 'text-rose-700' : 'text-petrol-950'}`}>{time}</strong>
              <span className="min-w-0">
                <strong className="block text-petrol-950">{booking.car.name}</strong>
                <span className="block">
                  {clientOf(booking)} · <Phone className="inline w-3 h-3" /> {booking.driver.phone || 'non renseigné'}
                </span>
                <span className={late ? 'font-bold text-rose-700' : ''}>{note}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    )}
  </section>
);

/** Départs et retours du jour, puis une ligne par véhicule et une barre par location ou blocage. */
export const AdminPlanningPanel: React.FC<AdminPlanningPanelProps> = ({ cars, bookings, onOpenBooking, onError }) => {
  const now = parisNow();
  const today = now.slice(0, 10);
  const [firstDay, setFirstDay] = useState(() => shiftDate(today, -1));
  const [search, setSearch] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [blocks, setBlocks] = useState<VehicleBlock[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({ carId: '', firstDay: today, lastDay: today, reason: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.adminListBlocks().then(setBlocks).catch((e) => onError?.(e));
    // Chargement à l'ouverture de l'onglet uniquement
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addBlock = async (force = false): Promise<void> => {
    setSaving(true);
    try {
      setBlocks(await api.adminAddBlock({ ...form, force }));
      setFormOpen(false);
      setForm({ carId: '', firstDay: today, lastDay: today, reason: '' });
    } catch (e) {
      if (e instanceof api.ApiError && e.canForce && !force) {
        if (window.confirm(`${e.message}\n\nBloquer quand même ce véhicule ?`)) await addBlock(true);
        return;
      }
      onError?.(e);
    } finally {
      setSaving(false);
    }
  };

  const removeBlock = async (block: VehicleBlock) => {
    if (!window.confirm(`Débloquer ${block.carName} ? Le véhicule pourra de nouveau être réservé à ces dates.`)) return;
    try {
      setBlocks(await api.adminRemoveBlock(block.id));
    } catch (e) {
      onError?.(e);
    }
  };

  const isLate = (b: Booking) => lateLabel(b, now) !== null;

  const departures = bookings
    .filter((b) => b.pickupDate === today && ['en_attente', 'confirmée', 'clés_remises'].includes(b.status))
    .sort((a, b) => a.pickupTime.localeCompare(b.pickupTime))
    .map((booking) => ({ booking, time: booking.pickupTime, note: BOOKING_STATUS_LABELS[booking.status] }));
  const returns = bookings
    .filter((b) => b.status === 'clés_remises' && b.returnDate <= today)
    .sort((a, b) => returnOf(a).localeCompare(returnOf(b)))
    .map((booking) => ({
      booking,
      time: booking.returnTime,
      late: isLate(booking),
      note: isLate(booking) ? `En retard de ${lateLabel(booking, now)}, prévu le ${formatWall(returnOf(booking))}` : 'À rendre aujourd’hui',
    }));

  const lastDay = shiftDate(firstDay, DAYS_SHOWN - 1);
  const days = Array.from({ length: DAYS_SHOWN }, (_, i) => shiftDate(firstDay, i));
  const bars: Bar[] = [
    ...bookings
      .filter((b) => b.status !== 'annulée')
      .map((b) => ({
        id: b.id,
        carId: b.car.id,
        carName: b.car.name,
        from: pickupOf(b),
        to: isLate(b) ? now : returnOf(b),
        label: clientOf(b),
        title: `${b.id} · ${clientOf(b)} · du ${formatWall(pickupOf(b))} au ${formatWall(returnOf(b))} · ${isLate(b) ? `En retard de ${lateLabel(b, now)}` : BOOKING_STATUS_LABELS[b.status]}`,
        color: isLate(b) ? LATE_COLOR : STATUS_COLORS[b.status],
        booking: b,
      })),
    ...blocks.map((b) => ({
      id: b.id,
      carId: b.carId,
      carName: b.carName,
      from: b.from,
      to: b.to,
      label: b.reason || 'Bloqué',
      title: `Bloqué du ${formatWall(b.from)} au ${formatWall(b.to)}${b.reason ? ` · ${b.reason}` : ''}`,
      color: BLOCK_COLOR,
    })),
  ].filter((bar) => bar.from <= `${lastDay}T23:59` && bar.to >= `${firstDay}T00:00`);

  // Un véhicule retiré de la flotte garde sa ligne tant qu'il a une location affichée
  const names = new Map(cars.map((c) => [c.id, c.name]));
  for (const bar of bars) if (!names.has(bar.carId)) names.set(bar.carId, bar.carName);
  const query = search.trim().toLowerCase();
  const rows = [...names]
    .map(([id, name]) => ({ id, name, bars: bars.filter((b) => b.carId === id) }))
    .filter((row) => (showAll || query !== '' || row.bars.length > 0) && row.name.toLowerCase().includes(query))
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'));

  const currentBlocks = blocks.filter((b) => b.to >= now).sort((a, b) => a.from.localeCompare(b.from));
  const nowOffset = daysFrom(firstDay, now);
  const navButton = 'min-h-11 sm:min-h-9 px-3 rounded-lg border border-sand-300 text-xs font-semibold text-stone-700 hover:bg-sand-100 cursor-pointer';
  const field = 'w-full h-11 sm:h-9 px-3 rounded-lg border border-sand-300 text-xs bg-white';

  return (
    <div className="space-y-4">
      <div className="grid md:grid-cols-2 gap-4">
        <DayList
          title="Départs du jour"
          icon={<ArrowUpRight className="w-4 h-4 text-terracotta-600" />}
          empty="Aucun départ aujourd’hui."
          items={departures}
          onOpen={onOpenBooking}
        />
        <DayList
          title="Retours du jour"
          icon={<ArrowDownLeft className="w-4 h-4 text-terracotta-600" />}
          empty="Aucun retour aujourd’hui."
          items={returns}
          onOpen={onOpenBooking}
        />
      </div>

      <section className="bg-white rounded-2xl border border-sand-200 shadow-2xs overflow-hidden">
        <div className="p-4 flex flex-wrap items-center gap-2 border-b border-sand-200">
          <button aria-label="Semaine précédente" onClick={() => setFirstDay(shiftDate(firstDay, -7))} className={navButton}>
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button onClick={() => setFirstDay(shiftDate(today, -1))} className={navButton}>Aujourd’hui</button>
          <button aria-label="Semaine suivante" onClick={() => setFirstDay(shiftDate(firstDay, 7))} className={navButton}>
            <ChevronRight className="w-4 h-4" />
          </button>
          <strong className="text-xs text-petrol-950 mr-auto">
            Du {frenchDay(firstDay, { day: 'numeric', month: 'long' })} au {frenchDay(lastDay, { day: 'numeric', month: 'long', year: 'numeric' })}
          </strong>
          <input
            type="search"
            aria-label="Chercher un véhicule"
            placeholder="Chercher un véhicule"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`${field} sm:w-48`}
          />
          <label className="flex items-center gap-2 min-h-11 sm:min-h-9 text-xs text-stone-700 cursor-pointer">
            <input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} className="w-4 h-4" />
            Tous les véhicules
          </label>
          <button
            onClick={() => setFormOpen(!formOpen)}
            aria-expanded={formOpen}
            className="min-h-11 sm:min-h-9 px-3 rounded-lg bg-petrol-900 hover:bg-petrol-800 text-white text-xs font-semibold flex items-center gap-2 cursor-pointer"
          >
            <Ban className="w-3.5 h-3.5" /> Bloquer un véhicule
          </button>
        </div>

        {formOpen && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addBlock();
            }}
            className="p-4 bg-sand-50 border-b border-sand-200 grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end text-xs font-semibold text-stone-700"
          >
            <label className="space-y-1">
              <span>Véhicule</span>
              <select required value={form.carId} onChange={(e) => setForm({ ...form, carId: e.target.value })} className={field}>
                <option value="">Choisir…</option>
                {[...cars].sort((a, b) => a.name.localeCompare(b.name, 'fr')).map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span>Premier jour</span>
              <input
                type="date"
                required
                value={form.firstDay}
                onChange={(e) => setForm({ ...form, firstDay: e.target.value, lastDay: form.lastDay < e.target.value ? e.target.value : form.lastDay })}
                className={field}
              />
            </label>
            <label className="space-y-1">
              <span>Dernier jour (compris)</span>
              <input type="date" required min={form.firstDay} value={form.lastDay} onChange={(e) => setForm({ ...form, lastDay: e.target.value })} className={field} />
            </label>
            <label className="space-y-1">
              <span>Motif (facultatif)</span>
              <input type="text" maxLength={80} placeholder="Réparation" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className={field} />
            </label>
            <button type="submit" disabled={saving} className="h-11 sm:h-9 px-4 rounded-lg bg-terracotta-600 hover:bg-terracotta-700 disabled:opacity-60 text-white cursor-pointer">
              {saving ? 'Enregistrement…' : 'Bloquer'}
            </button>
          </form>
        )}

        <div className="overflow-x-auto">
          <div className="min-w-[900px]">
            <div className="flex border-b border-sand-200 bg-sand-50 text-[11px] text-stone-500">
              <div className="w-32 sm:w-48 shrink-0 sticky left-0 z-20 bg-sand-50 border-r border-sand-200 p-2 font-semibold">Véhicule</div>
              <div className="flex-1 flex">
                {days.map((d) => (
                  <div key={d} className={`flex-1 py-2 text-center ${d === today ? 'bg-terracotta-500 text-petrol-950 font-bold' : ''}`}>
                    <span className="block">{frenchDay(d, { weekday: 'short' })}</span>
                    {d.slice(8)}/{d.slice(5, 7)}
                  </div>
                ))}
              </div>
            </div>

            {rows.length === 0 && (
              <p className="p-8 text-center text-xs text-stone-500">
                {query ? 'Aucun véhicule à ce nom.' : 'Aucune location sur ces deux semaines.'}
              </p>
            )}
            {rows.map((row) => {
              const lanes = toLanes(row.bars);
              return (
                <div key={row.id} className="flex border-b border-sand-100">
                  <div className="w-32 sm:w-48 shrink-0 sticky left-0 z-20 bg-white border-r border-sand-200 px-2 py-2.5 text-xs font-semibold text-petrol-950">{row.name}</div>
                  <div className="flex-1 relative" style={{ minHeight: Math.max(1, lanes.length) * LANE_HEIGHT + 8 }}>
                    <div className="absolute inset-0 flex" aria-hidden="true">
                      {days.map((d) => (
                        <div key={d} className="flex-1 border-r border-sand-100" />
                      ))}
                    </div>
                    {nowOffset >= 0 && nowOffset <= DAYS_SHOWN && (
                      <div className="absolute inset-y-0 w-px bg-rose-500" style={{ left: `${(nowOffset / DAYS_SHOWN) * 100}%` }} aria-hidden="true" />
                    )}
                    {lanes.flatMap((lane, laneIndex) =>
                      lane.map((bar) => {
                        const start = Math.max(0, daysFrom(firstDay, bar.from));
                        const end = Math.min(DAYS_SHOWN, daysFrom(firstDay, bar.to));
                        const { booking } = bar;
                        const className = `absolute z-10 h-[26px] min-w-2 px-1.5 rounded-md border text-[11px] font-semibold text-left leading-6 truncate ${bar.color}`;
                        const style = {
                          left: `${(start / DAYS_SHOWN) * 100}%`,
                          width: `${((end - start) / DAYS_SHOWN) * 100}%`,
                          top: laneIndex * LANE_HEIGHT + 6,
                        };
                        return booking ? (
                          <button key={bar.id} title={bar.title} aria-label={bar.title} onClick={() => onOpenBooking(booking)} className={`${className} cursor-pointer hover:brightness-95`} style={style}>
                            {bar.label}
                          </button>
                        ) : (
                          <div key={bar.id} title={bar.title} className={className} style={style}>{bar.label}</div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="p-4 flex flex-wrap gap-x-4 gap-y-2 text-[11px] text-stone-600">
          {LEGEND.map(([label, color]) => (
            <span key={label} className="flex items-center gap-1.5">
              <span className={`w-4 h-3 rounded border ${color}`} /> {label}
            </span>
          ))}
        </div>
      </section>

      {currentBlocks.length > 0 && (
        <section className="bg-white p-4 rounded-2xl border border-sand-200 shadow-2xs">
          <h3 className="text-sm font-bold text-petrol-950 mb-2">Véhicules bloqués ({currentBlocks.length})</h3>
          <ul className="divide-y divide-sand-100 text-xs text-stone-600">
            {currentBlocks.map((b) => (
              <li key={b.id} className="py-2 flex items-center gap-3">
                <span className="flex-1">
                  <strong className="text-petrol-950">{b.carName}</strong> · du {frenchDay(b.from.slice(0, 10), { day: 'numeric', month: 'long' })} au{' '}
                  {frenchDay(b.to.slice(0, 10), { day: 'numeric', month: 'long' })} compris{b.reason && ` · ${b.reason}`}
                </span>
                <button onClick={() => removeBlock(b)} className="min-h-11 sm:min-h-9 px-3 rounded-lg border border-sand-300 font-semibold flex items-center gap-1.5 hover:bg-sand-100 cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" /> Débloquer
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};
