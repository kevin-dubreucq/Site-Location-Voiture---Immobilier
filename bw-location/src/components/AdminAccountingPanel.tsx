import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Lock, LockOpen, Plus } from 'lucide-react';
import { Accounting, AccountingWeek, Booking, JournalRow, PaymentMethod, Payout, UnpaidInstallment } from '../types';
import * as api from '../api';
import { JOURNAL_LABELS, SECTOR_LABELS, addDays, downloadJournal, dollars, formatDay, weekLabel } from '../utils/accounting';
import { PAYMENT_LABELS } from '../utils/receipt';
import { ActionDialog, DialogConfig, DialogField } from './accounting/ActionDialog';
import { StatsView } from './accounting/StatsView';
import { Button, Card, Row, Rows, Section } from './accounting/ui';

interface AdminAccountingPanelProps {
  data: Accounting | null;
  failed: boolean;
  bookings: Booking[];
  onChange: (data: Accounting) => void;
  /** Une remise ou un paiement modifie un dossier, pas seulement la comptabilité */
  onBookingsChanged?: () => void;
  onOpenBooking: (booking: Booking) => void;
  onError?: (e: unknown) => void;
}

type View = 'week' | 'late' | 'deposits' | 'payouts' | 'stats';

const STATE_LABELS: Record<UnpaidInstallment['state'], { text: string; className: string }> = {
  late: { text: 'En retard', className: 'text-rose-700' },
  due: { text: 'À encaisser', className: 'text-amber-700' },
  keys: { text: 'Clés non remises', className: 'text-stone-600' },
};

const PAYOUT_LABELS: Record<Payout['kind'], string> = { owner: 'Propriétaire', commission: 'Commission', taxes: '' };

const sumOf = (list: { amount: number }[]) => list.reduce((t, x) => t + x.amount, 0);
const emptyWeek = (start: string): AccountingWeek => ({
  start, ca: 0, caVehicles: 0, caProperty: 0, payments: 0, adjustments: 0, expenses: 0, taxes: 0, owner: 0, commissions: 0, bonuses: 0, profit: 0, remaining: 0, employees: [], closed: null,
});

/** Comptabilité : le CA d'une semaine est l'argent reçu cette semaine-là, confirmé par un employé. */
export const AdminAccountingPanel: React.FC<AdminAccountingPanelProps> = ({ data, failed, bookings, onChange, onBookingsChanged, onOpenBooking, onError }) => {
  const [view, setView] = useState<View>('week');
  const [selected, setSelected] = useState<string | null>(null);
  const [dialog, setDialog] = useState<DialogConfig | null>(null);

  if (!data) {
    return <p className="text-sm text-stone-500">{failed ? 'Impossible de charger la comptabilité.' : 'Chargement de la comptabilité…'}</p>;
  }

  const start = selected ?? data.currentWeek;
  const week = data.weeks.find((w) => w.start === start) ?? emptyWeek(start);
  const late = data.unpaid.filter((p) => p.state === 'late');
  const held = data.deposits.filter((d) => !d.returnedOn);
  const returned = data.deposits.filter((d) => d.returnedOn);

  const dateField = (label: string): DialogField => ({ name: 'date', label, type: 'date', value: data.today, max: data.today });

  const undo = async (question: string, kind: Parameters<typeof api.adminUndoAccounting>[0], id: string) => {
    if (!window.confirm(question)) return;
    try {
      onChange(await api.adminUndoAccounting(kind, id));
      if (kind === 'payments') onBookingsChanged?.();
    } catch (e) {
      onError?.(e);
    }
  };

  const openPay = (items: UnpaidInstallment[]) =>
    setDialog({
      title: 'Confirmer le paiement',
      description: `${items[0].client} a payé ${dollars(sumOf(items))}${items.length > 1 ? ` (${items.length} locations)` : ''}.`,
      submitLabel: 'Marquer comme payé',
      fields: [
        {
          name: 'method', label: 'Moyen de paiement', type: 'select',
          options: [{ value: '', label: 'Choisir…' }, ...Object.entries(PAYMENT_LABELS).map(([value, label]) => ({ value, label }))],
        },
        dateField('Date du paiement'),
      ],
      onSubmit: async (v) => {
        onChange(await api.adminPayInstallments(items.map(({ bookingId, number }) => ({ bookingId, number })), v.date, v.method as PaymentMethod));
        onBookingsChanged?.();
      },
    });

  const openEntry = (expense: boolean) => {
    const kinds: JournalRow['type'][] = expense ? ['salaire', 'reparation', 'achat', 'autre'] : ['ajustement_plus', 'ajustement_moins', 'remboursement', 'amende', 'degats'];
    setDialog({
      title: expense ? 'Ajouter une dépense' : 'Ajouter un ajustement',
      description: expense ? 'Les commissions des employés sont déjà comptées : ne les ajoutez pas ici en salaire.' : 'Un ajustement en moins ou un remboursement baisse le CA. Les autres l’augmentent. Pour baisser un prix pas encore payé, utilisez « Remise ».',
      submitLabel: 'Ajouter',
      fields: [
        { name: 'kind', label: 'Type', type: 'select', value: kinds[0], options: kinds.map((k) => ({ value: k, label: JOURNAL_LABELS[k] })) },
        { name: 'amount', label: 'Montant en $', type: 'number', min: 1 },
        { name: 'label', label: 'Motif', type: 'text' },
        ...(expense ? [] : [{ name: 'sector', label: 'Activité', type: 'select' as const, value: 'vehicules', options: Object.entries(SECTOR_LABELS).map(([value, label]) => ({ value, label })) }]),
        {
          name: 'bookingId', label: 'Dossier (facultatif)', type: 'select', optional: true,
          options: [{ value: '', label: 'Aucun' }, ...bookings.map((b) => ({ value: b.id, label: `${b.driver.firstName} ${b.driver.lastName} · ${b.car.name} · ${b.id}` }))],
        },
        dateField('Date'),
      ],
      onSubmit: async (v) =>
        onChange(await api.adminAddEntry({ kind: v.kind, amount: Number(v.amount), label: v.label, sector: v.sector as JournalRow['sector'], bookingId: v.bookingId || undefined, date: v.date })),
    });
  };

  // Dans une semaine passée, la date proposée est son dernier jour : la prime reste dans la semaine affichée
  const openBonus = () =>
    setDialog({
      title: 'Ajouter une prime',
      description: 'Elle s’ajoute à la commission et baisse le bénéfice de la semaine.',
      submitLabel: 'Ajouter',
      fields: [
        { name: 'label', label: 'Employé et motif', type: 'text' },
        { name: 'amount', label: 'Montant en $', type: 'number', min: 1 },
        { ...dateField('Date'), value: start < data.currentWeek ? addDays(start, 6) : data.today },
      ],
      onSubmit: async (v) => onChange(await api.adminAddEntry({ kind: 'prime', amount: Number(v.amount), label: v.label, date: v.date })),
    });

  // Dossiers auxquels il reste quelque chose à payer, ou qui ont déjà une remise à modifier
  const payable = bookings.filter(
    (b) => b.status !== 'annulée' && (b.status === 'en_attente' || b.discount || data.unpaid.some((p) => p.bookingId === b.id))
  );

  const openDiscount = (bookingId?: string) => {
    const current = data.discounts.find((d) => d.bookingId === bookingId);
    const booking = bookings.find((b) => b.id === bookingId);
    setDialog({
      title: current ? 'Modifier la remise' : 'Faire une remise',
      description: [
        booking && `${booking.driver.firstName} ${booking.driver.lastName} · ${booking.car.name}, ${dollars(booking.totalEstimatedPrice)} avant remise.`,
        current ? 'Indiquez la nouvelle remise totale, ou 0 pour la retirer.' : 'Elle baisse ce que le client doit payer au départ.',
        (!booking || booking.car.external) && 'Sur un véhicule de particulier, elle est prise sur la part de B & W.',
      ].filter(Boolean).join(' '),
      submitLabel: 'Enregistrer',
      fields: [
        ...(bookingId
          ? []
          : [{
              name: 'bookingId', label: 'Dossier', type: 'select' as const,
              options: [{ value: '', label: 'Choisir…' }, ...payable.map((b) => ({ value: b.id, label: `${b.driver.firstName} ${b.driver.lastName} · ${b.car.name} · ${b.id}` }))],
            }]),
        { name: 'unit', label: 'Remise en', type: 'select', value: 'dollars', options: [{ value: 'dollars', label: '$' }, { value: 'percent', label: '% du prix' }] },
        { name: 'value', label: 'Valeur', type: 'number', value: current ? String(current.amount) : '', min: current ? 0 : 1 },
        { name: 'reason', label: 'Motif (le client ne le voit pas)', type: 'text', value: current?.reason ?? '' },
      ],
      onSubmit: async (v) => {
        onChange(await api.adminSetDiscount(bookingId ?? v.bookingId, { unit: v.unit, value: Number(v.value), reason: v.reason }));
        onBookingsChanged?.();
      },
    });
  };

  const openProperty = () =>
    setDialog({
      title: 'Encaissement immobilier',
      description: 'Pour la vente d’un bien de B & W, indiquez le prix. Pour le bien d’un autre, seulement la commission.',
      submitLabel: 'Ajouter',
      fields: [
        { name: 'kind', label: 'Type', type: 'select', value: 'loyer', options: (['loyer', 'vente'] as const).map((k) => ({ value: k, label: JOURNAL_LABELS[k] })) },
        { name: 'amount', label: 'Montant en $', type: 'number', min: 1 },
        { name: 'label', label: 'Bien et client', type: 'text' },
        dateField('Date'),
      ],
      onSubmit: async (v) => onChange(await api.adminAddEntry({ kind: v.kind, amount: Number(v.amount), label: v.label, date: v.date })),
    });

  const setClosed = (closed: boolean) =>
    setDialog({
      title: closed ? 'Clôturer la semaine' : 'Rouvrir la semaine',
      description: closed
        ? `${weekLabel(start)} : plus rien ne pourra être ajouté ni annulé à ces dates. Un client en retard pourra toujours payer, son paiement ira dans la semaine où il paie.`
        : `${weekLabel(start)} : les chiffres de cette semaine pourront de nouveau changer.`,
      submitLabel: closed ? 'Clôturer' : 'Rouvrir',
      fields: [],
      onSubmit: async () => onChange(await api.adminSetWeekClosed(start, closed)),
    });

  const unpaidRow = (p: UnpaidInstallment) => {
    const booking = bookings.find((b) => b.id === p.bookingId);
    const state = STATE_LABELS[p.state];
    return (
      <Row
        key={`${p.bookingId}-${p.number}`}
        title={`${p.client} · ${p.carName}`}
        details={[
          <>
            Prévu le {formatDay(p.dueDate)}
            {p.number > 1 && ' · solde'} · <span className={`font-semibold ${state.className}`}>{state.text}</span>
          </>,
          booking && (
            <button type="button" onClick={() => onOpenBooking(booking)} className="underline cursor-pointer py-1">
              Voir le dossier {p.bookingId}
            </button>
          ),
          p.discount > 0 && `Remise de ${dollars(p.discount)} déduite`,
          p.external && `Véhicule de particulier : ${dollars(p.bw)} pour B & W`,
        ]}
        amount={dollars(p.amount)}
        actions={
          <>
            <Button onClick={() => openDiscount(p.bookingId)}>Remise</Button>
            <Button tone="gold" onClick={() => openPay([p])}>Payé</Button>
          </>
        }
      />
    );
  };

  const journalRow = (r: JournalRow) => (
    <Row
      key={r.id}
      title={[JOURNAL_LABELS[r.type], r.client || r.label].join(' · ')}
      details={[
        [formatDay(r.date), r.sector === 'immobilier' && SECTOR_LABELS.immobilier, r.client && r.label, r.carName].filter(Boolean).join(' · '),
        `Saisi par ${r.by}${r.bookingId ? ` · ${r.bookingId}` : ''}`,
      ]}
      amount={dollars(r.amount)}
      actions={
        week.closed ? null : (
          <Button
            onClick={() =>
              r.type === 'caution_retenue'
                ? undo('Annuler la restitution de cette caution ? Elle repassera « en main ».', 'deposits', r.id)
                : undo(`Annuler « ${JOURNAL_LABELS[r.type]} » de ${dollars(Math.abs(r.amount))} ?`, r.type === 'paiement' ? 'payments' : 'entries', r.id)
            }
          >
            Annuler
          </Button>
        )
      }
    />
  );

  const tabs: { id: View; label: string }[] = [
    { id: 'week', label: 'Semaine' },
    { id: 'late', label: `Impayés (${late.length})` },
    { id: 'deposits', label: `Cautions (${data.expectedDeposits.length + held.length})` },
    { id: 'payouts', label: `À reverser (${data.outstanding.length})` },
    { id: 'stats', label: 'Analyse' },
  ];

  const deducted = [
    week.commissions > 0 && `${dollars(week.commissions)} de commissions`,
    week.owner > 0 && `${dollars(week.owner)} aux propriétaires`,
    week.taxes > 0 && `${dollars(week.taxes)} de taxes`,
  ].filter(Boolean);
  const weekUnpaid = data.unpaid.filter((p) => p.week === start);
  const weekJournal = data.journal.filter((r) => r.week === start);
  const bonuses = weekJournal.filter((r) => r.type === 'prime');
  const rentedCars = new Set(weekJournal.filter((r) => r.type === 'paiement').map((r) => r.carId)).size;
  const propertyRows = weekJournal.filter((r) => r.type === 'loyer' || r.type === 'vente').length;
  const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`;
  const lateByClient = [...new Set(late.map((p) => p.clientKey))].map((key) => late.filter((p) => p.clientKey === key));

  return (
    <div className="space-y-5 m-read">
      <div className="flex items-center gap-2 max-sm:-mx-4 max-sm:px-4 overflow-x-auto no-scrollbar">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={view === t.id}
            onClick={() => setView(t.id)}
            className={`shrink-0 h-11 sm:h-9 px-4 rounded-full text-xs font-semibold cursor-pointer ${view === t.id ? 'bg-ember-500 text-ink-950' : 'bg-sand-200 text-stone-700 hover:bg-sand-300'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {view === 'week' && (
        <>
          <div className="flex items-center justify-between gap-2">
            <Button aria-label="Semaine précédente" className="sm:h-11" onClick={() => setSelected(addDays(start, -7))}><ChevronLeft className="w-5 h-5" /></Button>
            <div className="text-center min-w-0">
              <h2 className="text-base sm:text-lg font-bold font-serif text-petrol-950">{weekLabel(start)}</h2>
              {start === data.currentWeek ? (
                <span className="text-xs text-stone-500">Semaine en cours</span>
              ) : (
                <button type="button" className="text-xs font-semibold text-terracotta-700 underline cursor-pointer py-1" onClick={() => setSelected(null)}>
                  Revenir à cette semaine
                </button>
              )}
              {week.closed && (
                <p className="text-xs font-semibold text-stone-700 flex items-center justify-center gap-1">
                  <Lock className="w-3.5 h-3.5" /> Clôturée par {week.closed.by}
                </p>
              )}
            </div>
            <Button aria-label="Semaine suivante" className="sm:h-11" onClick={() => setSelected(addDays(start, 7))}><ChevronRight className="w-5 h-5" /></Button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <Card label="CA encaissé" value={dollars(week.ca)} note={week.adjustments ? `Dont ${dollars(week.adjustments)} d’ajustements` : 'Paiements confirmés'} />
            <Card label="Reste à encaisser" value={dollars(week.remaining)} note={`${weekUnpaid.length} paiement${weekUnpaid.length > 1 ? 's' : ''} prévu${weekUnpaid.length > 1 ? 's' : ''}`} />
            <Card label="Dépenses" value={dollars(week.expenses)} />
            <Card
              label="Bénéfice"
              value={dollars(week.profit)}
              note={deducted.length ? `Après ${deducted.join(', ')}` : 'CA moins dépenses'}
            />
          </div>

          <Section title="Total de la semaine">
            <Rows>
              <Row title="Véhicules loués" details={[`${plural(rentedCars, 'véhicule')} avec un paiement reçu`, 'Remises, ajustements et cautions retenues compris']} amount={dollars(week.caVehicles)} />
              <Row title="Immobilier" details={[plural(propertyRows, 'encaissement')]} amount={dollars(week.caProperty)} />
              <li className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-4 bg-sand-100 font-bold text-petrol-950">
                <span className="text-sm">Total</span>
                <span className="text-lg font-serif whitespace-nowrap">{dollars(week.ca)}</span>
              </li>
            </Rows>
          </Section>

          <Section title="Employés">
            <Rows>
              <Row title="Commissions" details={['Sur les locations encaissées cette semaine']} amount={dollars(week.commissions)} />
              <Row
                title="Primes"
                details={bonuses.length ? bonuses.map((r) => `${r.label} : ${dollars(-r.amount)}`) : ['Aucune prime cette semaine']}
                amount={dollars(week.bonuses)}
                actions={!week.closed && start <= data.currentWeek && <Button onClick={openBonus}><Plus className="w-4 h-4" /> Prime</Button>}
              />
            </Rows>
          </Section>

          <div className="flex flex-wrap gap-2">
            <Button tone="gold" onClick={openProperty}><Plus className="w-4 h-4" /> Encaissement immobilier</Button>
            <Button onClick={() => openEntry(true)}><Plus className="w-4 h-4" /> Dépense</Button>
            <Button onClick={() => openDiscount()} disabled={payable.length === 0}><Plus className="w-4 h-4" /> Remise</Button>
            <Button onClick={() => openEntry(false)}><Plus className="w-4 h-4" /> Ajustement</Button>
            <Button onClick={() => downloadJournal(data, start)} disabled={weekJournal.length === 0}><Download className="w-4 h-4" /> Exporter la semaine</Button>
            <Button onClick={() => downloadJournal(data)} disabled={data.journal.length === 0}><Download className="w-4 h-4" /> Tout exporter</Button>
            {start < data.currentWeek && (
              <Button onClick={() => setClosed(!week.closed)}>
                {week.closed ? <LockOpen className="w-4 h-4" /> : <Lock className="w-4 h-4" />} {week.closed ? 'Rouvrir la semaine' : 'Clôturer la semaine'}
              </Button>
            )}
          </div>

          {start < data.currentWeek && (weekJournal.length > 0 || week.closed) && data.reports.enabled && (
            <p className="text-xs text-stone-600">
              {!data.reports.pending.includes(start)
                ? 'Le PDF de cette semaine est rangé dans le Google Sheet, onglet « Comptabilité ».'
                : data.reports.error
                  ? `Le PDF de cette semaine n’est pas encore dans le Google Sheet : ${data.reports.error}.`
                  : 'Le PDF de cette semaine sera mis à jour dans le Google Sheet d’ici une heure.'}
            </p>
          )}

          <Section title="Paiements attendus" empty={weekUnpaid.length === 0 ? 'Rien à encaisser sur cette semaine.' : undefined}>
            <Rows>{weekUnpaid.map(unpaidRow)}</Rows>
          </Section>
          {data.discounts.length > 0 && (
            <Section title="Remises accordées">
              <Rows>
                {data.discounts.map((d) => (
                  <Row
                    key={d.bookingId}
                    title={`${d.client} · ${d.carName}`}
                    details={[d.reason, `Saisie par ${d.by} · ${d.bookingId}`, d.used > 0 && `${dollars(d.used)} déjà déduits d’un paiement reçu`]}
                    amount={dollars(d.amount)}
                    actions={<Button onClick={() => openDiscount(d.bookingId)}>Modifier</Button>}
                  />
                ))}
              </Rows>
            </Section>
          )}
          <Section title="Écritures de la semaine" empty={weekJournal.length === 0 ? 'Aucun paiement ni dépense enregistré.' : undefined}>
            <Rows>{weekJournal.map(journalRow)}</Rows>
          </Section>
          <p className="text-xs text-stone-500">
            Un paiement compte dans la semaine où il est reçu. Une location se paie en entier au départ : si le véhicule est rendu plus tôt, rien n’est déduit.
            La caution n’est comptée que si une partie est retenue.
          </p>
        </>
      )}

      {view === 'late' && (
        <>
          <Card label="Total dû par les clients en retard" value={dollars(sumOf(late))} note={`${lateByClient.length} client${lateByClient.length > 1 ? 's' : ''}`} />
          {lateByClient.length === 0 && <Section title="Impayés" empty="Aucun client en retard." />}
          {lateByClient.map((items) => (
            <Section
              key={items[0].clientKey}
              title={`${items[0].client} doit ${dollars(sumOf(items))}${items[0].phone ? ` · ${items[0].phone}` : ''}`}
              action={items.length > 1 && <Button tone="gold" onClick={() => openPay(items)}>Tout est payé</Button>}
            >
              <Rows>{items.map(unpaidRow)}</Rows>
            </Section>
          ))}
        </>
      )}

      {view === 'deposits' && (
        <>
          <Card label="Cautions en main" value={dollars(sumOf(held))} note={`${held.length} caution${held.length > 1 ? 's' : ''} à rendre`} />
          <Section title="À recevoir" empty={data.expectedDeposits.length === 0 ? 'Aucune caution attendue.' : undefined}>
            <Rows>
              {data.expectedDeposits.map((d) => (
                <Row
                  key={d.bookingId}
                  title={`${d.client} · ${d.carName}`}
                  details={[[d.phone, d.bookingId].filter(Boolean).join(' · ')]}
                  amount={dollars(d.amount)}
                  actions={
                    <Button
                      tone="gold"
                      onClick={() =>
                        setDialog({
                          title: 'Caution reçue',
                          description: `${d.client} a remis ${dollars(d.amount)} de caution.`,
                          submitLabel: 'Enregistrer',
                          fields: [dateField('Date de réception')],
                          onSubmit: async (v) => onChange(await api.adminReceiveDeposit(d.bookingId, v.date)),
                        })
                      }
                    >
                      Reçue
                    </Button>
                  }
                />
              ))}
            </Rows>
          </Section>
          <Section title="En main" empty={held.length === 0 ? 'Aucune caution en main.' : undefined}>
            <Rows>
              {held.map((d) => (
                <Row
                  key={d.id}
                  title={`${d.client} · ${d.carName}`}
                  details={[`Reçue le ${formatDay(d.receivedOn)} par ${d.receivedBy} · ${d.bookingId}`]}
                  amount={dollars(d.amount)}
                  actions={
                    <>
                      <Button onClick={() => undo('Annuler la réception de cette caution ?', 'deposits', d.id)}>Annuler</Button>
                      <Button
                        tone="gold"
                        onClick={() =>
                          setDialog({
                            title: 'Rendre la caution',
                            description: `Caution de ${dollars(d.amount)}. La somme retenue s’ajoute au CA : ne pas la saisir aussi en « Dégâts facturés ».`,
                            submitLabel: 'Enregistrer',
                            fields: [
                              { name: 'retained', label: 'Montant retenu en $', type: 'number', value: '0', min: 0, max: d.amount },
                              { name: 'reason', label: 'Motif de la retenue', type: 'text', optional: true },
                              dateField('Date de restitution'),
                            ],
                            onSubmit: async (v) =>
                              onChange(await api.adminReturnDeposit(d.id, { retained: Number(v.retained), reason: v.reason, date: v.date })),
                          })
                        }
                      >
                        Rendre
                      </Button>
                    </>
                  }
                />
              ))}
            </Rows>
          </Section>
          {returned.length > 0 && (
            <Section title="Rendues">
              <Rows>
                {[...returned].reverse().map((d) => (
                  <Row
                    key={d.id}
                    title={`${d.client} · ${d.carName}`}
                    details={[
                      `Rendue le ${formatDay(d.returnedOn!)} par ${d.returnedBy} · ${d.bookingId}`,
                      d.retained > 0 && `${dollars(d.retained)} retenus : ${d.reason}`,
                    ]}
                    amount={dollars(d.amount - d.retained)}
                    actions={<Button onClick={() => undo('Annuler cette restitution ? La caution repassera « en main ».', 'deposits', d.id)}>Annuler</Button>}
                  />
                ))}
              </Rows>
            </Section>
          )}
        </>
      )}

      {view === 'payouts' && (
        <>
          <Card label="Total à reverser" value={dollars(sumOf(data.outstanding))} note="Commissions, propriétaires et taxes, sur les locations déjà payées" />
          <Section title="À verser" empty={data.outstanding.length === 0 ? 'Rien à reverser pour l’instant.' : undefined}>
            <Rows>
              {data.outstanding.map((g) => (
                <Row
                  key={g.key}
                  title={g.name}
                  details={[[PAYOUT_LABELS[g.kind], g.phone, `${g.paymentIds.length} paiement${g.paymentIds.length > 1 ? 's' : ''} reçu${g.paymentIds.length > 1 ? 's' : ''}`].filter(Boolean).join(' · ')]}
                  amount={dollars(g.amount)}
                  actions={
                    <Button
                      tone="gold"
                      onClick={() =>
                        setDialog({
                          title: 'Confirmer le versement',
                          description: `${g.name} : ${dollars(g.amount)}.`,
                          submitLabel: 'Marquer comme versé',
                          fields: [dateField('Date du versement')],
                          onSubmit: async (v) => onChange(await api.adminAddPayout(g.key, g.paymentIds, v.date)),
                        })
                      }
                    >
                      Versé
                    </Button>
                  }
                />
              ))}
            </Rows>
          </Section>
          {data.payouts.length > 0 && (
            <Section title="Versements effectués">
              <Rows>
                {[...data.payouts].reverse().map((p) => (
                  <Row
                    key={p.id}
                    title={p.name}
                    details={[[`Versé le ${formatDay(p.date)} par ${p.by}`, PAYOUT_LABELS[p.kind]].filter(Boolean).join(' · ')]}
                    amount={dollars(p.amount)}
                    actions={<Button onClick={() => undo('Annuler ce versement ?', 'payouts', p.id)}>Annuler</Button>}
                  />
                ))}
              </Rows>
            </Section>
          )}
        </>
      )}

      {view === 'stats' && (
        <StatsView
          data={data}
          onSelectWeek={(s) => {
            setSelected(s);
            setView('week');
          }}
        />
      )}

      {dialog && <ActionDialog config={dialog} onClose={() => setDialog(null)} />}
    </div>
  );
};
