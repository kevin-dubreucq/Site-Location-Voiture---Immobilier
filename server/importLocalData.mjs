// Copie les données locales (server/data/db.json) vers la base en ligne.
// Usage : DATABASE_URL="postgresql://..." npm run db:import
// Ne copie PAS le compte admin : en ligne, il vient de ADMIN_EMAIL / ADMIN_PASSWORD.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createStore } from './storage.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(__dirname, 'data', 'db.json');

if (!process.env.DATABASE_URL) {
  console.error('❌ DATABASE_URL manquant. Exemple : DATABASE_URL="postgresql://..." npm run db:import');
  process.exit(1);
}
if (!fs.existsSync(file)) {
  console.error(`❌ Fichier introuvable : ${file}`);
  process.exit(1);
}

const db = JSON.parse(fs.readFileSync(file, 'utf8'));
const store = await createStore({ dataDir: path.join(__dirname, 'data') });
const existing = await store.get('db');
if (existing && !process.argv.includes('--force')) {
  console.error(
    `⚠️  La base en ligne contient déjà ${existing.cars?.length ?? 0} véhicules et ${existing.bookings?.length ?? 0} réservations.\n` +
      '   Relancez avec --force pour les remplacer (npm run db:import -- --force).'
  );
  await store.close();
  process.exit(1);
}
await store.set('db', db);
await store.close();
console.log(`✅ Import terminé : ${db.cars?.length ?? 0} véhicules, ${db.bookings?.length ?? 0} réservations.`);
console.log('   Redémarrez le service en ligne (Render → Manual Deploy → Restart) pour qu’il relise la base.');
