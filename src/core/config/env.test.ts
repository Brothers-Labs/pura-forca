type EnvModule = typeof import('./env');

const originalEnvironment = { ...process.env };

function loadEnvironment(overrides: Readonly<Record<string, string>>): EnvModule {
  process.env = { ...originalEnvironment, ...overrides };
  let loaded: EnvModule | undefined;
  jest.isolateModules(() => {
    loaded = jest.requireActual<EnvModule>('./env');
  });
  if (!loaded) throw new Error('env module was not loaded');
  return loaded;
}

describe('env', () => {
  afterEach(() => {
    process.env = { ...originalEnvironment };
  });

  it('accepts demonstration data outside production', () => {
    const { env } = loadEnvironment({
      EXPO_PUBLIC_APP_ENV: 'staging',
      EXPO_PUBLIC_DATA_SOURCE: 'mock',
    });

    expect(env.dataSource).toBe('mock');
  });

  it('refuses demonstration data in production', () => {
    expect(() =>
      loadEnvironment({ EXPO_PUBLIC_APP_ENV: 'production', EXPO_PUBLIC_DATA_SOURCE: 'mock' }),
    ).toThrow(/not allowed when EXPO_PUBLIC_APP_ENV=production/);
  });

  it('refuses the separate REST API as a production data source', () => {
    expect(() =>
      loadEnvironment({ EXPO_PUBLIC_APP_ENV: 'production', EXPO_PUBLIC_DATA_SOURCE: 'api' }),
    ).toThrow(/not allowed when EXPO_PUBLIC_APP_ENV=production/);
  });

  it('accepts a configured Supabase as the production data source', () => {
    const { env } = loadEnvironment({
      EXPO_PUBLIC_APP_ENV: 'production',
      EXPO_PUBLIC_DATA_SOURCE: 'supabase',
      EXPO_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
      EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_example',
    });

    expect(env.dataSource).toBe('supabase');
  });

  it('refuses a secret Supabase key in the client bundle', () => {
    expect(() =>
      loadEnvironment({
        EXPO_PUBLIC_DATA_SOURCE: 'supabase',
        EXPO_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
        EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_example',
      }),
    ).toThrow(/must never be exposed/);
  });
});
