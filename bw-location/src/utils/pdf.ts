import type { jsPDF } from 'jspdf';
import { CONTACTS } from '../data/contacts';

// Mise en page commune au reçu et au contrat : A4, en mm
export const PAGE_W = 210;
export const PAGE_H = 297;
export const MARGIN = 16;
export const RIGHT = PAGE_W - MARGIN;
export const WIDTH = PAGE_W - 2 * MARGIN;
export const COL = WIDTH / 2 + 4; // début de la deuxième colonne, depuis la marge
export const COL_W = WIDTH / 2 - 4;

export const INK = '#09090b';
export const GREY = '#5c5c66';
export const GOLD = '#8c6d35';
export const PAPER = '#f3f2ee';
const LINE = '#d6d3cb';

// Les polices du PDF ne connaissent que l'alphabet occidental : ć devient c, un emoji disparaît
const WESTERN = /[\x20-\x7e\xa0-\xff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/;
export const clean = (text: string) =>
  Array.from(text.normalize('NFC').replace(/\s+/g, ' '))
    .map((c) => (WESTERN.test(c) ? c : Array.from(c.normalize('NFD')).filter((d) => WESTERN.test(d)).join('')))
    .join('')
    .trim();

async function loadLogo() {
  const img = new Image();
  img.src = `${import.meta.env.BASE_URL}bw-logo-nav.png`;
  await img.decode();
  return img;
}

export function pdfTools(doc: jsPDF) {
  const style = (size: number, color = INK, bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.setTextColor(color);
  };
  // Écrit un texte sur `max` lignes au plus et renvoie la hauteur prise
  const write = (text: string, x: number, y: number, width: number, max = 2) => {
    const all: string[] = doc.splitTextToSize(clean(text), width);
    const lines = all.slice(0, max);
    if (all.length > max) lines[max - 1] = `${lines[max - 1].slice(0, -1).trimEnd()}…`;
    doc.text(lines, x, y);
    return lines.length * doc.getFontSize() * 0.3528 * 1.15;
  };
  const right = (text: string, y: number) => doc.text(clean(text), RIGHT, y, { align: 'right' });
  const rule = (y: number) => {
    doc.setDrawColor(LINE);
    doc.setLineWidth(0.2);
    doc.line(MARGIN, y, RIGHT, y);
  };
  const heading = (text: string, x: number, y: number) => {
    style(9, GOLD, true);
    doc.text(text, x, y);
  };
  // En-tête noir : le logo est clair
  const header = async (title: string, lines: string[]) => {
    doc.setFillColor(INK);
    doc.rect(0, 0, PAGE_W, 36, 'F');
    // Le document reste utile sans son logo
    const logo = await loadLogo().catch(() => null);
    if (logo) doc.addImage(logo, 'PNG', MARGIN, 8, (20 * logo.naturalWidth) / logo.naturalHeight, 20);
    style(17, '#ffffff', true);
    right(title, 16);
    style(10, '#e9d6ae');
    lines.forEach((line, i) => right(line, 23 + i * 5.5));
  };
  const footer = () => {
    rule(PAGE_H - 20);
    style(9, GREY);
    doc.text(clean(`B & W  •  ${CONTACTS.map((c) => `${c.name} : ${c.phone}`).join('  •  ')}`), PAGE_W / 2, PAGE_H - 13, { align: 'center' });
  };
  return { style, write, right, rule, heading, header, footer };
}
