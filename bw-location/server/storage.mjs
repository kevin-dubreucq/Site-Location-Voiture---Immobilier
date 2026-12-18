// Stockage des données B & W.
// - Sans DATABASE_URL : fichiers JSON dans server/data/ (mode local, comme avant).
// - Avec DATABASE_URL : base PostgreSQL (Neon, Supabase…), table clé/valeur `bw_store`.
// Le serveur garde une copie en mémoire et écrit chaque modification dans la base.
import fs from 'fs';
import path from 'path';

function createFileStore(dataDir) {
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  const fileFor = (key) => path.join(dataDir, `${key}.json`);
  return {
    kind: `fichiers JSON (${dataDir})`,
    async get(key) {
      const file = fileFor(key);
      if (!fs.existsSync(file)) return null;
      return JSON.parse(fs.readFileSync(file, 'utf8'));
    },
    async set(key, value) {
      const file = fileFor(key);
      const tmp = `${file}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(value, null, 2), 'utf8');
      fs.renameSync(tmp, file);
    },
    async close() {},
  };
}

async function createPgStore(connectionString) {
  const { default: pg } = await import('pg');
  const local = /@(localhost|127\.0\.0\.1)(:|\/)/.test(connectionString);
  const pool = new pg.Pool({
    connectionString,
    max: 3,
    ssl: local || /sslmode=disable/.test(connectionString) ? false : { rejectUnauthorized: false },
  });
  await pool.query(`
    CREATE TABLE IF NOT EXISTS bw_store (
      key TEXT PRIMARY KEY,
      value JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);
  return {
    kind: 'PostgreSQL',
    async get(key) {
      const { rows } = await pool.query('SELECT value FROM bw_store WHERE key = $1', [key]);
      return rows.length ? rows[0].value : null;
    },
    async set(key, value) {
      await pool.query(
        `INSERT INTO bw_store (key, value, updated_at) VALUES ($1, $2::jsonb, now())
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
        [key, JSON.stringify(value)]
      );
    },
    async close() {
      await pool.end();
    },
  };
}

export async function createStore({ dataDir }) {
  const url = process.env.DATABASE_URL;
  return url ? createPgStore(url) : createFileStore(dataDir);
}
