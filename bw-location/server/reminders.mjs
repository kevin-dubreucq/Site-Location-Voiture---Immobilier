// Rappel Discord des demandes sans réponse. Volontairement discret : au plus deux messages par demande,
// un jour avant que ses dates se libèrent, et quand le départ approche.
import { bookingFields } from './discord.mjs';
import { PENDING_HOLD_MS, parisNow, wallMs } from './availability.mjs';

const HOUR_MS = 60 * 60 * 1000;
const CHECK_MS = 15 * 60 * 1000;
const BEFORE_RELEASE_MS = 24 * HOUR_MS;
const BEFORE_PICKUP_MS = 6 * HOUR_MS;
const FIRST_WAIT_MS = HOUR_MS; // l'alerte « Nouvelle réservation » vient de partir : on laisse une heure pour répondre

const TITLES = {
  pickup: (b) => `Départ proche, demande ${b.id} sans réponse`,
  release: (b) => `Demande ${b.id} sans réponse : ses dates se libèrent dans moins de 24 h`,
};
const reminderAlert = (b, reason) => ({ title: TITLES[reason](b), color: 0xe67e22, fields: bookingFields(b) });

// Rappel à envoyer pour ce dossier (« pickup » ou « release »), ou null
export function reminderFor(booking, now = new Date()) {
  const age = now - new Date(booking.createdAt);
  if (booking.status !== 'en_attente' || age < FIRST_WAIT_MS || age >= PENDING_HOLD_MS) return null;
  const sent = booking.reminders || [];
  const untilPickup = wallMs(`${booking.pickupDate}T${booking.pickupTime}`) - wallMs(parisNow(now));
  if (untilPickup <= BEFORE_PICKUP_MS && !sent.includes('pickup')) return 'pickup';
  if (age >= PENDING_HOLD_MS - BEFORE_RELEASE_MS && sent.length === 0) return 'release';
  return null;
}

export function startReminders({ discord, getDb, saveDb }) {
  async function check() {
    if (!discord.status().enabled) return;
    for (const { id } of getDb().bookings.filter((b) => reminderFor(b))) {
      const booking = getDb().bookings.find((b) => b.id === id);
      const reason = booking && reminderFor(booking);
      if (!reason) continue;
      await discord.notify(reminderAlert(booking, reason));
      if (discord.status().lastError) return; // Discord en panne : nouvel essai au prochain passage
      const db = getDb(); // relu : le dossier a pu changer pendant l'envoi
      const current = db.bookings.find((b) => b.id === id);
      if (!current) continue;
      current.reminders = [...(current.reminders || []), reason];
      await saveDb(db);
    }
  }
  const run = () => check().catch((err) => console.error('Rappel des demandes impossible :', err.message));
  run();
  setInterval(run, CHECK_MS);
}
