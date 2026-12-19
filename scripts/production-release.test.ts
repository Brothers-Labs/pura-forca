import {
  executeProductionCommand,
  productionCommandEnvironment,
  releaseProduction,
  validateProductionEnvironment,
} from './production-release';

const environment = {
  GITHUB_ACTIONS: 'true',
  GITHUB_EVENT_NAME: 'push',
  GITHUB_REF: 'refs/heads/main',
  SUPABASE_ACCESS_TOKEN: 'token-de-teste',
  SUPABASE_DB_PASSWORD: 'senha-de-teste',
  SUPABASE_PROJECT_ID: 'abcdefghijklmnopqrst',
  VERCEL_TOKEN: 'token-vercel-de-teste',
  VERCEL_ORG_ID: 'team_teste',
  VERCEL_PROJECT_ID: 'prj_teste',
};

const productionConfig = [
  'EXPO_PUBLIC_APP_ENV="production"',
  'EXPO_PUBLIC_DATA_SOURCE="supabase"',
  'EXPO_PUBLIC_SUPABASE_URL="https://abcdefghijklmnopqrst.supabase.co"',
  'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY="sb_publishable_teste"',
].join('\n');

describe('execução privada das CLIs de produção', () => {
  it('descarta stdout e stderr sem armazenar ou encaminhar a saída sensível', () => {
    const spawn = jest.fn().mockReturnValue({
      status: 1,
      stdout: `Conexão: ${environment.SUPABASE_DB_PASSWORD}`,
      stderr: `Token: ${environment.SUPABASE_ACCESS_TOKEN}`,
    });
    expect(() =>
      executeProductionCommand('supabase', ['db', 'push'], '/projeto', environment, spawn),
    ).toThrow('Comando de publicação falhou (código 1).');
    expect(spawn.mock.calls[0]?.[2].stdio).toBe('ignore');
  });

  it('não propaga mensagens sensíveis de erro do processo', () => {
    const spawn = jest
      .fn()
      .mockReturnValue({ status: null, error: new Error(environment.VERCEL_TOKEN) });
    expect(() =>
      executeProductionCommand('vercel', ['build'], '/projeto', environment, spawn),
    ).toThrow('Comando de publicação falhou (código indisponível).');
  });

  it('não propaga exceções sensíveis lançadas pelo executor', () => {
    const spawn = jest.fn(() => {
      throw new Error(environment.SUPABASE_DB_PASSWORD);
    });
    expect(() =>
      executeProductionCommand('supabase', ['link'], '/projeto', environment, spawn),
    ).toThrow('Não foi possível iniciar o comando de publicação.');
  });

  it('aceita conclusão bem-sucedida sem ler a saída do processo', () => {
    const spawn = jest.fn().mockReturnValue({ status: 0 });
    expect(() =>
      executeProductionCommand('vercel', ['deploy'], '/projeto', environment, spawn),
    ).not.toThrow();
  });
});

function dependencies(config = productionConfig) {
  return {
    run: jest.fn<Promise<void>, [string, readonly string[]]>().mockResolvedValue(undefined),
    readEnvironment: jest.fn().mockResolvedValue(config),
    log: jest.fn(),
  };
}

describe('publicação de produção com migrations', () => {
  it.each([
    { GITHUB_REF: 'refs/heads/staging' },
    { GITHUB_EVENT_NAME: 'pull_request' },
    { GITHUB_ACTIONS: 'false' },
  ])('não publica fora de um push da main no GitHub Actions: %j', async (override) => {
    const executor = dependencies();
    await expect(releaseProduction({ ...environment, ...override }, executor)).rejects.toThrow(
      'push da main',
    );
    expect(executor.run).not.toHaveBeenCalled();
  });

  it.each([
    'SUPABASE_ACCESS_TOKEN',
    'SUPABASE_PROJECT_ID',
    'VERCEL_TOKEN',
    'VERCEL_ORG_ID',
    'VERCEL_PROJECT_ID',
  ])('recusa segredo/configuração ausente antes de alterar produção: %s', async (key) => {
    const executor = dependencies();
    await expect(releaseProduction({ ...environment, [key]: '' }, executor)).rejects.toThrow(key);
    expect(executor.run).not.toHaveBeenCalled();
  });

  it('aplica migrations antes de compilar e publicar a versão de produção', async () => {
    const executor = dependencies();
    await releaseProduction(environment, executor);
    expect(executor.run.mock.calls.map(([command, args]) => [command, ...args])).toEqual([
      ['vercel', 'pull', '--yes', '--environment=production'],
      ['supabase', 'link', '--project-ref', environment.SUPABASE_PROJECT_ID],
      [
        'supabase',
        'db',
        'push',
        `--remote=${environment.SUPABASE_PROJECT_ID}`,
        '--dry-run',
        '--skip-vault',
      ],
      [
        'supabase',
        'db',
        'push',
        `--remote=${environment.SUPABASE_PROJECT_ID}`,
        '--yes',
        '--skip-vault',
      ],
      ['vercel', 'build', '--prod'],
      ['vercel', 'deploy', '--prebuilt', '--prod'],
    ]);
    // Os segredos são transmitidos pelo ambiente, nunca em argumentos ou logs.
    const publishedText = JSON.stringify([executor.run.mock.calls, executor.log.mock.calls]);
    for (const key of ['SUPABASE_ACCESS_TOKEN', 'SUPABASE_DB_PASSWORD', 'VERCEL_TOKEN'] as const) {
      expect(publishedText).not.toContain(environment[key]);
    }
  });

  it('aceita autenticação por token com papel temporário sem senha estática do banco', async () => {
    const executor = dependencies();
    await expect(
      releaseProduction({ ...environment, SUPABASE_DB_PASSWORD: '' }, executor),
    ).resolves.toBeUndefined();
    expect(
      executor.run.mock.calls.some(
        ([, args]) => args.includes('--skip-vault') && args.includes('--yes'),
      ),
    ).toBe(true);
  });

  it('não compila nem publica se a aplicação das migrations falhar', async () => {
    const executor = dependencies();
    executor.run.mockImplementation(async (_command, args) => {
      if (args.includes('--yes') && args.some((arg) => arg.startsWith('--remote='))) {
        throw new Error(environment.SUPABASE_DB_PASSWORD);
      }
    });
    await expect(releaseProduction(environment, executor)).rejects.toThrow('Aplicar migrations');
    expect(executor.run.mock.calls.some(([, args]) => args.includes('build'))).toBe(false);
    expect(executor.run.mock.calls.some(([, args]) => args.includes('deploy'))).toBe(false);
    expect(JSON.stringify(executor.log.mock.calls)).not.toContain(environment.SUPABASE_DB_PASSWORD);
  });

  it('não aplica migrations se a verificação prévia falhar', async () => {
    const executor = dependencies();
    executor.run.mockImplementation(async (_command, args) => {
      if (args.includes('--dry-run')) throw new Error('Histórico de migrations divergente.');
    });
    await expect(releaseProduction(environment, executor)).rejects.toThrow('Verificar migrations');
    expect(
      executor.run.mock.calls.some(
        ([, args]) => args.some((arg) => arg.startsWith('--remote=')) && args.includes('--yes'),
      ),
    ).toBe(false);
  });

  it('não altera o banco se a configuração da Vercel não puder ser lida', async () => {
    const executor = dependencies();
    executor.readEnvironment.mockRejectedValue(new Error('Arquivo indisponível.'));
    await expect(releaseProduction(environment, executor)).rejects.toThrow('ler a configuração');
    expect(executor.run).toHaveBeenCalledTimes(1);
  });

  it('recusa referência inválida de projeto antes de executar comandos', async () => {
    const executor = dependencies();
    await expect(
      releaseProduction({ ...environment, SUPABASE_PROJECT_ID: 'outro/projeto' }, executor),
    ).rejects.toThrow('SUPABASE_PROJECT_ID');
    expect(executor.run).not.toHaveBeenCalled();
  });

  it('não altera o banco quando a Vercel entrega configuração mock', async () => {
    const executor = dependencies(productionConfig.replace('"supabase"', '"mock"'));
    await expect(releaseProduction(environment, executor)).rejects.toThrow('supabase');
    expect(executor.run).toHaveBeenCalledTimes(1);
  });

  it('não altera o banco quando a Vercel aponta para outro projeto Supabase', async () => {
    const executor = dependencies(
      productionConfig.replace('abcdefghijklmnopqrst.supabase', 'outroprojeto.supabase'),
    );
    await expect(releaseProduction(environment, executor)).rejects.toThrow('projeto Supabase');
    expect(executor.run).toHaveBeenCalledTimes(1);
  });
});

describe('configuração pública de produção', () => {
  it('não entrega credenciais administrativas do banco ao build da Vercel', () => {
    const buildEnvironment = productionCommandEnvironment(environment, 'vercel');
    expect(buildEnvironment.SUPABASE_ACCESS_TOKEN).toBeUndefined();
    expect(buildEnvironment.SUPABASE_DB_PASSWORD).toBeUndefined();
    expect(buildEnvironment.VERCEL_TOKEN).toBe(environment.VERCEL_TOKEN);
    expect(environment.SUPABASE_DB_PASSWORD).toBe('senha-de-teste');
  });

  it('não entrega o token da Vercel ao processo de migrations', () => {
    const databaseEnvironment = productionCommandEnvironment(environment, 'supabase');
    expect(databaseEnvironment.VERCEL_TOKEN).toBeUndefined();
    expect(databaseEnvironment.SUPABASE_DB_PASSWORD).toBe(environment.SUPABASE_DB_PASSWORD);
  });

  it.each([undefined, ''])('omite senha ausente/vazia para permitir papel temporário: %s', (password) => {
    const databaseEnvironment = productionCommandEnvironment(
      { ...environment, SUPABASE_DB_PASSWORD: password },
      'supabase',
    );
    expect(databaseEnvironment).not.toHaveProperty('SUPABASE_DB_PASSWORD');
    expect(databaseEnvironment.SUPABASE_ACCESS_TOKEN).toBe(environment.SUPABASE_ACCESS_TOKEN);
  });

  it('preserva integralmente a senha informada, inclusive espaços', () => {
    const password = ' senha com espaços ';
    const databaseEnvironment = productionCommandEnvironment(
      { ...environment, SUPABASE_DB_PASSWORD: password },
      'supabase',
    );
    expect(databaseEnvironment.SUPABASE_DB_PASSWORD).toBe(password);
  });

  it('aceita valores sem aspas e comentários', () => {
    expect(() =>
      validateProductionEnvironment(
        '# Configuração pública\n' + productionConfig.replaceAll('"', ''),
        environment.SUPABASE_PROJECT_ID,
      ),
    ).not.toThrow();
  });

  it('aceita aspas simples e ignora linhas sem atribuição', () => {
    expect(() =>
      validateProductionEnvironment(
        'linha ignorada\n' + productionConfig.replaceAll('"', "'"),
        environment.SUPABASE_PROJECT_ID,
      ),
    ).not.toThrow();
  });

  it('recusa arquivo malformado sem incluir o conteúdo no erro', () => {
    expect(() =>
      validateProductionEnvironment(
        'EXPO_PUBLIC_DATA_SOURCE="valor incompleto',
        environment.SUPABASE_PROJECT_ID,
      ),
    ).toThrow('Configuração pública da Vercel inválida.');
  });

  it.each([
    productionConfig.replace('"production"', '"staging"'),
    productionConfig.replace('sb_publishable_teste', 'sb_secret_nao_expor'),
    productionConfig.replace('sb_publishable_teste', 'sb_publishable_'),
    productionConfig.replace('sb_publishable_teste', ''),
  ])('recusa configuração insegura antes de publicar', (config) => {
    expect(() => validateProductionEnvironment(config, environment.SUPABASE_PROJECT_ID)).toThrow();
  });
});
