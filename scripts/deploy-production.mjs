import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { executeProductionCommand, releaseProduction } from './production-release.ts';

const root = fileURLToPath(new URL('../', import.meta.url));

try {
  await releaseProduction(process.env, {
    log: (message) => console.log(message),
    readEnvironment: async () =>
      readFileSync(new URL('../.vercel/.env.production.local', import.meta.url), 'utf8'),
    run: async (command, args) => {
      // No shell expansion or credential arguments. CLIs read tokens/password from the environment.
      executeProductionCommand(command, args, root, process.env, spawnSync);
    },
  });
} catch (error) {
  console.error(error instanceof Error ? error.message : 'A publicação de produção falhou.');
  process.exitCode = 1;
}
