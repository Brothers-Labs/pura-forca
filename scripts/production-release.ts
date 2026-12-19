type Environment = Readonly<Record<string, string | undefined>>;

export interface ProductionReleaseExecutor {
  run(command: string, args: readonly string[]): Promise<void>;
  readEnvironment(): Promise<string>;
  log(message: string): void;
}

interface ProductionCommandResult {
  readonly status: number | null;
  readonly error?: unknown;
}

interface ProductionCommandOptions {
  readonly cwd: string;
  readonly stdio: 'ignore';
  readonly env: Environment;
}

export type ProductionCommandSpawner = (
  command: string,
  args: readonly string[],
  options: ProductionCommandOptions,
) => ProductionCommandResult;

/** CLI output may contain credentials or connection details; never capture or forward it. */
export function executeProductionCommand(
  command: string,
  args: readonly string[],
  root: string,
  environment: Environment,
  spawn: ProductionCommandSpawner,
): void {
  let result: ProductionCommandResult;
  try {
    result = spawn(command, args, {
      cwd: root,
      stdio: 'ignore',
      env: productionCommandEnvironment(environment, command),
    });
  } catch {
    throw new Error('Não foi possível iniciar o comando de publicação.');
  }
  if (result.error || result.status !== 0) {
    const code = Number.isInteger(result.status) ? result.status : 'indisponível';
    throw new Error(`Comando de publicação falhou (código ${code}).`);
  }
}

const REQUIRED_CONFIGURATION = [
  'SUPABASE_ACCESS_TOKEN',
  'SUPABASE_PROJECT_ID',
  'VERCEL_TOKEN',
  'VERCEL_ORG_ID',
  'VERCEL_PROJECT_ID',
] as const;

/** Build processes never receive the Supabase management token or database password. */
export function productionCommandEnvironment(
  environment: Environment,
  command: string,
): Environment {
  const {
    SUPABASE_ACCESS_TOKEN,
    SUPABASE_DB_PASSWORD,
    SUPABASE_PROJECT_ID,
    VERCEL_TOKEN,
    VERCEL_ORG_ID,
    VERCEL_PROJECT_ID,
    ...base
  } = environment;
  return command === 'supabase'
    ? {
        ...base,
        SUPABASE_ACCESS_TOKEN,
        SUPABASE_PROJECT_ID,
        ...(SUPABASE_DB_PASSWORD ? { SUPABASE_DB_PASSWORD } : {}),
      }
    : { ...base, VERCEL_TOKEN, VERCEL_ORG_ID, VERCEL_PROJECT_ID };
}

function validateReleaseContext(environment: Environment): string {
  if (
    environment.GITHUB_ACTIONS !== 'true' ||
    environment.GITHUB_EVENT_NAME !== 'push' ||
    environment.GITHUB_REF !== 'refs/heads/main'
  ) {
    throw new Error('A publicação de produção exige um push da main no GitHub Actions.');
  }
  for (const key of REQUIRED_CONFIGURATION) {
    if (!environment[key]?.trim()) throw new Error(`Configuração de produção ausente: ${key}.`);
  }
  const projectId = environment.SUPABASE_PROJECT_ID ?? '';
  if (!/^[a-z]{20}$/.test(projectId)) throw new Error('SUPABASE_PROJECT_ID inválido.');
  return projectId;
}

function parseEnvironment(contents: string): Readonly<Record<string, string>> {
  return Object.fromEntries(
    contents.split(/\r?\n/).flatMap((line) => {
      const separator = line.indexOf('=');
      if (line.trimStart().startsWith('#') || separator < 1) return [];
      const key = line.slice(0, separator).trim();
      const raw = line.slice(separator + 1).trim();
      const value = raw.startsWith('"')
        ? JSON.parse(raw)
        : raw.startsWith("'") && raw.endsWith("'")
          ? raw.slice(1, -1)
          : raw;
      return typeof value === 'string' ? [[key, value]] : [];
    }),
  );
}

/** Verify public Vercel settings before any production migration is applied. */
export function validateProductionEnvironment(contents: string, projectId: string): void {
  let configured: Readonly<Record<string, string>>;
  try {
    configured = parseEnvironment(contents);
  } catch {
    throw new Error('Configuração pública da Vercel inválida.');
  }
  if (
    configured.EXPO_PUBLIC_APP_ENV !== 'production' ||
    configured.EXPO_PUBLIC_DATA_SOURCE !== 'supabase'
  ) {
    throw new Error(
      'A Vercel deve usar EXPO_PUBLIC_APP_ENV=production e EXPO_PUBLIC_DATA_SOURCE=supabase.',
    );
  }
  if (
    !/^sb_publishable_[A-Za-z0-9_-]+$/.test(configured.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '')
  ) {
    throw new Error('A Vercel deve usar somente a chave publicável do Supabase.');
  }
  if (configured.EXPO_PUBLIC_SUPABASE_URL !== `https://${projectId}.supabase.co`) {
    throw new Error(
      'O projeto Supabase da Vercel difere do projeto configurado para as migrations.',
    );
  }
}

/** Production mutations run only after CI succeeds and stop immediately on any failed step. */
export async function releaseProduction(
  environment: Environment,
  executor: ProductionReleaseExecutor,
): Promise<void> {
  const projectId = validateReleaseContext(environment);
  const step = async (label: string, command: string, args: readonly string[]) => {
    executor.log(label);
    try {
      await executor.run(command, args);
    } catch {
      // CLI errors may contain connection details. Keep only the safe step name.
      throw new Error(`Falha na etapa: ${label}. A publicação foi interrompida.`);
    }
  };

  await step('Obter configuração de produção', 'vercel', [
    'pull',
    '--yes',
    '--environment=production',
  ]);
  let publicEnvironment: string;
  try {
    publicEnvironment = await executor.readEnvironment();
  } catch {
    throw new Error('Não foi possível ler a configuração pública de produção da Vercel.');
  }
  validateProductionEnvironment(publicEnvironment, projectId);
  await step('Vincular projeto Supabase', 'supabase', ['link', '--project-ref', projectId]);
  await step('Verificar migrations pendentes', 'supabase', [
    'db',
    'push',
    `--remote=${projectId}`,
    '--dry-run',
    '--skip-vault',
  ]);
  await step('Aplicar migrations', 'supabase', [
    'db',
    'push',
    `--remote=${projectId}`,
    '--yes',
    '--skip-vault',
  ]);
  await step('Compilar frontend de produção', 'vercel', ['build', '--prod']);
  await step('Publicar frontend de produção', 'vercel', ['deploy', '--prebuilt', '--prod']);
}
