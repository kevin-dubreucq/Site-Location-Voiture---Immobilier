// Comptabilité d'une semaine terminée : données, empreinte et PDF (A4, en mm).
// Le PDF est rangé dans Google Drive par le script Google (voir externalSheet.mjs). Il contient des noms de clients : privé.
import crypto from 'crypto';
import fs from 'fs';
import { buildAccounting } from './accounting.mjs';

const LOGO = new URL('../public/bw-logo-nav.png', import.meta.url);

const PAGE_W = 210;
const BOTTOM = 280;
const MARGIN = 16;
const RIGHT = PAGE_W - MARGIN;
const INK = '#09090b';
const GREY = '#5c5c66';
const GOLD = '#8c6d35';
const LINE = '#d6d3cb';

// Mêmes noms que JOURNAL_LABELS (src/utils/accounting.ts)
const LABELS = {
  paiement: 'Paiement', remise: 'Remise', remboursement: 'Remboursement', amende: 'Amende', degats: 'Dégâts facturés',
  ajustement_plus: 'Ajustement en plus', ajustement_moins: 'Ajustement en moins', loyer: 'Loyer', vente: 'Vente ou commission',
  caution_retenue: 'Caution retenue', prime: 'Prime', salaire: 'Salaire', reparation: 'Réparation', achat: 'Achat', autre: 'Autre dépense',
};

const dollars = (n) => `${n.toLocaleString('fr-FR')} $`;
const day = (iso) => iso.split('-').reverse().join('/');
const sundayOf = (start) => new Date(Date.parse(`${start}T00:00:00Z`) + 6 * 86_400_000).toISOString().slice(0, 10);
export const weekName = (start) => `Du ${day(start)} au ${day(sundayOf(start))}`;

// Les polices du PDF ne connaissent que l'alphabet occidental : ć devient c, un emoji disparaît (comme src/utils/receiptPdf.ts)
const WESTERN = /[\x20-\x7e\xa0-\xff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/;
const clean = (text) =>
  Array.from(String(text).normalize('NFC').replace(/\s+/g, ' '))
    .map((c) => (WESTERN.test(c) ? c : Array.from(c.normalize('NFD')).filter((d) => WESTERN.test(d)).join('')))
    .join('')
    .trim();

// Semaines terminées dont le PDF n'a jamais été envoyé, ou qui ont changé depuis. Les plus anciennes d'abord.
export function pendingWeekReports(db, now = new Date()) {
  const { weeks, journal, currentWeek } = buildAccounting(db, now);
  return weeks
    .filter((w) => w.start < currentWeek)
    .map(({ employees, ...week }) => ({ week: { ...week, remaining: undefined }, employees, rows: journal.filter((r) => r.week === week.start).reverse() }))
    .filter((r) => r.rows.length > 0 || r.week.closed)
    .map((r) => ({ ...r, hash: crypto.createHash('sha256').update(JSON.stringify(r)).digest('hex') }))
    .filter((r) => db.accounting.weekReports[r.week.start] !== r.hash);
}

export async function buildWeekPdf({ week, employees, rows }) {
  const { jsPDF } = await import('jspdf'); // lourd : chargé seulement quand il sert
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  doc.setProperties({ title: `Comptabilité, ${weekName(week.start)}`, author: 'B & W' });
  doc.setLanguage('fr');

  let y = 0;
  const style = (size, color = INK, bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.setTextColor(color);
  };
  const right = (text, at) => doc.text(clean(text), RIGHT, at, { align: 'right' });
  const room = (height) => {
    if (y + height <= BOTTOM) return;
    doc.addPage();
    y = 20;
  };
  const heading = (text) => {
    room(22);
    y += 6;
    style(11, GOLD, true);
    doc.text(text, MARGIN, y);
    y += 3;
  };
  // Une ligne : texte à gauche, détail en gris dessous, montant à droite
  const line = (text, amount, { detail = '', bold = false } = {}) => {
    style(10, INK, bold);
    const title = doc.splitTextToSize(clean(text), 135);
    style(8.5, GREY);
    const small = detail ? doc.splitTextToSize(clean(detail), 135) : [];
    const height = 3 + title.length * 4.5 + small.length * 3.8;
    room(height);
    doc.setDrawColor(LINE);
    doc.setLineWidth(0.2);
    doc.line(MARGIN, y, RIGHT, y);
    style(10, INK, bold);
    doc.text(title, MARGIN, y + 5);
    right(amount, y + 5);
    if (small.length) {
      style(8.5, GREY);
      doc.text(small, MARGIN, y + 5 + title.length * 4.5 - 0.3);
    }
    y += height;
  };

  // En-tête noir : le logo est clair
  doc.setFillColor(INK);
  doc.rect(0, 0, PAGE_W, 36, 'F');
  const logo = new Uint8Array(fs.readFileSync(LOGO));
  const size = doc.getImageProperties(logo);
  doc.addImage(logo, 'PNG', MARGIN, 8, (20 * size.width) / size.height, 20);
  style(17, '#ffffff', true);
  right('Comptabilité de la semaine', 16);
  style(10, '#e9d6ae');
  right(weekName(week.start), 23);
  right(week.closed ? `Clôturée par ${week.closed.by}` : 'Semaine non clôturée', 28.5);
  y = 40;

  heading('Chiffre d’affaires');
  line('Véhicules loués', dollars(week.caVehicles));
  line('Immobilier', dollars(week.caProperty));
  line('Total encaissé', dollars(week.ca), { bold: true });

  heading('À déduire');
  line('Commissions', dollars(week.commissions));
  line('Primes', dollars(week.bonuses));
  line('Part des propriétaires', dollars(week.owner));
  line('Taxes', dollars(week.taxes));
  line('Autres dépenses', dollars(week.expenses - week.bonuses));
  line('Bénéfice', dollars(week.profit), { bold: true });

  if (employees.length) {
    heading('Encaissé par employé');
    for (const e of employees) line(e.name, dollars(e.amount), { detail: `${e.payments} paiement${e.payments > 1 ? 's' : ''}, commission de ${dollars(e.commission)}` });
  }

  heading('Écritures');
  if (rows.length === 0) line('Aucune écriture cette semaine', dollars(0));
  for (const r of rows) {
    line([LABELS[r.type], r.client || r.label].join(' · '), dollars(r.amount), {
      detail: [day(r.date), r.client && r.label, r.carName, r.bookingId, `saisi par ${r.by}`].filter(Boolean).join(' · '),
    });
  }

  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    style(8, GREY);
    right(`Page ${p} sur ${pages}`, 290);
  }
  return Buffer.from(doc.output('arraybuffer'));
}
