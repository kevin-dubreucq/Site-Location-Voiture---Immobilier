import { jsPDF } from 'jspdf';
import { CONTRACT_COMPANY, CONTRACT_NOTICE, CONTRACT_STATES, contractArticles, type ContractTerms } from '../data/contract';
import { selectedOptionLabels } from '../data/rentalOptions';
import type { Booking } from '../types';
import { amountDue, dollars } from './accounting';
import { COL, COL_W, GREY, INK, MARGIN, PAGE_H, PAPER, RIGHT, WIDTH, clean, pdfTools } from './pdf';
import { bookingDurationLabel } from './pricing';
import { formatDateTime, receiptDeposit } from './receipt';

// Contrat entre B & W et le client, un seul pour tous les véhicules d'une demande. Fait dans le navigateur, comme le reçu.
// Il ne porte que les coordonnées du personnage, jamais le compte Discord : il peut être montré en cas d'affaire en justice.
export async function buildContractPdf(terms: ContractTerms, bookings: Booking[]): Promise<jsPDF> {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  const { style, write, right, rule, heading, header, footer } = pdfTools(doc);
  const { driver } = bookings[0];
  const name = `${driver.civility} ${driver.firstName} ${driver.lastName}`;
  const accepted = new Date(terms.acceptedAt);
  const acceptedOn = accepted.toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' });
  const acceptedAt = accepted.toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' });
  const active = bookings.filter((b) => b.status !== 'annulée');
  doc.setProperties({ title: `Contrat ${terms.id}`, author: 'B & W' });
  doc.setLanguage('fr');

  await header('Contrat de location', [`Contrat ${terms.id}`, `Accepté le ${acceptedOn}`]);
  let y = 46;
  const room = (height: number) => {
    if (y + height <= PAGE_H - 24) return;
    footer();
    doc.addPage();
    y = 20;
  };

  heading('Le loueur', MARGIN, y);
  heading('Le client', MARGIN + COL, y);
  y += 6;
  style(10);
  const companyH = write(CONTRACT_COMPANY, MARGIN, y, COL_W, 6);
  const clientH = [name, `Tél. : ${driver.phone}`, `Permis ou ID citoyen : ${driver.licenseNumber}`].reduce(
    (h, text) => h + write(text, MARGIN + COL, y + h, COL_W) + 0.8,
    0,
  );
  y += Math.max(companyH, clientH) + 3;

  rule(y);
  y += 8;
  heading(bookings.length > 1 ? `Les ${bookings.length} véhicules` : 'Le véhicule', MARGIN, y);
  y += 6;
  for (const b of bookings) {
    room(24);
    style(11, INK, true);
    right(dollars(amountDue(b)), y);
    y += write(b.car.name, MARGIN, y, WIDTH - 40, 1) + 0.8;
    style(9.5, GREY);
    const options = selectedOptionLabels(b.options).join(', ');
    for (const text of [
      `Du ${formatDateTime(b.pickupDate, b.pickupTime)} au ${formatDateTime(b.returnDate, b.returnTime)}, ${bookingDurationLabel(b)}`,
      `Dossier ${b.id}, ${CONTRACT_STATES[b.status]}. Caution : ${dollars(receiptDeposit(b))}`,
      options && `Options : ${options}`,
    ]) {
      if (text) y += write(text, MARGIN, y, WIDTH - 30) + 0.6;
    }
    y += 3;
  }

  if (active.length > 0) {
    room(24);
    const total = (amount: (b: Booking) => number) => dollars(active.reduce((sum, b) => sum + amount(b), 0));
    doc.setFillColor(PAPER);
    doc.rect(MARGIN, y - 3, WIDTH, 16, 'F');
    style(11, INK, true);
    doc.text('Total de la location', MARGIN + 4, y + 3);
    doc.text(clean(total(amountDue)), RIGHT - 4, y + 3, { align: 'right' });
    style(10, GREY);
    doc.text('Cautions, en plus du total', MARGIN + 4, y + 9);
    doc.text(clean(total(receiptDeposit)), RIGHT - 4, y + 9, { align: 'right' });
    y += 21;
  }

  for (const { title, text } of contractArticles(terms)) {
    style(10);
    const lines: string[] = doc.splitTextToSize(clean(text), WIDTH);
    room(lines.length * 4.1 + 9);
    heading(title, MARGIN, y);
    y += 5;
    style(10);
    y += write(text, MARGIN, y, WIDTH, lines.length) + 3.5;
  }

  room(34);
  rule(y);
  y += 8;
  heading('Pour B & W', MARGIN, y);
  heading('Le client', MARGIN + COL, y);
  y += 6;
  style(10);
  const company =
    active.length === 0
      ? 'Contrat annulé.'
      : active.every((b) => b.status === 'en_attente')
        ? 'En attente de la confirmation de B & W.'
        : active.some((b) => b.status === 'en_attente')
          ? 'Accord donné pour les véhicules confirmés, les autres sont en attente.'
          : 'Accord donné avec la confirmation de la réservation.';
  const signedH = Math.max(
    write(company, MARGIN, y, COL_W, 3),
    write(`Lu et accepté en ligne par ${name}, le ${acceptedOn} à ${acceptedAt}.`, MARGIN + COL, y, COL_W, 4),
  );
  y += signedH + 4;
  style(9, GREY);
  doc.text(clean(CONTRACT_NOTICE), MARGIN, y);
  footer();
  return doc;
}

export async function downloadContract(terms: ContractTerms, bookings: Booking[]) {
  const doc = await buildContractPdf(terms, bookings);
  await doc.save(`contrat-${terms.id}.pdf`, { returnPromise: true });
}
