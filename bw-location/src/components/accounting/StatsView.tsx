import React, { useState } from 'react';
import { Accounting } from '../../types';
import { addDays, dollars, formatDay, monthLabel, weekLabel } from '../../utils/accounting';
import { Card, Row, Rows, Section } from './ui';

const WEEKS_SHOWN = 8;

/** Évolution par semaine, total du mois et véhicules les plus rentables. */
export const StatsView: React.FC<{ data: Accounting; onSelectWeek: (start: string) => void }> = ({ data, onSelectWeek }) => {
  const [period, setPeriod] = useState(data.today.slice(0, 7));
  const [hovered, setHovered] = useState<string | null>(null);

  const caOf = (start: string) => data.weeks.find((w) => w.start === start)?.ca ?? 0;
  const bars = Array.from({ length: WEEKS_SHOWN }, (_, i) => {
    const start = addDays(data.currentWeek, (i - WEEKS_SHOWN + 1) * 7);
    return { start, ca: caOf(start), previous: caOf(addDays(start, -7)) };
  });
  const max = Math.max(1, ...bars.map((b) => b.ca));
  const shown = bars.find((b) => b.start === hovered) ?? bars[bars.length - 1];
  const diff = shown.ca - shown.previous;

  const months = [...new Set([data.today.slice(0, 7), ...data.months.map((m) => m.month)])].sort().reverse();
  const month = data.months.find((m) => m.month === period);
  const employees = period === 'all' ? data.employees : month?.employees ?? [];
  const vehicles = period === 'all' ? data.vehicles : month?.vehicles ?? [];

  return (
    <div className="space-y-5">
      <Section title="CA des 8 dernières semaines">
        <div className="p-4 sm:p-5">
          <p className="text-sm text-stone-600" aria-live="polite">
            {weekLabel(shown.start)} : <strong className="text-petrol-950">{dollars(shown.ca)}</strong>
            {`, ${diff === 0 ? 'comme' : `${dollars(Math.abs(diff))} de ${diff > 0 ? 'plus' : 'moins'} que`} la semaine d’avant`}
          </p>
          <div className="mt-4 flex items-end gap-1 h-44 border-b border-sand-300">
            {bars.map((b) => (
              <button
                key={b.start}
                type="button"
                aria-label={`${weekLabel(b.start)} : ${dollars(b.ca)}. Ouvrir la semaine`}
                onClick={() => onSelectWeek(b.start)}
                onMouseEnter={() => setHovered(b.start)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => setHovered(b.start)}
                onBlur={() => setHovered(null)}
                className="flex-1 h-full flex items-end justify-center cursor-pointer hover:bg-sand-50"
              >
                <span
                  className={`w-full max-w-6 rounded-t bg-ember-600 ${hovered && hovered !== b.start ? 'opacity-50' : ''}`}
                  style={{ height: `${(Math.max(0, b.ca) / max) * 100}%` }}
                />
              </button>
            ))}
          </div>
          <div className="mt-1.5 flex gap-1 text-[11px] text-stone-500" aria-hidden="true">
            {bars.map((b) => <span key={b.start} className="flex-1 text-center">{formatDay(b.start, { day: '2-digit', month: '2-digit' })}</span>)}
          </div>
        </div>
      </Section>

      <label className="flex flex-wrap items-center gap-2 text-sm font-semibold text-petrol-950">
        Période
        <select value={period} onChange={(e) => setPeriod(e.target.value)} className="h-11 px-3 rounded-lg border border-sand-300 bg-white text-sm">
          {months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
          <option value="all">Depuis le début</option>
        </select>
      </label>

      {(() => {
        const sum = (key: 'ca' | 'expenses' | 'profit') =>
          period === 'all' ? data.months.reduce((t, m) => t + m[key], 0) : month?.[key] ?? 0;
        return (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            <Card label="CA encaissé" value={dollars(sum('ca'))} />
            <Card label="Dépenses" value={dollars(sum('expenses'))} />
            <Card label="Bénéfice" value={dollars(sum('profit'))} note="Après commissions, taxes, propriétaires et dépenses" />
          </div>
        );
      })()}

      <Section title="Encaissé par employé" empty={employees.length === 0 ? 'Aucun paiement encaissé sur cette période.' : undefined}>
        <Rows>
          {employees.map((e) => (
            <Row
              key={e.name}
              title={e.name}
              details={[`${e.payments} paiement${e.payments > 1 ? 's' : ''} · commission de ${dollars(e.commission)}`]}
              amount={dollars(e.amount)}
            />
          ))}
        </Rows>
      </Section>
      <p className="text-xs text-stone-500">La commission va au compte qui marque la location comme payée : 70 % de la part de B & W.</p>

      <Section title="Véhicules qui rapportent le plus" empty={vehicles.length === 0 ? 'Aucun paiement encaissé sur cette période.' : undefined}>
        <ol className="divide-y divide-sand-200">
          {vehicles.map((v, i) => (
            <li key={v.carId} className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3 text-sm">
              <span className="min-w-0 break-words text-stone-700">
                <strong className="text-petrol-950">{i + 1}. {v.carName}</strong> · {v.payments} paiement{v.payments > 1 ? 's' : ''}
              </span>
              <strong className="shrink-0 text-petrol-950">{dollars(v.amount)}</strong>
            </li>
          ))}
        </ol>
      </Section>
      <p className="text-xs text-stone-500">Classement selon la part de B & W, avant commissions et dépenses.</p>
    </div>
  );
};
