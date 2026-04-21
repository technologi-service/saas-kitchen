/**
 * scripts/migrate.mjs
 * Aplica migraciones pendientes contra la DB remota usando el Supabase CLI.
 * Uso: pnpm migrate
 * Requiere: SUPABASE_DB_PASSWORD en .env (contraseña sola o URL completa)
 */

import { readFileSync, existsSync } from 'fs';
import { execSync } from 'child_process';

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

const dbPasswordOrUrl = env['SUPABASE_DB_PASSWORD'];
if (!dbPasswordOrUrl) {
  console.error('\nError: SUPABASE_DB_PASSWORD no está definido en .env\n');
  process.exit(1);
}

const supabaseUrl = env['NEXT_PUBLIC_SUPABASE_URL'] ?? '';
const projectRef = supabaseUrl.match(/https:\/\/([^.]+)\.supabase\.co/)?.[1];
if (!projectRef) {
  console.error('Error: no se pudo extraer el project ref de NEXT_PUBLIC_SUPABASE_URL');
  process.exit(1);
}

// Región detectada del CLI (eu-central-1 Frankfurt)
const POOLER_HOST = 'aws-1-eu-central-1.pooler.supabase.com';

let dbUrl;
const isUrl = dbPasswordOrUrl.startsWith('postgresql://') || dbPasswordOrUrl.startsWith('postgres://');

if (isUrl) {
  // Extraer password de la URL almacenada y reconstruir con pooler IPv4
  const parsed = new URL(dbPasswordOrUrl);
  const password = parsed.password;
  dbUrl = `postgresql://postgres.${projectRef}:${password}@${POOLER_HOST}:5432/postgres`;
} else {
  // Solo la contraseña — construir directamente con pooler
  dbUrl = `postgresql://postgres.${projectRef}:${encodeURIComponent(dbPasswordOrUrl)}@${POOLER_HOST}:5432/postgres`;
}

console.log(`\nAplicando migraciones en ${projectRef} via pooler...\n`);

try {
  execSync(`pnpm exec supabase db push --db-url "${dbUrl}"`, { stdio: 'inherit' });
  console.log('\n✓ Migraciones aplicadas correctamente.\n');
} catch {
  process.exit(1);
}
