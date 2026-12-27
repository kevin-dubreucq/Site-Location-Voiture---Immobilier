import { jsPDF } from 'jspdf';
import { locationLabel } from '../data/agencies';
import type { Booking } from '../types';
import { amountDue, dollars } from './accounting';
import { COL, COL_W, GREY, INK, MARGIN, PAGE_H, PAPER, RIGHT, WIDTH, clean, pdfTools } from './pdf';
import { NO_REFUND, RECEIPT_STATES, extensionNote, formatDateTime, isUpcoming, priceLines, settlementLines, showNoRefund } from './receipt';

// Reçu en PDF, une page A4, deux s'il est très chargé. Chargé seulement au clic : jsPDF est lourd.

/** qrCode : image PNG du QR code du dossier, absente si le reçu n'est plus à présenter. */
export async function buildReceiptPdf(booking: Booking, qrCode?: string): Promise<jsPDF> {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  const state = RECEIPT_STATES[booking.status];
  const { car, driver } = booking;
  doc.setProperties({ title: `Reçu ${booking.id}`, author: 'B & W' });
  doc.setLanguage('fr');

  const { style, write, right, rule, heading, header, footer } = pdfTools(doc);
  await header('Reçu de réservation', [
    `Dossier ${booking.id}`,
    `Demande du ${new Date(booking.createdAt).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' })}`,
  ]);

  let y = 46;
  style(12, INK, true);
  doc.text(state.badge, MARGIN, y);
  style(10, GREY);
  y += 6;
  y += write(state.text, MARGIN, y, WIDTH) + 5;

  // Client et véhicule
  rule(y);
  y += 8;
  heading('Client', MARGIN, y);
  heading('Véhicule', MARGIN + COL, y);
  y += 6;
  style(12, INK, true);
  const nameH = write(`${driver.civility} ${driver.firstName} ${driver.lastName}`, MARGIN, y, COL_W);
  const carH = write(car.name, MARGIN + COL, y, COL_W);
  y += Math.max(nameH, carH) + 0.5;
  style(10, GREY);
  const contact = booking.discord ? `Discord : ${booking.discord.username}` : driver.email;
  const tuning = car.tuning
    ? `Moteur ${car.tuning.engineLevel}, transmission ${car.tuning.transmissionLevel}, freins ${car.tuning.brakesLevel}, suspension ${car.tuning.suspensionLevel}${car.tuning.turbo ? ', turbo' : ''}`
    : '';
  const column = (texts: string[], x: number) =>
    texts.filter(Boolean).reduce((h, text) => h + write(text, x, y + h, COL_W) + 0.8, 0);
  y += Math.max(
    column([`Tél. : ${driver.phone}`, contact], MARGIN),
    column([[car.brand, car.category].filter(Boolean).join(', '), tuning], MARGIN + COL),
  ) + 3;

  // Dates
  rule(y);
  y += 8;
  heading('Prise en charge', MARGIN, y);
  heading('Restitution', MARGIN + COL, y);
  y += 6;
  style(12, INK, true);
  doc.text(formatDateTime(booking.pickupDate, booking.pickupTime), MARGIN, y);
  doc.text(formatDateTime(booking.returnDate, booking.returnTime), MARGIN + COL, y);
  y += 5.5;
  style(10, GREY);
  write(locationLabel(booking.pickupAgency), MARGIN, y, COL_W);
  write(locationLabel(booking.returnAgency), MARGIN + COL, y, COL_W);
  const extension = extensionNote(booking);
  if (extension) {
    y += 5;
    write(extension, MARGIN + COL, y, COL_W);
  }
  y += 7;

  // Prix
  rule(y);
  y += 8;
  heading('Détail de la commande', MARGIN, y);
  y += 7;
  for (const line of priceLines(booking)) {
    style(10.5);
    doc.text(clean(line.label), MARGIN, y);
    if (line.amount !== null) right(dollars(line.amount), y);
    y += 6.5;
  }
  if (booking.discount) {
    style(10.5);
    doc.text('Remise', MARGIN, y);
    right(`-${dollars(booking.discount)}`, y);
    y += 6.5;
  }
  const cancelled = booking.status === 'annulée';
  doc.setFillColor(PAPER);
  doc.rect(MARGIN, y - 2, WIDTH, 13, 'F');
  style(12, INK, true);
  doc.text(cancelled ? 'Total de la commande annulée' : 'Total de la location', MARGIN + 4, y + 6);
  style(14, INK, true);
  doc.text(clean(dollars(amountDue(booking))), RIGHT - 4, y + 6, { align: 'right' });
  y += 18;
  for (const line of settlementLines(booking)) {
    style(10.5);
    doc.text(clean(line.label), MARGIN, y);
    right(dollars(line.amount), y);
    y += 6.5;
  }
  if (showNoRefund(booking)) {
    style(10, GREY);
    y += write(NO_REFUND, MARGIN, y, WIDTH, 2) + 2;
  }

  // Reçu très chargé : la suite passe sur une deuxième page
  const room = (height: number) => {
    if (y + height <= PAGE_H - 22) return;
    doc.addPage();
    y = 16;
  };
  if (driver.specialRequests?.trim()) {
    room(24);
    rule(y);
    y += 8;
    heading('Votre demande particulière', MARGIN, y);
    y += 5.5;
    style(10, GREY);
    y += write(driver.specialRequests, MARGIN, y, WIDTH, 2) + 2;
  }

  // Le jour du retrait
  if (isUpcoming(booking)) {
    room(36);
    rule(y);
    y += 8;
    heading('Le jour du retrait', MARGIN, y);
    y += 6;
    style(10);
    ['Votre permis de conduire', 'Votre pièce d’identité', 'De quoi régler la location et la caution', 'Ce reçu, sur téléphone ou imprimé'].forEach((text, i) =>
      doc.text(`•  ${text}`, MARGIN, y + i * 5.5),
    );
    if (qrCode) doc.addImage(qrCode, 'PNG', RIGHT - 30, y - 9, 30, 30);
  }

  footer();
  return doc;
}

export async function downloadReceipt(booking: Booking, qrCode?: string) {
  const doc = await buildReceiptPdf(booking, qrCode);
  await doc.save(`recu-${booking.id}.pdf`, { returnPromise: true });
}
