/**
 * scripts/migrate.mjs
 * Aplica migraciones pendientes contra la DB remota usando el Supabase CLI.
 * Uso: pnpm migrate
 * Requiere: SUPABASE_DB_PASSWORD en .env
 */

import { readFileSync, existsSync } from 'fs';
import { execSync } from 'child_process';

// ── Parsear .env ──────────────────────────────────────────────
const envPath = '.env';
if (!existsSync(envPath)) {
  console.error('Error: no se encontró .env');
  process.exit(1);
}

const env = {};
for (const line of readFileSync(envPath, 'utf-8').split('\n')) {
  const match = line.match(/^([^#\s][^=]*)=(.*)$/);
  if (match) env[match[1].trim()] = match[2].trim();
}

// ── Validar password ──────────────────────────────────────────
const password = env['SUPABASE_DB_PASSWORD'];
if (!password || password === '') {
  console.error('\nError: SUPABASE_DB_PASSWORD no está definido en .env');
  console.error('Obtenerla en: Supabase Dashboard → Project Settings → Database → Database password\n');
  process.exit(1);
}

// ── Construir DB URL ──────────────────────────────────────────
const supabaseUrl = env['NEXT_PUBLIC_SUPABASE_URL'] ?? '';
const projectRef = supabaseUrl.match(/https:\/\/([^.]+)\.supabase\.co/)?.[1];
if (!projectRef) {
  console.error('Error: no se pudo extraer el project ref de NEXT_PUBLIC_SUPABASE_URL');
  process.exit(1);
}

const dbUrl = `postgresql://postgres:${encodeURIComponent(password)}@db.${projectRef}.supabase.co:5432/postgres`;

// ── Push con Supabase CLI ─────────────────────────────────────
console.log(`\nAplicando migraciones en ${projectRef}...\n`);
try {
  execSync(`pnpm exec supabase db push --db-url "${dbUrl}"`, { stdio: 'inherit' });
  console.log('\n✓ Migraciones aplicadas correctamente.\n');
} catch {
  process.exit(1);
}
