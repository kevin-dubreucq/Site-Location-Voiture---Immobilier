import type { Accounting, Booking, JournalRow } from '../types';

export const dollars = (n: number) => `${n.toLocaleString('fr-FR')} $`;

/** Prix d'un dossier, remise déduite. */
export const amountDue = (b: Pick<Booking, 'totalEstimatedPrice' | 'discount'>) => b.totalEstimatedPrice - (b.discount ?? 0);

const parseDay = (day: string) => new Date(`${day}T00:00:00Z`);
export const addDays = (day: string, n: number) => {
  const d = parseDay(day);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
export const formatDay = (day: string, options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' }) =>
  parseDay(day).toLocaleDateString('fr-FR', { timeZone: 'UTC', ...options });
export const weekLabel = (start: string) =>
  `Du ${formatDay(start)} au ${formatDay(addDays(start, 6), { day: 'numeric', month: 'long', year: 'numeric' })}`;
export const monthLabel = (month: string) => formatDay(`${month}-01`, { month: 'long', year: 'numeric' });

export const JOURNAL_LABELS: Record<JournalRow['type'], string> = {
  paiement: 'Paiement',
  remise: 'Remise',
  remboursement: 'Remboursement',
  amende: 'Amende',
  degats: 'Dégâts facturés',
  ajustement_plus: 'Ajustement en plus',
  ajustement_moins: 'Ajustement en moins',
  loyer: 'Loyer',
  vente: 'Vente ou commission',
  caution_retenue: 'Caution retenue',
  prime: 'Prime',
  salaire: 'Salaire',
  reparation: 'Réparation',
  achat: 'Achat',
  autre: 'Autre dépense',
};

export const SECTOR_LABELS: Record<JournalRow['sector'], string> = { vehicules: 'Véhicules', immobilier: 'Immobilier' };

// Un texte saisi par un client ne doit jamais être lu comme une formule par Excel ou Google Sheets
const cell = (value: string | number) => {
  if (typeof value === 'number') return String(value);
  const safe = /^[\s]*[=+\-@]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
};

/** Télécharge les écritures en CSV (point-virgule + BOM : s'ouvre directement dans Excel en français). */
export function downloadJournal(accounting: Accounting, week?: string) {
  const header = ['Date', 'Semaine du', 'Activité', 'Type', 'Montant', 'Part B & W', 'Commission', 'Part propriétaire', 'Taxes', 'Client', 'Véhicule', 'Dossier', 'Détail', 'Employé'];
  const rows = accounting.journal
    .filter((r) => !week || r.week === week)
    .map((r) => [r.date, r.week, SECTOR_LABELS[r.sector], JOURNAL_LABELS[r.type], r.amount, r.bw, r.commission ?? 0, r.owner, r.taxes, r.client, r.carName, r.bookingId, r.label, r.by]);
  const csv = '\ufeff' + [header, ...rows].map((r) => r.map(cell).join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = week ? `comptabilite-semaine-${week}.csv` : `comptabilite-complete-${accounting.today}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
