// Runs migrations and order regressions only in a new disposable local container.
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { setTimeout } from 'node:timers/promises';

const root = fileURLToPath(new URL('../', import.meta.url));
const container = `pf-wa-test-${Date.now()}`;
const image = 'public.ecr.aws/supabase/postgres:17.12.0.000';

function docker(args, input) {
  const result = spawnSync('docker', args, { cwd: root, input, encoding: 'utf8' });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(result.stderr || result.stdout || `Docker exited with ${result.status}`);
  }
  return result.stdout;
}

function sql(contents) {
  return docker(
    [
      'exec',
      '-i',
      container,
      'psql',
      '-h',
      'localhost',
      '-U',
      'supabase_admin',
      '-d',
      'postgres',
      '-v',
      'ON_ERROR_STOP=1',
      '-q',
    ],
    contents,
  );
}

let created = false;
try {
  console.log('Starting disposable PostgreSQL for WhatsApp order regressions.');
  docker(['run', '-d', '--name', container, '-e', 'POSTGRES_PASSWORD=postgres', image]);
  created = true;
  let ready = false;
  for (let attempt = 0; attempt < 90; attempt += 1) {
    const result = spawnSync('docker', [
      'exec',
      container,
      'pg_isready',
      '-h',
      'localhost',
      '-U',
      'supabase_admin',
    ]);
    if (result.status === 0) {
      ready = true;
      break;
    }
    await setTimeout(1000);
  }
  if (!ready) throw new Error('Disposable PostgreSQL did not become ready.');

  const migrations = new URL('../supabase/migrations/', import.meta.url);
  for (const filename of readdirSync(migrations)
    .filter((name) => name.endsWith('.sql'))
    .sort()) {
    let contents = readFileSync(new URL(filename, migrations), 'utf8');
    // The database-only image has no Storage service; retain the complete public/private schema.
    if (filename.endsWith('_remote_baseline.sql')) {
      const storage = contents.indexOf('-- Storage (captured');
      if (storage < 0) throw new Error('Baseline Storage boundary not found.');
      contents = contents.slice(0, storage);
    }
    console.log(`Applying ${filename}`);
    // Match production migration ownership; the test connection keeps superuser privileges
    // for the session-authorization/RLS assertions in the regression file.
    sql(`SET ROLE postgres;\n${contents}`);
  }
  const result = sql(
    readFileSync(new URL('../supabase/tests/whatsapp_orders.sql', import.meta.url), 'utf8'),
  );
  if (!result.includes('ALL WHATSAPP ORDER TESTS PASSED')) {
    throw new Error('Database regressions did not report success.');
  }
  console.log('ALL WHATSAPP ORDER TESTS PASSED');
  const quoteResult = sql(
    readFileSync(new URL('../supabase/tests/whatsapp_cart_quote.sql', import.meta.url), 'utf8'),
  );
  if (!quoteResult.includes('ALL WHATSAPP CART QUOTE TESTS PASSED')) {
    throw new Error('Cart quote regressions did not report success.');
  }
  console.log('ALL WHATSAPP CART QUOTE TESTS PASSED');
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally {
  if (created) docker(['rm', '-f', container]);
}
